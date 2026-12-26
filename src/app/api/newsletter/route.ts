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

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  if (email.length < 3 || email.length > 320 || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { success: false, error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  let supabaseAdmin;
  try {
    supabaseAdmin = getSupabaseAdmin();
  } catch (err) {
    console.error("[api/newsletter] Server configuration error:", err);
    return NextResponse.json(
      { success: false, error: "Service is temporarily unavailable." },
      { status: 503 }
    );
  }

  try {
    const { error } = await supabaseAdmin
      .from("newsletter_subscribers")
      .insert([{ email }]);

    if (error) {
      // Treat duplicate email (23505) as success to avoid leaking subscriber existence
      if (error.code === "23505") {
        return NextResponse.json({ success: true });
      }
      console.error("[api/newsletter] Insert failed:", error.code);
      return NextResponse.json(
        { success: false, error: "Could not complete subscription. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not complete subscription. Please try again." },
      { status: 500 }
    );
  }
}
