import { NextRequest, NextResponse } from "next/server";

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

export async function POST(request: NextRequest) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  if (!siteKey || !secretKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[turnstile] NEXT_PUBLIC_TURNSTILE_SITE_KEY or TURNSTILE_SECRET_KEY is not set; skipping verification in development."
      );
      return NextResponse.json({ success: true, skipped: true });
    }
    return NextResponse.json(
      { success: false, error: "Turnstile verification is not configured." },
      { status: 500 }
    );
  }

  let token = "";
  try {
    const body = (await request.json()) as { token?: unknown };
    token = typeof body?.token === "string" ? body.token.trim() : "";
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!token) {
    return NextResponse.json(
      { success: false, error: "Please complete the verification check." },
      { status: 400 }
    );
  }

  try {
    const formBody = new URLSearchParams();
    formBody.set("secret", secretKey);
    formBody.set("response", token);

    const forwardedFor = request.headers.get("x-forwarded-for");
    const remoteIp = forwardedFor?.split(",")[0]?.trim();
    if (remoteIp) {
      formBody.set("remoteip", remoteIp);
    }

    const verifyRes = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody.toString(),
      }
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { success: false, error: "Verification service unavailable." },
        { status: 502 }
      );
    }

    const outcome = (await verifyRes.json()) as TurnstileVerifyResponse;
    if (!outcome.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Verification failed. Please try again.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not verify captcha right now." },
      { status: 500 }
    );
  }
}
