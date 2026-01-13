import { useEffect } from "react";

interface SEOHeadProps {
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: "website" | "article" | "product";
  structuredData?: object;
  noIndex?: boolean;
}

/**
 * SEO Head component for managing page-level meta tags
 * Updates document head with meta tags for SEO and social sharing
 */
export const SEOHead = ({
  title,
  description,
  keywords,
  canonicalUrl,
  ogImage = "https://luxurious-store.vercel.app/assets/hero-banner-BXWkFNj9.jpg",
  ogType = "website",
  structuredData,
  noIndex = false,
}: SEOHeadProps) => {
  const baseUrl = "https://luxurious-store.vercel.app";
  const fullTitle = title.includes("LUXE") ? title : `${title} | LUXE Premium Fashion`;
  const fullCanonical = canonicalUrl?.startsWith("http") ? canonicalUrl : `${baseUrl}${canonicalUrl || ""}`;

  useEffect(() => {
    // Update document title
    document.title = fullTitle;

    // Helper to update or create meta tags
    const updateMeta = (name: string, content: string, property?: boolean) => {
      const attr = property ? "property" : "name";
      let meta = document.querySelector(`meta[${attr}="${name}"]`);
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute(attr, name);
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", content);
    };

    // Update meta tags
    updateMeta("description", description);
    if (keywords) updateMeta("keywords", keywords);
    
    // Robots meta
    if (noIndex) {
      updateMeta("robots", "noindex, nofollow");
    } else {
      updateMeta("robots", "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
    }

    // Open Graph
    updateMeta("og:title", fullTitle, true);
    updateMeta("og:description", description, true);
    updateMeta("og:type", ogType, true);
    updateMeta("og:url", fullCanonical, true);
    updateMeta("og:image", ogImage, true);
    updateMeta("og:site_name", "LUXE Premium Fashion", true);

    // Twitter Card
    updateMeta("twitter:card", "summary_large_image");
    updateMeta("twitter:title", fullTitle);
    updateMeta("twitter:description", description);
    updateMeta("twitter:image", ogImage);

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", fullCanonical);

    // Structured Data
    if (structuredData) {
      const existingScript = document.getElementById("page-structured-data");
      if (existingScript) existingScript.remove();

      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.id = "page-structured-data";
      script.text = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }

    // Cleanup
    return () => {
      const script = document.getElementById("page-structured-data");
      if (script) script.remove();
    };
  }, [fullTitle, description, keywords, fullCanonical, ogImage, ogType, structuredData, noIndex]);

  return null;
};

/**
 * Generate WebPage structured data
 */
export const generateWebPageSchema = (params: {
  name: string;
  description: string;
  url: string;
}) => ({
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: params.name,
  description: params.description,
  url: params.url,
  isPartOf: {
    "@type": "WebSite",
    name: "LUXE Premium Fashion",
    url: "https://luxurious-store.vercel.app",
  },
});

/**
 * Generate FAQ structured data
 */
export const generateFAQSchema = (faqs: Array<{ question: string; answer: string }>) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
});

/**
 * Generate BreadcrumbList structured data
 */
export const generateBreadcrumbSchema = (items: Array<{ name: string; url: string }>) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

/**
 * Generate LocalBusiness structured data
 */
export const generateLocalBusinessSchema = () => ({
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: "LUXE Premium Fashion",
  description: "Discover timeless pieces that define modern elegance. Premium fashion clothing and accessories.",
  url: "https://luxurious-store.vercel.app",
  logo: "https://luxurious-store.vercel.app/assets/hero-banner-BXWkFNj9.jpg",
  image: "https://luxurious-store.vercel.app/assets/hero-banner-BXWkFNj9.jpg",
  priceRange: "$$",
  address: {
    "@type": "PostalAddress",
    streetAddress: "123 Fashion Avenue",
    addressLocality: "New York",
    addressRegion: "NY",
    postalCode: "10001",
    addressCountry: "US",
  },
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+1-555-LUXE-SHOP",
    contactType: "customer service",
    email: "contact@luxefashion.com",
    availableLanguage: ["English"],
  },
  sameAs: [
    "https://facebook.com/luxefashion",
    "https://instagram.com/luxefashion",
    "https://twitter.com/luxefashion",
  ],
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: "00:00",
    closes: "23:59",
  },
});
