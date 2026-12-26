"use client";
import React, { useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import toast from "react-hot-toast";
import { TurnstileWidget } from "@/ui/TurnstileWidget";

const ContactForm: React.FC = () => {
  const form = useRef<HTMLFormElement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const sendEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.current) return;
    setIsSubmitting(true);

    const formData = new FormData(form.current);
    const user_website = (formData.get("user_website") as string) || "";
    if (user_website) {
      // Honeypot caught bot submission - exit silently
      toast.success("Your message has been sent successfully!");
      form.current?.reset();
      setIsSubmitting(false);
      return;
    }

    const name = ((formData.get("name") as string) || "").trim();
    const email = ((formData.get("email") as string) || "").trim();
    const message = ((formData.get("message") as string) || "").trim();

    if (!name || name.length > 200) {
      toast.error("Name must be between 1 and 200 characters.");
      setIsSubmitting(false);
      return;
    }
    if (!email || email.length < 3 || email.length > 320) {
      toast.error("Please enter a valid email address.");
      setIsSubmitting(false);
      return;
    }
    if (!message || message.length > 5000) {
      toast.error("Message must be between 1 and 5000 characters.");
      setIsSubmitting(false);
      return;
    }

    try {
      const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
      const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
      const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

      if (!serviceId || !templateId || !publicKey) {
        toast.error(
          "Contact form email service is not configured. Please try again later or email us directly."
        );
        setIsSubmitting(false);
        return;
      }

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          message,
          user_website,
          turnstileToken,
        }),
      });
      const result = (await res.json()) as { success?: boolean; error?: string };

      if (!res.ok || !result.success) {
        toast.error(result.error || "Failed to send your message. Please try again.");
        setTurnstileToken("");
        setTurnstileReset((prev) => prev + 1);
        setIsSubmitting(false);
        return;
      }

      await emailjs.sendForm(serviceId, templateId, form.current, {
        publicKey,
      });

      toast.success("Your message has been sent successfully!");
      form.current?.reset();
      setTurnstileToken("");
      setTurnstileReset((prev) => prev + 1);
    } catch (error) {
      console.error("FAILED...", error);
      toast.error("Failed to send your message. Please try again.");
      setTurnstileToken("");
      setTurnstileReset((prev) => prev + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form ref={form} onSubmit={sendEmail} className="space-y-5">
      {/* Honeypot field for bot spam prevention */}
      <div className="hidden" aria-hidden="true" style={{ display: "none" }}>
        <label htmlFor="user_website">Website</label>
        <input
          type="text"
          id="user_website"
          name="user_website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <label
            className="block text-gray-700 font-medium text-sm mb-1"
            htmlFor="name"
          >
            Your Name
          </label>
          <input
            id="name"
            className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-shadow"
            name="name"
            type="text"
            maxLength={200}
            required
          />
        </div>

        <div className="flex-1">
          <label
            className="block text-gray-700 font-medium text-sm mb-1"
            htmlFor="email"
          >
            Your Email
          </label>
          <input
            id="email"
            className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-shadow"
            name="email"
            type="email"
            maxLength={320}
            required
          />
        </div>
      </div>

      <div>
        <label
          className="block text-gray-700 font-medium text-sm mb-1"
          htmlFor="message"
        >
          Your Message
        </label>
        <textarea
          id="message"
          className="w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-shadow"
          name="message"
          rows={5}
          maxLength={5000}
          required
        />
      </div>

      <TurnstileWidget
        onVerify={(token) => setTurnstileToken(token)}
        onExpire={() => setTurnstileToken("")}
        resetSignal={turnstileReset}
      />

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-gray-900 text-white py-3 rounded-lg hover:bg-black transition-colors font-semibold flex items-center justify-center shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
      >
        <svg
          className={`w-5 h-5 mr-2 ${isSubmitting ? "animate-spin" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          {isSubmitting ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          )}
        </svg>
        {isSubmitting ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
};

export default ContactForm;
