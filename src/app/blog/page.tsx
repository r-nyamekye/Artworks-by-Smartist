import type { Metadata } from "next";
import { siteConfig } from "@/config";
import { supabasePublic } from "@/lib/supabase";
import { formatBlogDate } from "@/lib/formatDate";
import { BlogRow } from "@/lib/types";
import BlogListClient, { BlogListItem } from "./BlogListClient";

export const metadata: Metadata = {
  title: "Blog",
  description: `Stories, drawing insights, and updates from the pencil art studio at ${siteConfig.name}.`,
  alternates: { canonical: `${siteConfig.url}/blog` },
};

export const revalidate = 60;

export default async function BlogPage() {
  let initialBlogs: BlogListItem[] = [];
  let shouldFetchClient = false;

  try {
    if (!supabasePublic) {
      shouldFetchClient = true;
    } else {
      const fetchBlogs = supabasePublic
        .from("blogs")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });

      const result = await Promise.race([
        fetchBlogs,
        new Promise<{ data: null; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: null, error: new Error("Timeout") }), 4000)
        ),
      ]);

      if (result.error) {
        shouldFetchClient = true;
      } else if (result.data && result.data.length > 0) {
        initialBlogs = (result.data as BlogRow[]).map((item) => ({
          id: item.id || item._id || "",
          image: item.image || "",
          description: item.description || "",
          title: item.title || undefined,
          social_post_url: item.social_post_url || "",
          date: formatBlogDate(item.created_at),
        }));
      }
    }
  } catch {
    shouldFetchClient = true;
  }

  return (
    <BlogListClient
      initialBlogs={initialBlogs}
      shouldFetchClient={shouldFetchClient}
    />
  );
}
