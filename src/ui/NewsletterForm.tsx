"use client";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { TurnstileWidget } from "@/ui/TurnstileWidget";

export const NewsletterForm = () => {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const [isJustSubscribed, setIsJustSubscribed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("newsletter_subscribed") === "true") {
      setIsSubscribed(true);
    }
    setInitialCheckDone(true);
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (website) {
      toast.success("Thanks for subscribing!");
      setEmail("");
      setWebsite("");
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || trimmedEmail.length < 3 || trimmedEmail.length > 320) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setStatus("loading");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          website,
          turnstileToken,
        }),
      });
      const result = (await res.json()) as { success?: boolean; error?: string };

      if (!res.ok || !result.success) {
        toast.error(result.error || "Something went wrong. Please try again.");
        setTurnstileToken("");
        setTurnstileReset((prev) => prev + 1);
        setStatus("error");
        return;
      }

      toast.success("Thanks for subscribing!");
      setStatus("success");
      setEmail("");
      setTurnstileToken("");
      setTurnstileReset((prev) => prev + 1);

      localStorage.setItem("newsletter_subscribed", "true");
      setIsJustSubscribed(true);
      setIsSubscribed(true);
    } catch {
      toast.error("An unexpected error occurred.");
      setTurnstileToken("");
      setTurnstileReset((prev) => prev + 1);
      setStatus("error");
    }
  };

  if (!initialCheckDone) return null;
  if (isSubscribed && !isJustSubscribed) return null;

  return (
    <div
      className={`flex flex-col items-center md:items-start w-full max-w-sm transition-all duration-700 ease-in-out overflow-hidden ${
        isSubscribed ? "max-h-0 opacity-0 mt-0" : "max-h-40 opacity-100 mt-4"
      }`}
    >
      <form onSubmit={handleSubscribe} className="w-full flex flex-col gap-2">
        {/* Honeypot field for bot spam prevention */}
        <div className="hidden" aria-hidden="true" style={{ display: "none" }}>
          <label htmlFor="newsletter_website">Website</label>
          <input
            type="text"
            id="newsletter_website"
            name="newsletter_website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
        <div className="w-full flex items-center">
          <input
            type="email"
            required
            maxLength={320}
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={status === "loading" || status === "success"}
            className="w-full px-4 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-1 focus:ring-gray-900 disabled:bg-gray-100 disabled:text-gray-500"
          />
          <button
            type="submit"
            disabled={status === "loading" || status === "success"}
            className="bg-gray-900 text-white px-4 py-2 rounded-r-md font-semibold hover:bg-gray-800 transition duration-300 disabled:bg-gray-400 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {status === "loading" ? "Subscribing..." : "Subscribe"}
          </button>
        </div>
        <TurnstileWidget
          onVerify={(token) => setTurnstileToken(token)}
          onExpire={() => setTurnstileToken("")}
          resetSignal={turnstileReset}
        />
      </form>
    </div>
  );
};
