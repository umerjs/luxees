// Vercel Serverless Function: prerenders Open Graph meta tags for product pages
// so that link previews on WhatsApp, Facebook, X, iMessage, Slack, Telegram, etc.
// show the product's thumbnail, title and description.
//
// Real users (non-crawler user agents) get redirected to the SPA route, which
// renders the full client-side experience.

// Lightweight inline types to avoid adding @vercel/node as a dependency.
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

const escapeHtml = (s: string) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const buildHtml = (params: {
  title: string;
  description: string;
  image: string;
  url: string;
  price?: number;
  currency?: string;
  availability?: string;
}) => {
  const {
    title,
    description,
    image,
    url,
    price,
    currency = "PKR",
    availability,
  } = params;

  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const i = escapeHtml(image);
  const u = escapeHtml(url);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${t}</title>
<meta name="description" content="${d}" />
<link rel="canonical" href="${u}" />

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
${availability ? `<meta property="product:availability" content="${escapeHtml(availability)}" />` : ""}

<!-- Twitter -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${t}" />
<meta name="twitter:description" content="${d}" />
<meta name="twitter:image" content="${i}" />
<meta name="twitter:image:alt" content="${t}" />

<!-- Redirect real browsers to the SPA -->
<meta http-equiv="refresh" content="0; url=${u}" />
</head>
<body>
<h1>${t}</h1>
<p>${d}</p>
<img src="${i}" alt="${t}" width="600" />
<p><a href="${u}">View product</a></p>
<script>window.location.replace(${JSON.stringify(url)});</script>
</body>
</html>`;
};

const CRAWLER_REGEX =
  /facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|telegrambot|whatsapp|discordbot|pinterest|redditbot|bingbot|googlebot|google-inspectiontool|applebot|skypeuripreview|embedly|quora link preview|outbrain|vkshare|w3c_validator|baiduspider|yandex/i;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const id = (req.query.id as string) || "";
    const ua = String(req.headers["user-agent"] || "");
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "luxees.lovable.app");
    const proto = String(req.headers["x-forwarded-proto"] || "https");
    const productUrl = `${proto}://${host}/products/${encodeURIComponent(id)}`;

    const isCrawler = CRAWLER_REGEX.test(ua);

    // Non-crawlers: bounce straight to the SPA
    if (!isCrawler || !id) {
      res.setHeader("Location", productUrl);
      res.status(302).end();
      return;
    }

    // Fetch product from Supabase REST
    const productRes = await fetch(
      `${SUPABASE_URL}/rest/v1/products?id=eq.${encodeURIComponent(id)}&select=id,name,description,price,image_url,stock,category&limit=1`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Accept: "application/json",
        },
      },
    );

    interface ProductRow {
      id: string;
      name: string;
      description: string | null;
      price: number;
      image_url: string | null;
      stock: number;
      category?: string | null;
    }

    let product: ProductRow | null = null;

    if (productRes.ok) {
      const rows = (await productRes.json()) as ProductRow[] | null;
      if (Array.isArray(rows) && rows.length > 0) product = rows[0];
    }

    // Try to find a richer image from product_images
    let image = product?.image_url || `${proto}://${host}${FALLBACK_IMAGE}`;
    if (product) {
      try {
        const imgRes = await fetch(
          `${SUPABASE_URL}/rest/v1/product_images?product_id=eq.${encodeURIComponent(id)}&select=image_url&order=position.asc&limit=1`,
          {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
              Accept: "application/json",
            },
          },
        );
        if (imgRes.ok) {
          const imgs = (await imgRes.json()) as Array<{ image_url: string }>;
          if (Array.isArray(imgs) && imgs[0]?.image_url) image = imgs[0].image_url;
        }
      } catch {
        // ignore — fall back to product.image_url
      }
    }

    const title = product
      ? `${product.name} | ${SITE_NAME}`
      : `${SITE_NAME}`;
    const description =
      product?.description?.slice(0, 200) ||
      `Shop ${product?.name || "premium fashion"} at ${SITE_NAME}.`;
    const availability =
      product && product.stock > 0 ? "in stock" : product ? "out of stock" : undefined;

    const html = buildHtml({
      title,
      description,
      image,
      url: productUrl,
      price: product?.price,
      currency: "PKR",
      availability,
    });

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
    res.status(200).send(html);
  } catch (err) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(200).send(
      buildHtml({
        title: SITE_NAME,
        description: "Premium fashion at LUXEES.",
        image: `${FALLBACK_IMAGE}`,
        url: "/",
      }),
    );
  }
}
