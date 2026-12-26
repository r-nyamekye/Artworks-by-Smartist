import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getClientIp, verifyTurnstile } from "@/lib/turnstile";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  // Honeypot check: succeed silently without storing spam
  const honeypot = typeof body.website === "string" ? body.website.trim() : "";
  if (honeypot) {
    return NextResponse.json({ success: true });
  }

  const turnstileToken =
    typeof body.turnstileToken === "string" ? body.turnstileToken : "";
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const role = typeof body.role === "string" ? body.role.trim() : "";
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const socialPostUrl =
    typeof body.social_post_url === "string"
      ? body.social_post_url.trim()
      : "";

  if (name.length < 1 || name.length > 200) {
    return NextResponse.json(
      { success: false, error: "Name must be between 1 and 200 characters." },
      { status: 400 }
    );
  }
  if (role.length > 200) {
    return NextResponse.json(
      { success: false, error: "Role must be 200 characters or fewer." },
      { status: 400 }
    );
  }
  if (text.length < 1 || text.length > 2000) {
    return NextResponse.json(
      {
        success: false,
        error: "Testimonial must be between 1 and 2000 characters.",
      },
      { status: 400 }
    );
  }
  if (socialPostUrl && (socialPostUrl.length > 500 || !isValidHttpUrl(socialPostUrl))) {
    return NextResponse.json(
      {
        success: false,
        error: "Social post URL must be a valid http:// or https:// link.",
      },
      { status: 400 }
    );
  }

  let supabaseAdmin;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch (err) {
    console.error("[api/testimonials] Server configuration error:", err);
    return NextResponse.json(
      { success: false, error: "Service is temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const id = crypto.randomUUID();
    const record = {
      id,
      name,
      author_name: name,
      role: role || null,
      text,
      content: text,
      social_post_url: socialPostUrl || null,
      status: "pending",
      approved: false,
    };

    const { error } = await supabaseAdmin.from("testimonials").insert([record]);
    if (error) {
      console.error("[api/testimonials] Insert failed:", error.code);
      return NextResponse.json(
        { success: false, error: "Could not submit your testimonial. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      testimonial: {
        id,
        name,
        role: role || null,
        text,
        social_post_url: socialPostUrl || null,
        status: "pending",
        approved: false,
        created_at: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not submit your testimonial. Please try again." },
      { status: 500 }
    );
  }
}
