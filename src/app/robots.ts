import type { MetadataRoute } from "next";
import { getSiteUrl } from "../../lib/seo/metadata";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/employee",
          "/employee/",
          "/api/",
          "/auth",
          "/forgot-password",
          "/complete-profile",
          "/checkout",
          "/cart",
          "/order-confirmation",
          "/order-success",
          "/orders",
          "/order-history",
          "/account-settings",
          "/profile",
          "/wishlist",
          "/unsubscribe",
        ],
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "Twitterbot",
          "facebookexternalhit",
        ],
        allow: "/",
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
