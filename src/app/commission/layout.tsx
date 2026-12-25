import type { Metadata } from "next";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Request a Commission",
  description: `Commission a custom hand-drawn pencil portrait or artwork from ${siteConfig.name}.`,
  alternates: { canonical: `${siteConfig.url}/commission` },
};

export default function CommissionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
