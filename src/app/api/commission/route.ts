import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getClientIp, verifyTurnstile } from "@/lib/turnstile";

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function matchesImageSignature(bytes: Uint8Array, mime: string): boolean {
  if (mime === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }
  if (mime === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mime === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 && // R
      bytes[1] === 0x49 && // I
      bytes[2] === 0x46 && // F
      bytes[3] === 0x46 && // F
      bytes[8] === 0x57 && // W
      bytes[9] === 0x45 && // E
      bytes[10] === 0x42 && // B
      bytes[11] === 0x50 // P
    );
  }
  return false;
}

function getStringField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid form submission." },
      { status: 400 }
    );
  }

  // Honeypot check: succeed silently without storing spam
  const honeypot = getStringField(formData, "website");
  if (honeypot) {
    return NextResponse.json({ success: true });
  }

  const turnstileToken = getStringField(formData, "turnstileToken");
  const turnstile = await verifyTurnstile(
    turnstileToken,
    getClientIp(request.headers)
  );
  if (!turnstile.ok) {
    return NextResponse.json(
      { success: false, error: turnstile.error },
      { status: turnstile.status }
    );
  }

  const name = getStringField(formData, "name");
  const email = getStringField(formData, "email");
  const phone = getStringField(formData, "phone");
  const size = getStringField(formData, "size");
  const subject = getStringField(formData, "subject");
  const deliveryMethod = getStringField(formData, "delivery_method");
  const description = getStringField(formData, "description");

  if (name.length < 1 || name.length > 200) {
    return NextResponse.json(
      { success: false, error: "Name must be between 1 and 200 characters." },
      { status: 400 }
    );
  }
  if (email.length < 3 || email.length > 320 || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { success: false, error: "Please enter a valid email address." },
      { status: 400 }
    );
  }
  if (phone.length > 50) {
    return NextResponse.json(
      { success: false, error: "Phone number must be 50 characters or fewer." },
      { status: 400 }
    );
  }
  if (size.length < 1 || size.length > 100) {
    return NextResponse.json(
      { success: false, error: "Please select a valid artwork size." },
      { status: 400 }
    );
  }
  if (subject.length < 1 || subject.length > 100) {
    return NextResponse.json(
      { success: false, error: "Please select a valid subject type." },
      { status: 400 }
    );
  }
  if (deliveryMethod.length < 1 || deliveryMethod.length > 100) {
    return NextResponse.json(
      { success: false, error: "Please select a valid delivery method." },
      { status: 400 }
    );
  }
  if (description.length < 1 || description.length > 5000) {
    return NextResponse.json(
      {
        success: false,
        error: "Description must be between 1 and 5000 characters.",
      },
      { status: 400 }
    );
  }

  // Validate optional single reference photo BEFORE calling Supabase
  const rawFile = formData.get("file");
  let verifiedFile: {
    buffer: Buffer;
    contentType: string;
    filePath: string;
  } | null = null;

  if (rawFile !== null && !(typeof rawFile === "string" && rawFile === "")) {
    if (!(rawFile instanceof File)) {
      return NextResponse.json(
        { success: false, error: "Invalid reference image upload." },
        { status: 400 }
      );
    }

    if (rawFile.size > 0) {
      if (rawFile.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          {
            success: false,
            error: "Reference image must be 4 MB or smaller.",
          },
          { status: 400 }
        );
      }

      const ext = ALLOWED_TYPES[rawFile.type];
      if (!ext) {
        return NextResponse.json(
          {
            success: false,
            error: "Only JPEG, PNG, and WebP reference images are allowed.",
          },
          { status: 400 }
        );
      }

      const arrayBuffer = await rawFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      if (!matchesImageSignature(bytes, rawFile.type)) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Uploaded file content does not match a valid JPEG, PNG, or WebP image.",
          },
          { status: 400 }
        );
      }

      verifiedFile = {
        buffer: Buffer.from(arrayBuffer),
        contentType: rawFile.type,
        filePath: `${crypto.randomUUID()}.${ext}`,
      };
    }
  }

  let supabaseAdmin;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch (err) {
    console.error("[api/commission] Server configuration error:", err);
    return NextResponse.json(
      { success: false, error: "Service is temporarily unavailable." },
      { status: 503 }
    );
  }

  let uploadedPath: string | null = null;
  let imageUrl: string | null = null;

  try {
    if (verifiedFile) {
      const { error: uploadError } = await supabaseAdmin.storage
        .from("commission-references")
        .upload(verifiedFile.filePath, verifiedFile.buffer, {
          contentType: verifiedFile.contentType,
          upsert: false,
        });

      if (uploadError) {
        console.error("[api/commission] Upload failed:", uploadError.message);
        return NextResponse.json(
          {
            success: false,
            error: "Could not upload reference image. Please try again.",
          },
          { status: 500 }
        );
      }

      uploadedPath = verifiedFile.filePath;
      const { data: publicUrlData } = supabaseAdmin.storage
        .from("commission-references")
        .getPublicUrl(verifiedFile.filePath);
      imageUrl = publicUrlData.publicUrl;
    }

    const { error: insertError } = await supabaseAdmin
      .from("commissions")
      .insert([
        {
          name,
          email,
          phone: phone || null,
          size,
          subject,
          delivery_method: deliveryMethod,
          description,
          image_url: imageUrl,
          status: "pending",
          user_id: null,
        },
      ]);

    if (insertError) {
      if (uploadedPath) {
        await supabaseAdmin.storage
          .from("commission-references")
          .remove([uploadedPath]);
      }
      console.error("[api/commission] Insert failed:", insertError.code);
      return NextResponse.json(
        {
          success: false,
          error: "Could not submit your commission request. Please try again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    if (uploadedPath) {
      try {
        await supabaseAdmin.storage
          .from("commission-references")
          .remove([uploadedPath]);
      } catch {
        // Best-effort cleanup
      }
    }
    return NextResponse.json(
      {
        success: false,
        error: "Could not submit your commission request. Please try again.",
      },
      { status: 500 }
    );
  }
}
