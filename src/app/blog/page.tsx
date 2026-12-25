import { supabasePublic } from "@/lib/supabase";
import { FALLBACK_BLOGS, formatBlogDate } from "@/constants/fallbackBlogs";
import BlogListClient, { BlogListItem } from "./BlogListClient";

export const revalidate = 0;

export default async function BlogPage() {
  let initialBlogs: BlogListItem[] = [];
  let shouldFetchClient = false;

  try {
    if (!supabasePublic) {
      initialBlogs = FALLBACK_BLOGS as BlogListItem[];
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
        initialBlogs = result.data.map((item: any) => ({
          id: item.id || item._id,
          image: item.image || "",
          description: item.description || "",
          title: item.title,
          social_post_url: item.social_post_url || "",
          date: formatBlogDate(item.created_at),
        }));
      } else {
        initialBlogs = FALLBACK_BLOGS as BlogListItem[];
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
