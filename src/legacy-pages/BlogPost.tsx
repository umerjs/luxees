"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Calendar, User, ArrowLeft } from "lucide-react";
import { Skeleton } from "@/shared/ui/skeleton";
import DOMPurify from "dompurify";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";

// Reusable SEO Schema Component (you can later extract to src/components/seo/BlogPostSchema.tsx)
const BlogPostSchema = ({ post }: { post: any }) => {
  const SITE_URL = "https://luxee-store.vercel.app";
  const PUBLISHER_NAME = "Luxee Store";
  const PUBLISHER_LOGO = `${SITE_URL}/logo.png`; // Update if you have a real logo URL

  const postUrl = `${SITE_URL}/blog/${post.slug}`;
  const publishDate = post.published_at || post.created_at;
  const modifiedDate = post.updated_at || publishDate;

  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt?.trim() || post.title,
    url: postUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": postUrl,
    },
    datePublished: publishDate,
    dateModified: modifiedDate,
    author: {
      "@type": "Person",
      name: post.author?.trim() || "Luxee Store Team",
    },
    publisher: {
      "@type": "Organization",
      name: PUBLISHER_NAME,
      logo: {
        "@type": "ImageObject",
        url: PUBLISHER_LOGO,
      },
    },
    image: post.image_url
      ? {
          "@type": "ImageObject",
          url: post.image_url,
          width: 1200,
          height: 630,
        }
      : undefined,
    keywords: post.category
      ? post.category.split(",").map((c: string) => c.trim())
      : undefined,
  };

  // Clean undefined values
  const cleanSchema = JSON.parse(JSON.stringify(schema));

  return (
    <script type="application/ld+json">
      {JSON.stringify(cleanSchema, null, 2)}
    </script>
  );
};

const BlogPost = () => {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const router = useRouter();

  const {
    data: post,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["blog-post", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", slug as string)
        .eq("published", true)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!slug,
  });

  // Redirect on error or post not found/not published
  useEffect(() => {
    if (error || (!isLoading && !post)) {
      router.replace("/blog");
    }
  }, [error, isLoading, post, router]);

  if (error || (!isLoading && !post)) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="grow container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <Button variant="ghost" size="sm" asChild className="mb-6">
            <Link href="/blog">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Blog
            </Link>
          </Button>

          {isLoading ? (
            <div className="space-y-6">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-96 w-full" />
              <div className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </div>
          ) : post ? (
            <>
              {/* SEO Schema Markup */}
              <BlogPostSchema post={post} />

              <article>
                <div className="mb-6">
                  <span className="bg-primary/10 text-primary px-3 py-1 rounded text-sm font-medium">
                    {post.category || "General"}
                  </span>
                </div>

                <h1 className="text-4xl font-bold mb-4">{post.title}</h1>

                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    {post.author || "Luxee Store Team"}
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {new Date(
                      post.published_at || post.created_at,
                    ).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                </div>

                {post.image_url && (
                  <div className="aspect-video bg-muted rounded-lg overflow-hidden mb-8">
                    <img
                      src={post.image_url}
                      alt={post.title}
                      className="object-cover w-full h-full"
                      loading="eager"
                      decoding="async"
                    />
                  </div>
                )}

                <div
                  className="prose prose-lg max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(post.content),
                  }}
                />
              </article>
            </>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default BlogPost;
