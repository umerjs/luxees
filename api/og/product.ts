type VercelRequest = {
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
};

type VercelResponse = {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => VercelResponse;
  send: (body: string) => void;
  end: () => void;
};

const SUPABASE_URL = "https://ystppjnzvfewdbydsayu.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtneWJ5ZXpiZWVpdmJxd3FhaWpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyMzg3ODAsImV4cCI6MjA4MjgxNDc4MH0.gUaglsKng-X_DBRWnTPVTIgPdvyvlPgtu0oMbCJ8q9s";

const FALLBACK_IMAGE = "/og-image.jpg";
const SITE_NAME = "LUXEES Premium Fashion";
const SITE_DESCRIPTION =
  "Discover premium fashion at LUXEES - Pakistan's leading luxury fashion destination";
const SITE_URL = "https://luxee-store.vercel.app";

// Enhanced caching strategy
const CACHE_DURATION = {
  CRAWLER: 3600, // 1 hour for crawlers
  ERROR: 300, // 5 minutes for errors
  SUCCESS: 86400, // 24 hours for successful responses
};

const escapeHtml = (s: string) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatPrice = (price: number, currency: string = "PKR"): string => {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

const getImageOptimizedUrl = (
  url: string,
  width: number = 1200,
  height: number = 1200,
): string => {
  if (!url || url.startsWith("/")) return url;

  // If using Supabase storage, you can add transformation params
  if (url.includes("supabase.co")) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}width=${width}&height=${height}&quality=80`;
  }

  return url;
};

const buildHtml = (params: {
  title: string;
  description: string;
  image: string;
  url: string;
  price?: number;
  currency?: string;
  availability?: string;
  brand?: string;
  sku?: string;
  category?: string;
  rating?: number;
  reviewCount?: number;
}) => {
  const {
    title,
    description,
    image,
    url,
    price,
    currency = "PKR",
    availability,
    brand,
    sku,
    category,
    rating,
    reviewCount,
  } = params;

  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const i = escapeHtml(getImageOptimizedUrl(image));
  const u = escapeHtml(url);
  const formattedPrice = price ? formatPrice(price, currency) : "";
  const ratingValue = rating ? rating.toFixed(1) : "";
  const availabilityStatus =
    availability === "in stock" ? "In Stock" : "Out of Stock";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${t}</title>
<meta name="description" content="${d}" />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="${u}" />

<!-- Basic Meta Tags -->
<meta name="author" content="${escapeHtml(SITE_NAME)}" />
<meta name="keywords" content="${escapeHtml(category || "fashion")}, luxury, premium, Pakistan" />

<!-- Open Graph -->
<meta property="og:type" content="product" />
<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
<meta property="og:title" content="${t}" />
<meta property="og:description" content="${d}" />
<meta property="og:url" content="${u}" />
<meta property="og:image" content="${i}" />
<meta property="og:image:secure_url" content="${i}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="1200" />
<meta property="og:image:alt" content="${t}" />
<meta property="og:locale" content="en_US" />
${price !== undefined ? `<meta property="product:price:amount" content="${price}" />` : ""}
<meta property="product:price:currency" content="${currency}" />
${availability ? `<meta property="product:availability" content="${availability}" />` : ""}
${brand ? `<meta property="product:brand" content="${escapeHtml(brand)}" />` : ""}
${sku ? `<meta property="product:retailer_item_id" content="${escapeHtml(sku)}" />` : ""}
${category ? `<meta property="product:category" content="${escapeHtml(category)}" />` : ""}

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:site" content="@luxees" />
<meta name="twitter:title" content="${t}" />
<meta name="twitter:description" content="${d}" />
<meta name="twitter:image" content="${i}" />
<meta name="twitter:image:alt" content="${t}" />

<!-- Structured Data / JSON-LD -->
<script type="application/ld+json">
{
  "@context": "https://schema.org/",
  "@type": "Product",
  "name": "${t.replace(/"/g, '\\"')}",
  "description": "${d.replace(/"/g, '\\"')}",
  "image": "${i.replace(/"/g, '\\"')}",
  "sku": "${(sku || "").replace(/"/g, '\\"')}",
  "brand": {
    "@type": "Brand",
    "name": "${(brand || SITE_NAME).replace(/"/g, '\\"')}"
  },
  ${
    price !== undefined
      ? `"offers": {
    "@type": "Offer",
    "url": "${u.replace(/"/g, '\\"')}",
    "priceCurrency": "${currency}",
    "price": "${price}",
    "priceValidUntil": "${new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]}",
    "availability": "${availability === "in stock" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"}",
    "itemCondition": "https://schema.org/NewCondition",
    "seller": {
      "@type": "Organization",
      "name": "${SITE_NAME.replace(/"/g, '\\"')}"
    }
  }`
      : ""
  }
  ${
    rating
      ? `,
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "${rating}",
    "reviewCount": "${reviewCount || 0}"
  }`
      : ""
  }
}
</script>

<!-- Preload critical resources -->
<link rel="preconnect" href="https://ystppjnzvfewdbydsayu.supabase.co" />
<link rel="dns-prefetch" href="https://ystppjnzvfewdbydsayu.supabase.co" />

<!-- Redirect real browsers to the SPA -->
<meta http-equiv="refresh" content="0; url=${u}" />
</head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#f5f5f5;">
  <div style="max-width:1200px;margin:0 auto;padding:20px;background:white;border-radius:10px;margin-top:20px;">
    <h1 style="color:#333;margin-bottom:10px;">${t}</h1>
    ${price ? `<div style="font-size:24px;color:#e91e63;margin:10px 0;">${escapeHtml(formattedPrice)}</div>` : ""}
    ${availability ? `<div style="display:inline-block;padding:5px 10px;border-radius:5px;font-size:14px;${availability === "in stock" ? "background:#4caf50;color:white;" : "background:#f44336;color:white;"}">${availabilityStatus}</div>` : ""}
    <p style="color:#666;line-height:1.6;margin:20px 0;">${d}</p>
    <div style="text-align:center;margin:30px 0;">
      <img src="${i}" alt="${t}" style="max-width:100%;height:auto;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,0.1);" width="600" height="auto" />
    </div>
    <div style="text-align:center;">
      <a href="${u}" style="display:inline-block;padding:12px 30px;background:#e91e63;color:white;text-decoration:none;border-radius:5px;font-weight:bold;">View Product →</a>
    </div>
    <hr style="margin:30px 0;border:none;border-top:1px solid #eee;" />
    <p style="text-align:center;color:#999;font-size:12px;">${escapeHtml(SITE_NAME)} - Premium Fashion Destination</p>
  </div>
  <script>
    // Immediate redirect for browsers
    if (!/bot|crawler|spider|scraper/i.test(navigator.userAgent)) {
      window.location.replace(${JSON.stringify(url)});
    }
  </script>
</body>
</html>`;
};

const CRAWLER_REGEX =
  /facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|telegrambot|whatsapp|discordbot|pinterest|redditbot|bingbot|googlebot|google-inspectiontool|applebot|skypeuripreview|embedly|quora link preview|outbrain|vkshare|w3c_validator|baiduspider|yandex|duckduckbot|slurp|crawler|spider|scraper|bot/i;

// Cache for product data (in-memory, consider using Redis for production)
const productCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 300000; // 5 minutes

const getCachedProduct = async (id: string, fetchFn: () => Promise<any>) => {
  const cached = productCache.get(id);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const data = await fetchFn();
  if (data) {
    productCache.set(id, { data, timestamp: Date.now() });
  }
  return data;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const startTime = Date.now();

  try {
    const id = (req.query.id as string) || "";
    const ua = String(req.headers["user-agent"] || "");
    const host = String(
      req.headers["x-forwarded-host"] || req.headers.host || SITE_URL,
    );
    const proto = String(req.headers["x-forwarded-proto"] || "https");
    const productUrl = `${proto}://${host}/products/${encodeURIComponent(id)}`;

    const isCrawler = CRAWLER_REGEX.test(ua);

    // Non-crawlers: bounce straight to the SPA (302 is fine for browsers)
    if (!isCrawler || !id) {
      res.setHeader("Location", productUrl);
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.status(302).end();
      return;
    }

    // Fetch product with comprehensive data from Supabase
    const fetchProductData = async () => {
      const productRes = await fetch(
        `${SUPABASE_URL}/rest/v1/products?id=eq.${encodeURIComponent(id)}&select=*`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Accept: "application/json",
          },
        },
      );

      if (!productRes.ok) return null;

      const rows = await productRes.json();
      if (!Array.isArray(rows) || rows.length === 0) return null;

      return rows[0];
    };

    const product = await getCachedProduct(id, fetchProductData);

    // Fetch additional images in parallel
    let additionalImages: string[] = [];
    let averageRating: number | undefined;
    let reviewCount: number | undefined;

    if (product) {
      const promises = [];

      // Fetch product images
      promises.push(
        fetch(
          `${SUPABASE_URL}/rest/v1/product_images?product_id=eq.${encodeURIComponent(id)}&select=image_url&order=position.asc&limit=5`,
          {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
              Accept: "application/json",
            },
          },
        )
          .then(async (res) => {
            if (res.ok) {
              const imgs = await res.json();
              if (Array.isArray(imgs)) {
                additionalImages = imgs
                  .map((img) => img.image_url)
                  .filter(Boolean);
              }
            }
          })
          .catch(() => {}),
      );

      // Fetch product reviews/ratings if available
      promises.push(
        fetch(
          `${SUPABASE_URL}/rest/v1/reviews?product_id=eq.${encodeURIComponent(id)}&select=rating&limit=1000`,
          {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
              Accept: "application/json",
            },
          },
        )
          .then(async (res) => {
            if (res.ok) {
              const reviews = await res.json();
              if (Array.isArray(reviews) && reviews.length > 0) {
                const totalRating = reviews.reduce(
                  (sum, r) => sum + (r.rating || 0),
                  0,
                );
                averageRating = totalRating / reviews.length;
                reviewCount = reviews.length;
              }
            }
          })
          .catch(() => {}),
      );

      await Promise.allSettled(promises);
    }

    // Determine the best image to use
    let image = FALLBACK_IMAGE;
    if (product?.image_url) {
      image = product.image_url;
    } else if (additionalImages.length > 0) {
      image = additionalImages[0];
    } else {
      image = `${proto}://${host}${FALLBACK_IMAGE}`;
    }

    const title = product
      ? `${product.name} | ${SITE_NAME}`
      : `Product Not Found | ${SITE_NAME}`;

    const description = product?.description
      ? product.description.length > 160
        ? product.description.substring(0, 157) + "..."
        : product.description
      : `Shop premium fashion at ${SITE_NAME}. ${SITE_DESCRIPTION}`;

    const availability = product
      ? product.stock > 0
        ? "in stock"
        : "out of stock"
      : undefined;

    const price = product?.price;
    const currency = product?.currency || "PKR";
    const brand = product?.brand || SITE_NAME;
    const sku = product?.sku || product?.id;
    const category = product?.category;

    const html = buildHtml({
      title,
      description,
      image,
      url: productUrl,
      price,
      currency,
      availability,
      brand,
      sku,
      category,
      rating: averageRating,
      reviewCount,
    });

    // Set comprehensive cache headers
    const cacheDuration = product
      ? CACHE_DURATION.SUCCESS
      : CACHE_DURATION.ERROR;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader(
      "Cache-Control",
      `public, s-maxage=${cacheDuration}, stale-while-revalidate=${CACHE_DURATION.CRAWLER}`,
    );
    res.setHeader("CDN-Cache-Control", `public, s-maxage=${cacheDuration}`);
    res.setHeader("Vary", "User-Agent");
    res.setHeader("X-Robots-Tag", "index, follow");
    res.setHeader("X-Response-Time", `${Date.now() - startTime}ms`);

    res.status(product ? 200 : 404).send(html);
  } catch (err) {
    console.error("OG image generation error:", err);

    // Send a fallback page even on error
    const fallbackHtml = buildHtml({
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
      image: `${SITE_URL}${FALLBACK_IMAGE}`,
      url: SITE_URL,
    });

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader(
      "Cache-Control",
      `public, s-maxage=${CACHE_DURATION.ERROR}, stale-while-revalidate`,
    );
    res.status(200).send(fallbackHtml);
  }
}
