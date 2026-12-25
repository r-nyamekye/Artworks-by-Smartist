import type { MetadataRoute } from "next";
import { siteConfig } from "@/config";
import { supabasePublic } from "@/lib/supabase";

export const revalidate = 3600;

const PAGE_SIZE = 1000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url;

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/gallery`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/commission`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/tutorials`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/artist-spotlights`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/faq`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms-of-service`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  try {
    if (supabasePublic) {
      const blogRoutes: MetadataRoute.Sitemap = [];
      let offset = 0;

      while (true) {
        const { data: blogs, error } = await supabasePublic
          .from("blogs")
          .select("id, created_at")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1);

        if (error || !blogs || blogs.length === 0) break;

        for (const post of blogs as Array<{ id: string; created_at?: string }>) {
          blogRoutes.push({
            url: `${baseUrl}/blog/${encodeURIComponent(String(post.id))}`,
            lastModified: post.created_at ? new Date(post.created_at) : new Date(),
            changeFrequency: "monthly",
            priority: 0.7,
          });
        }

        if (blogs.length < PAGE_SIZE) break;
        offset += PAGE_SIZE;
      }

      return [...staticRoutes, ...blogRoutes];
    }
  } catch {
    // Return static routes if database is unreachable during sitemap generation
  }

  return staticRoutes;
}
