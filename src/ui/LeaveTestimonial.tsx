"use client";

import React, { useState } from "react";
import toast from "react-hot-toast";
import { X, Send, Sparkles, MessageSquare } from "lucide-react";
import { TurnstileWidget } from "@/ui/TurnstileWidget";
import { getErrorMessage } from "@/lib/types";

export interface SubmittedTestimonial {
  id: string;
  name: string;
  role: string | null;
  text: string;
  status: "pending";
  approved: false;
  social_post_url: string | null;
  created_at: string;
}

interface LeaveTestimonialProps {
  onTestimonialSubmitted?: (testimonial: SubmittedTestimonial) => void;
}

export const LeaveTestimonial: React.FC<LeaveTestimonialProps> = ({
  onTestimonialSubmitted,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [formData, setFormData] = useState({
    name: "",
    role: "",
    text: "",
    social_post_url: "",
    website: "", // Honeypot field for bot detection
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot check: If bots fill out hidden field, exit gracefully without inserting
    if (formData.website) {
      toast.success(
        "Testimonial submitted successfully! It is now pending admin approval."
      );
      setIsOpen(false);
      return;
    }

    if (!formData.name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    if (!formData.text.trim()) {
      toast.error("Please enter your testimonial.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          role: formData.role.trim(),
          text: formData.text.trim(),
          social_post_url: formData.social_post_url.trim(),
          website: formData.website,
          turnstileToken,
        }),
      });

      const result = (await res.json()) as {
        success?: boolean;
        error?: string;
        testimonial?: SubmittedTestimonial;
      };

      if (!res.ok || !result.success) {
        toast.error(
          result.error || "Failed to submit testimonial. Please try again."
        );
        setTurnstileToken("");
        setTurnstileReset((prev) => prev + 1);
        setLoading(false);
        return;
      }

      toast.success(
        "Testimonial submitted successfully! It is now pending admin approval."
      );

      if (onTestimonialSubmitted && result.testimonial) {
        onTestimonialSubmitted(result.testimonial);
      }

      setIsOpen(false);
      setFormData({
        name: "",
        role: "",
        text: "",
        social_post_url: "",
        website: "",
      });
      setTurnstileToken("");
      setTurnstileReset((prev) => prev + 1);
    } catch (err: unknown) {
      console.error("Testimonial submission failed:", err);
      toast.error(
        getErrorMessage(err, "Failed to submit testimonial. Please try again.")
      );
      setTurnstileToken("");
      setTurnstileReset((prev) => prev + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-6 py-2.5 bg-gray-900 text-white rounded-full font-medium shadow-sm hover:bg-black transition-all duration-300 hover:shadow-md text-sm"
      >
        <MessageSquare className="w-4 h-4" />
        <span>Leave a Review</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col border border-gray-100 relative">
            {/* Header */}
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    Share Your Experience
                  </h3>
                  <p className="text-xs text-gray-500">
                    Your review will appear pending admin approval.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              {/* Honeypot field hidden from real users */}
              <div className="hidden" aria-hidden="true" style={{ display: "none" }}>
                <label htmlFor="website">Website</label>
                <input
                  type="text"
                  id="website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.website}
                  onChange={(e) =>
                    setFormData({ ...formData, website: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Your Name *
                </label>
                <input
                  required
                  type="text"
                  maxLength={200}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-900 focus:outline-none transition-colors text-sm"
                  placeholder="e.g. Sarah Mitchell"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Your Title / Role (Optional)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-900 focus:outline-none transition-colors text-sm"
                  placeholder="e.g. Art Enthusiast, Collector, Interior Designer"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Testimonial *
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={formData.text}
                  onChange={(e) =>
                    setFormData({ ...formData, text: e.target.value })
                  }
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-900 focus:outline-none transition-colors text-sm resize-none"
                  placeholder="Write your thoughts about the pencil artwork, commission experience, or quality..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Social Media Post URL (Optional)
                </label>
                <input
                  type="url"
                  maxLength={500}
                  value={formData.social_post_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      social_post_url: e.target.value,
                    })
                  }
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-gray-900 focus:outline-none transition-colors text-sm"
                  placeholder="https://www.instagram.com/p/... or https://www.tiktok.com/@..."
                />
                <p className="text-xs text-gray-400 mt-1">
                  Share a post featuring our artwork to embed with your review.
                </p>
              </div>

              <TurnstileWidget
                onVerify={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken("")}
                resetSignal={turnstileReset}
              />

              {/* Actions */}
              <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  disabled={loading}
                  className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-gray-900 text-white rounded-full font-medium text-sm hover:bg-black transition-all shadow-sm disabled:opacity-50"
                >
                  {loading ? (
                    <span>Submitting...</span>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Review</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
