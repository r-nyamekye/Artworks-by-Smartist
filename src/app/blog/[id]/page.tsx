import { supabasePublic } from "@/lib/supabase";
import { FALLBACK_BLOGS, formatBlogDate } from "@/constants/fallbackBlogs";
import BlogDetailClient, { BlogPost } from "./BlogDetailClient";

export const revalidate = 0;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}

function mapBlogPost(item: any, fallbackId: string): BlogPost {
  return {
    id: String(item.id || item._id || fallbackId),
    title: item.title || item.description || "Featured Artwork & Story",
    description: item.description || "",
    image: item.image || item.src || "",
    social_post_url: item.social_post_url || "",
    date: formatBlogDate(item.created_at || item.date),
  };
}

export default async function BlogPostPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const from = Array.isArray(resolvedSearchParams?.from)
    ? resolvedSearchParams.from[0]
    : resolvedSearchParams?.from;

  let initialBlog: BlogPost | null = null;
  let initialRelated: BlogPost[] = [];
  let serverResolved = false;

  try {
    let foundItem: any = null;
    let queryErrored = false;

    if (supabasePublic) {
      if (UUID_REGEX.test(id)) {
        const { data, error } = await supabasePublic
          .from("blogs")
          .select("*")
          .eq("id", id)
          .maybeSingle();
        if (error) queryErrored = true;
        if (!error && data) foundItem = data;
      }

      if (!foundItem) {
        const { data, error } = await supabasePublic
          .from("blogs")
          .select("*")
          .eq("_id", id)
          .maybeSingle();
        if (error) queryErrored = true;
        if (!error && data) foundItem = data;
      }
    }

    if (!foundItem) {
      const fallback = FALLBACK_BLOGS.find((b) => b.id === id || b._id === id);
      if (fallback) {
        foundItem = fallback;
      }
    }

    if (foundItem) {
      initialBlog = mapBlogPost(foundItem, id);
      serverResolved = true;

      if (supabasePublic) {
        const excludeId = String(foundItem.id || id);
        let relQuery = supabasePublic
          .from("blogs")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(3);

        if (UUID_REGEX.test(excludeId)) {
          relQuery = relQuery.neq("id", excludeId);
        }

        const { data: relData } = await relQuery;
        if (relData && relData.length > 0) {
          initialRelated = relData
            .filter((item: any) => String(item.id || item._id) !== excludeId)
            .map((item: any) => mapBlogPost(item, String(item.id || item._id)));
        }
      }

      if (initialRelated.length === 0) {
        initialRelated = FALLBACK_BLOGS.filter(
          (b) => b.id !== id && b._id !== id
        )
          .slice(0, 3)
          .map((b) => mapBlogPost(b, b.id));
      }
    } else if (!queryErrored) {
      serverResolved = true;
    }
  } catch {
    serverResolved = false;
  }

  return (
    <BlogDetailClient
      key={id}
      id={id}
      from={from}
      initialBlog={initialBlog}
      initialRelated={initialRelated}
      serverResolved={serverResolved}
    />
  );
}
