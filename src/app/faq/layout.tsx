import type { Metadata } from "next";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: `Answers to common questions about commissions, materials, timelines, and delivery at ${siteConfig.name}.`,
  alternates: { canonical: `${siteConfig.url}/faq` },
};

export default function FAQLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
