/**
 * Utility functions to generate JSON-LD structured data for SEO
 */

interface OrganizationSchema {
  "@context": string;
  "@type": string;
  name: string;
  url: string;
  logo: string;
  description: string;
  contactPoint: {
    "@type": string;
    telephone: string;
    contactType: string;
    email: string;
    availableLanguage: string[];
  };
  sameAs: string[];
}

interface ProductSchema {
  "@context": string;
  "@type": string;
  name: string;
  image: string[];
  description: string;
  sku: string;
  brand: {
    "@type": string;
    name: string;
  };
  offers: {
    "@type": string;
    url: string;
    priceCurrency: string;
    price: string;
    availability: string;
    priceValidUntil: string;
  };
  aggregateRating?: {
    "@type": string;
    ratingValue: string;
    reviewCount: string;
  };
}

interface BreadcrumbSchema {
  "@context": string;
  "@type": string;
  itemListElement: Array<{
    "@type": string;
    position: number;
    name: string;
    item?: string;
  }>;
}

interface OrganizationSettings {
  store_name?: string;
  support_email?: string;
  store_phone?: string;
  footer_description?: string;
  social_facebook?: string;
  social_instagram?: string;
  social_x?: string;
}
export const generateOrganizationSchema = (settings?: OrganizationSettings): OrganizationSchema => {
  const baseUrl = window.location.origin;
  const storeName = settings?.store_name || "LUXE Premium Fashion";
  const storeEmail = settings?.support_email || "contact@luxefashion.com";
  const storePhone = settings?.store_phone || "+1-555-LUXE-SHOP";

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: storeName,
    url: baseUrl,
    logo: `${baseUrl}/og-image.jpg`, // Adjust this if logo is dynamic
    description: settings?.footer_description || "Discover timeless pieces that define modern elegance.",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: storePhone,
      contactType: "Customer Service",
      email: storeEmail,
      availableLanguage: ["English"]
    },
    sameAs: [
      settings?.social_facebook || "#",
      settings?.social_instagram || "#",
      settings?.social_x || "#"
    ].filter(link => link && link !== "#")
  };
};

export const generateProductSchema = (
  product: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
    stock: number;
  },
  additionalImages: string[] = [],
  aggregateRating?: { rating: number; count: number }
): ProductSchema => {
  const baseUrl = "https://luxurious-store.vercel.app";
  const productUrl = `${baseUrl}/products/${product.id}`;

  // Prepare images array
  const images = [
    product.image_url || `${baseUrl}/placeholder.svg`,
    ...additionalImages
  ].filter(Boolean);

  // Determine availability based on stock
  const availability = product.stock > 0
    ? "https://schema.org/InStock"
    : "https://schema.org/OutOfStock";

  // Price valid for 1 year from now
  const priceValidUntil = new Date();
  priceValidUntil.setFullYear(priceValidUntil.getFullYear() + 1);

  const schema: ProductSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: images,
    description: product.description || `Premium ${product.name}`,
    sku: product.id,
    brand: {
      "@type": "Brand",
      name: "LUXEE"
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "PKR",
      price: product.price.toFixed(2),
      availability,
      priceValidUntil: priceValidUntil.toISOString().split('T')[0]
    }
  };

  // Add aggregate rating if available
  if (aggregateRating && aggregateRating.count > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: aggregateRating.rating.toFixed(1),
      reviewCount: aggregateRating.count.toString()
    };
  }

  return schema;
};

export const generateBreadcrumbSchema = (
  items: Array<{ name: string; url?: string }>
): BreadcrumbSchema => {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.url && { item: item.url })
    }))
  };
};

/**
 * Helper to create structured data script element
 * Use this in useEffect or component render
 */
export const createStructuredDataScript = (data: unknown, id: string): HTMLScriptElement => {
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.text = JSON.stringify(data);
  script.id = id;
  return script;
};
