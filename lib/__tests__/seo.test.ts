import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  buildBreadcrumbJsonLd,
  buildNoIndexMetadata,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
  getSiteUrl,
} from "../seo/metadata";
import robots from "../../src/app/robots";
import sitemap from "../../src/app/sitemap";

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (originalSiteUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
  }
});

describe("SEO metadata and structured data", () => {
  test("buildPageMetadata generates canonical, OG, Twitter, and robots", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://luxees.example.com/";
    assert.equal(getSiteUrl(), "https://luxees.example.com");

    const meta = buildPageMetadata({
      title: "Cashmere Coat",
      description: "A ".repeat(100),
      path: "/products/cashmere-coat",
      keywords: ["coat", "cashmere"],
    });

    assert.equal(
      meta.alternates?.canonical,
      "https://luxees.example.com/products/cashmere-coat",
    );
    assert.ok((meta.description ?? "").length <= 160);
    assert.equal(
      (meta.openGraph as { title?: string })?.title,
      "Cashmere Coat",
    );
    assert.equal((meta.robots as { index?: boolean })?.index, true);

    const noindex = buildNoIndexMetadata("Checkout");
    assert.equal((noindex.robots as { index?: boolean })?.index, false);
  });

  test("JSON-LD builders compute effective sale price and breadcrumbs", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://luxees.example.com";

    const org = buildOrganizationJsonLd();
    assert.equal(org["@type"], "ClothingStore");
    assert.equal(org.url, "https://luxees.example.com");

    const product = buildProductJsonLd({
      id: "11111111-1111-4111-8111-111111111111",
      slug: "cashmere-coat",
      name: "Cashmere Coat",
      price: 50000,
      salePrice: 39900,
      saleEndsAt: "2099-01-01T00:00:00.000Z",
      stock: 4,
      category: "Women",
      ratingAverage: 4.85,
      ratingCount: 12,
    });
    assert.equal(product.offers.price, "39900.00");
    assert.equal(product.offers.availability, "https://schema.org/InStock");
    assert.equal(product.aggregateRating?.ratingValue, 4.9);

    const crumbs = buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Products", path: "/products" },
    ]);
    assert.equal(crumbs.itemListElement.length, 2);
    assert.equal(crumbs.itemListElement[1]?.position, 2);
  });

  test("robots.ts and sitemap.ts produce valid Next.js MetadataRoute structures", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://luxees.example.com";

    const robotsConfig = robots();
    assert.equal(
      robotsConfig.sitemap,
      "https://luxees.example.com/sitemap.xml",
    );
    assert.ok(Array.isArray(robotsConfig.rules));

    const entries = await sitemap();
    assert.ok(entries.some((e) => e.url === "https://luxees.example.com/"));
    assert.ok(
      entries.some((e) => e.url === "https://luxees.example.com/products"),
    );
  });
});
