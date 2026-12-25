import type { Metadata } from "next";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Tutorials",
  description: `Step-by-step pencil drawing tutorials and technique videos by ${siteConfig.name}.`,
  alternates: { canonical: `${siteConfig.url}/tutorials` },
};

export default function TutorialsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
