import type { Metadata } from "next";

export const SITE_NAME = "LUXEES";
export const SITE_TAGLINE = "LUXEES — Premium Fashion & Modern Luxury";
export const DEFAULT_DESCRIPTION =
  "Discover timeless luxury fashion, tailored outerwear, accessories, and modern seasonal collections at LUXEES.";
export const DEFAULT_OG_IMAGE =
  "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785614598/k5cvr3eooteikf2wy2gr.jpg";

export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];

  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed) {
      return trimmed.replace(/\/+$/, "");
    }
  }

  return "https://luxee-store.vercel.app";
}

export function resolveAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteUrl()}${normalized}`;
}

export const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
};

export const INDEX_ROBOTS: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

export function buildPageMetadata(options: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string | null;
  type?: "website" | "article";
  noIndex?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
}): Metadata {
  const canonicalUrl = resolveAbsoluteUrl(options.path);
  const ogImage = resolveAbsoluteUrl(options.image || DEFAULT_OG_IMAGE);
  const truncatedDescription =
    options.description.length > 160
      ? `${options.description.slice(0, 157).trimEnd()}...`
      : options.description;

  return {
    title: options.title,
    description: truncatedDescription,
    keywords: options.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: options.noIndex ? NOINDEX_ROBOTS : INDEX_ROBOTS,
    openGraph: {
      type: options.type ?? "website",
      siteName: SITE_NAME,
      title: options.title,
      description: truncatedDescription,
      url: canonicalUrl,
      locale: "en_US",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: options.title,
        },
      ],
      ...(options.type === "article"
        ? {
            publishedTime: options.publishedTime,
            modifiedTime: options.modifiedTime,
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: options.title,
      description: truncatedDescription,
      images: [ogImage],
    },
  };
}

export function buildNoIndexMetadata(
  title: string,
  description = DEFAULT_DESCRIPTION,
): Metadata {
  return {
    title,
    description,
    robots: NOINDEX_ROBOTS,
  };
}

export function buildOrganizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: SITE_NAME,
    url: siteUrl,
    logo: `${siteUrl}/android-chrome-512x512.png`,
    image: DEFAULT_OG_IMAGE,
    description: DEFAULT_DESCRIPTION,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: resolveAbsoluteUrl(item.path),
    })),
  };
}

export function buildProductJsonLd(input: {
  id: string;
  slug?: string | null;
  name: string;
  description?: string | null;
  image?: string | null;
  price: number;
  salePrice?: number | null;
  saleEndsAt?: string | null;
  stock: number;
  category?: string;
  ratingAverage?: number;
  ratingCount?: number;
}) {
  const canonicalPath = `/products/${encodeURIComponent(input.slug || input.id)}`;
  const url = resolveAbsoluteUrl(canonicalPath);
  const saleActive =
    input.salePrice !== null &&
    input.salePrice !== undefined &&
    input.salePrice > 0 &&
    input.salePrice < input.price &&
    (!input.saleEndsAt || new Date(input.saleEndsAt).getTime() > Date.now());
  const effectivePrice = saleActive ? input.salePrice! : input.price;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description || `${input.name} from ${SITE_NAME}`,
    image: [resolveAbsoluteUrl(input.image || DEFAULT_OG_IMAGE)],
    sku: input.id,
    category: input.category,
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "PKR",
      price: effectivePrice.toFixed(2),
      availability:
        input.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(input.ratingCount && input.ratingCount > 0 && input.ratingAverage
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Math.round(input.ratingAverage * 10) / 10,
            reviewCount: input.ratingCount,
          },
        }
      : {}),
  };
}
