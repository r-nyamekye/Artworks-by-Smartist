import type { Metadata } from "next";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "Artist Spotlights",
  description: `Awards, certifications, and masterclass videos featuring ${siteConfig.name}.`,
  alternates: { canonical: `${siteConfig.url}/artist-spotlights` },
};

export default function ArtistSpotlightsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
