interface TurnstileSiteverifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

export interface TurnstileResult {
  ok: boolean;
  status: number;
  error?: string;
  skipped?: boolean;
}

export function getClientIp(headers: Headers): string | null {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || null;
}

export async function verifyTurnstile(
  token: string | null | undefined,
  ip?: string | null
): Promise<TurnstileResult> {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  if (!siteKey || !secretKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[turnstile] NEXT_PUBLIC_TURNSTILE_SITE_KEY or TURNSTILE_SECRET_KEY is not set; skipping verification in development."
      );
      return { ok: true, status: 200, skipped: true };
    }
    return {
      ok: false,
      status: 503,
      error: "Verification service is not configured.",
    };
  }

  const trimmedToken = typeof token === "string" ? token.trim() : "";
  if (!trimmedToken) {
    return {
      ok: false,
      status: 400,
      error: "Please complete the verification check.",
    };
  }

  try {
    const formBody = new URLSearchParams();
    formBody.set("secret", secretKey);
    formBody.set("response", trimmedToken);
    if (ip) {
      formBody.set("remoteip", ip);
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
      return {
        ok: false,
        status: 502,
        error: "Verification service is temporarily unavailable.",
      };
    }

    const outcome = (await verifyRes.json()) as TurnstileSiteverifyResponse;
    if (!outcome.success) {
      return {
        ok: false,
        status: 400,
        error: "Verification failed. Please try again.",
      };
    }

    return { ok: true, status: 200 };
  } catch {
    return {
      ok: false,
      status: 502,
      error: "Could not verify captcha right now.",
    };
  }
}
