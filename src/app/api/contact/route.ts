import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getClientIp, verifyTurnstile } from "@/lib/turnstile";

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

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
  const honeypot =
    typeof body.user_website === "string" ? body.user_website.trim() : "";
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
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const subject =
    typeof body.subject === "string" ? body.subject.trim() : undefined;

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
  if (message.length < 1 || message.length > 5000) {
    return NextResponse.json(
      {
        success: false,
        error: "Message must be between 1 and 5000 characters.",
      },
      { status: 400 }
    );
  }
  if (subject && subject.length > 300) {
    return NextResponse.json(
      { success: false, error: "Subject must be 300 characters or fewer." },
      { status: 400 }
    );
  }

  let supabaseAdmin;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch (err) {
    console.error("[api/contact] Server configuration error:", err);
    return NextResponse.json(
      { success: false, error: "Service is temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const payload: Record<string, string | null> = {
      name,
      email,
      message,
      status: "unread",
      ...(subject ? { subject } : {}),
    };

    const { error } = await supabaseAdmin
      .from("contact_messages")
      .insert([payload]);

    if (error) {
      console.error("[api/contact] Insert failed:", error.code);
      return NextResponse.json(
        { success: false, error: "Could not save your message. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not save your message. Please try again." },
      { status: 500 }
    );
  }
}
