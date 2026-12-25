"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Calendar } from "lucide-react";
import { SocialEmbed } from "@/ui/SocialEmbed";
import { supabasePublic } from "@/lib/supabase";
import { formatBlogDate } from "@/lib/formatDate";
import { BlogRow } from "@/lib/types";
import {
  saveBlogScrollPosition,
  peekBlogScrollRestore,
  clearBlogScrollRestore,
  scrollToSavedY,
} from "@/lib/blogScroll";

export interface BlogItem {
  id?: string | number;
  image?: string;
  src?: string;
  title?: string;
  description?: string;
  date?: string;
  social_post_url?: string;
}

interface HomeArticlesProps {
  articles: BlogItem[];
  shouldFetchClient?: boolean;
}

export const HomeArticles: React.FC<HomeArticlesProps> = ({
  articles,
  shouldFetchClient = false,
}) => {
  const [articleList, setArticleList] = useState<BlogItem[]>(articles || []);
  const [isLoading, setIsLoading] = useState<boolean>(
    shouldFetchClient && (!articles || articles.length === 0)
  );
  const [hasError, setHasError] = useState<boolean>(false);
  const pendingRestoreYRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = peekBlogScrollRestore("home");
    if (saved) {
      pendingRestoreYRef.current = saved.y;
      clearBlogScrollRestore("home");
    }
  }, []);

  useEffect(() => {
    if (isLoading || pendingRestoreYRef.current === null) return;
    const targetY = pendingRestoreYRef.current;
    pendingRestoreYRef.current = null;
    scrollToSavedY(targetY);
  }, [isLoading, articleList.length]);

  useEffect(() => {
    // Only sync incoming SSR articles when we actually received some,
    // so a parent re-render with an empty fallback array never wipes
    // articles already loaded on the client back to a loading skeleton.
    if (articles && articles.length > 0) {
      setArticleList(articles);
      setIsLoading(false);
    }
  }, [articles]);

  useEffect(() => {
    // Only fetch on the client when SSR timed out or failed, so cards never
    // swap out from under the user's cursor right as they click one.
    if (!shouldFetchClient || (articles && articles.length > 0)) return;

    let isMounted = true;
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        setHasError(true);
        setIsLoading(false);
      }
    }, 5000);

    const fetchFresh = async () => {
      try {
        if (!supabasePublic) {
          if (isMounted) {
            setHasError(true);
            setIsLoading(false);
          }
          return;
        }
        const { data, error } = await supabasePublic
          .from("blogs")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(3);

        if (!isMounted) return;

        if (error) {
          setHasError(true);
        } else if (data && data.length > 0) {
          setHasError(false);
          setArticleList(
            (data as BlogRow[]).map((item) => ({
              id: item.id || item._id || undefined,
              image: item.image || undefined,
              src: item.image || undefined,
              title: item.title || item.description || "Featured Artwork & Story",
              description: item.description || undefined,
              date: formatBlogDate(item.created_at),
              social_post_url: item.social_post_url || "",
            }))
          );
        } else {
          setArticleList([]);
        }
      } catch {
        if (isMounted) {
          setHasError(true);
        }
      } finally {
        clearTimeout(timeoutId);
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    fetchFresh();
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
    };
  }, [shouldFetchClient, articles]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 animate-pulse">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="aspect-[16/10] sm:aspect-square w-full bg-gray-200 rounded-2xl sm:rounded-[28px]" />
            <div className="h-4 bg-gray-200 rounded-full w-3/4 mt-1" />
            <div className="h-3.5 bg-gray-200 rounded-full w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (!articleList || articleList.length === 0) {
    return (
      <div className="text-center py-12 px-6 bg-gray-50 rounded-3xl border border-gray-100">
        <Calendar className="w-9 h-9 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-700 font-medium">
          {hasError ? "Could not load articles right now." : "No articles yet"}
        </p>
        <p className="text-xs text-gray-400 mt-1">
          {hasError
            ? "Please refresh the page in a moment."
            : "Check back soon for new stories and pencil art insights."}
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Blog Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
        {articleList.map((article, idx) => {
          const displayImage = article.image || article.src;
          const blogHref = article.id
            ? `/blog/${encodeURIComponent(String(article.id))}?from=home`
            : "/blog";

          return (
            <Link
              key={article.id || idx}
              href={blogHref}
              onClick={() => saveBlogScrollPosition("home")}
              className="group flex flex-col cursor-pointer"
            >
              {/* Media Container - shortened on mobile */}
              <div className="relative aspect-[16/10] sm:aspect-square w-full rounded-2xl sm:rounded-[28px] overflow-hidden bg-gray-100 shadow-sm transition-all duration-300 group-hover:shadow-md">
                {displayImage ? (
                  <Image
                    src={displayImage}
                    alt={article.title || "Blog post"}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                ) : article.social_post_url ? (
                  <div className="w-full h-full overflow-hidden p-3 flex items-center justify-center bg-gray-50 pointer-events-none">
                    <SocialEmbed url={article.social_post_url} />
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <Calendar className="w-12 h-12 stroke-[1.5]" />
                  </div>
                )}
              </div>

              {/* Text Section below matching design */}
              <div className="mt-3.5 px-1 flex flex-col">
                <h3 className="text-base md:text-lg font-bold text-gray-900 leading-snug line-clamp-1 group-hover:text-gray-600 transition-colors">
                  {article.title || article.description}
                </h3>
                <div className="flex items-center gap-1.5 text-xs md:text-sm text-gray-400 font-medium mt-1">
                  {article.date && <time>{article.date}</time>}
                  {article.title && article.description && (
                    <>
                      <span>•</span>
                      <span className="line-clamp-1 text-gray-500 font-normal">
                        {article.description}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* "See All Articles" link at the bottom of the section */}
      <div className="mt-8 sm:mt-12 flex justify-center">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-gray-900 font-semibold text-sm sm:text-base hover:text-gray-600 transition-colors group py-2"
        >
          <span className="relative">
            See All Articles
            <span className="block h-[1.5px] bg-gray-900 scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
          </span>
          <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>
    </>
  );
};
