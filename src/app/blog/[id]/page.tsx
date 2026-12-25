import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config";
import { supabasePublic } from "@/lib/supabase";
import { formatBlogDate } from "@/lib/formatDate";
import { BlogRow } from "@/lib/types";
import BlogDetailClient, { BlogPost } from "./BlogDetailClient";

export const revalidate = 60;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function truncateDescription(text: string | null | undefined, max = 155): string {
  const cleaned = (text || "").replace(/\s+/g, " ").trim();
  if (!cleaned) return `Read this article from ${siteConfig.name}.`;
  return cleaned.length > max ? `${cleaned.slice(0, max - 1).trimEnd()}…` : cleaned;
}

async function fetchBlogById(id: string): Promise<{ item: BlogRow | null; errored: boolean }> {
  let foundItem: BlogRow | null = null;
  let queryErrored = false;

  if (supabasePublic) {
    if (UUID_REGEX.test(id)) {
      const { data, error } = await supabasePublic
        .from("blogs")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) queryErrored = true;
      if (!error && data) foundItem = data as BlogRow;
    }

    if (!foundItem) {
      const { data, error } = await supabasePublic
        .from("blogs")
        .select("*")
        .eq("_id", id)
        .maybeSingle();
      if (error) queryErrored = true;
      if (!error && data) foundItem = data as BlogRow;
    }
  }

  return { item: foundItem, errored: queryErrored };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const { item } = await fetchBlogById(id);
    if (!item) {
      return {
        title: "Article Not Found",
        alternates: { canonical: `${siteConfig.url}/blog/${encodeURIComponent(id)}` },
      };
    }

    const title = item.title || "Featured Artwork & Story";
    const description = truncateDescription(item.description);
    const canonical = `${siteConfig.url}/blog/${encodeURIComponent(String(item.id || id))}`;
    const images = item.image ? [{ url: item.image, alt: title }] : undefined;

    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title,
        description,
        url: canonical,
        siteName: siteConfig.name,
        type: "article",
        ...(images ? { images } : {}),
      },
      twitter: {
        card: images ? "summary_large_image" : "summary",
        title,
        description,
        ...(item.image ? { images: [item.image] } : {}),
      },
    };
  } catch {
    return {
      title: "Blog Article",
      description: `Read pencil art stories and tutorials from ${siteConfig.name}.`,
      alternates: { canonical: `${siteConfig.url}/blog/${encodeURIComponent(id)}` },
    };
  }
}

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}

function mapBlogPost(item: BlogRow, fallbackId: string): BlogPost {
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
    const { item: foundItem, errored: queryErrored } = await fetchBlogById(id);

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
          initialRelated = (relData as BlogRow[])
            .filter((item) => String(item.id || item._id) !== excludeId)
            .map((item) => mapBlogPost(item, String(item.id || item._id)));
        }
      }
    } else if (!queryErrored) {
      notFound();
    }
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "digest" in err &&
      typeof (err as { digest?: unknown }).digest === "string" &&
      (err as { digest: string }).digest.startsWith("NEXT_HTTP_ERROR_FALLBACK")
    ) {
      throw err;
    }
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
