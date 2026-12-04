import type { Prisma } from "../../generated/prisma/client";
import { getReadPrisma, getShardPrisma } from "../prisma";

export interface StorefrontConfigDTO {
  settings: Record<string, string | null>;
  categories: Array<{ name: string; slug: string; description: string | null }>;
  collections: Array<{
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
  }>;
  sale: {
    active: boolean;
    navbarVisible: boolean;
    title: string | null;
    subtitle: string | null;
    banners: Array<{
      id: string;
      title: string;
      subtitle: string | null;
      cta_text: string | null;
      cta_link: string | null;
      bg_gradient: string | null;
      badge: string | null;
    }>;
  };
  advertisements: Array<{
    id: string;
    title: string;
    image_url: string;
    link_url: string | null;
    display_frequency: string | null;
  }>;
}

export async function getStorefrontConfigPrisma(): Promise<StorefrontConfigDTO> {
  const db = getReadPrisma();
  const now = new Date();

  const [
    settingsRows,
    categoryRows,
    collectionRows,
    saleSettingRow,
    saleBannerRows,
    adRows,
  ] = await Promise.all([
    db.storeSetting.findMany({ select: { key: true, value: true } }),
    db.category.findMany({
      where: { active: true },
      select: { name: true, slug: true, description: true },
      orderBy: { name: "asc" },
      take: 200,
    }),
    db.collection.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
      },
      orderBy: { name: "asc" },
      take: 100,
    }),
    db.saleSetting.findFirst({ orderBy: { updatedAt: "desc" } }),
    db.saleBanner.findMany({
      where: { active: true },
      orderBy: [{ position: "asc" }, { createdAt: "desc" }],
      take: 20,
    }),
    db.advertisement.findMany({
      where: {
        active: true,
        AND: [
          { OR: [{ startDate: null }, { startDate: { lte: now } }] },
          { OR: [{ endDate: null }, { endDate: { gte: now } }] },
        ],
      },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      take: 10,
    }),
  ]);

  const settings: Record<string, string | null> = {};
  for (const row of settingsRows) {
    settings[row.key] = row.value;
  }

  return {
    settings,
    categories: categoryRows,
    collections: collectionRows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      image_url: c.imageUrl,
    })),
    sale: {
      active: Boolean(saleSettingRow?.saleActive),
      navbarVisible: Boolean(saleSettingRow?.saleNavbarVisible),
      title: saleSettingRow?.saleTitle ?? null,
      subtitle: saleSettingRow?.saleSubtitle ?? null,
      banners: saleBannerRows.map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        cta_text: b.ctaText,
        cta_link: b.ctaLink,
        bg_gradient: b.bgGradient,
        badge: b.badge,
      })),
    },
    advertisements: adRows.map((ad) => ({
      id: ad.id,
      title: ad.title,
      image_url: ad.imageUrl,
      link_url: ad.linkUrl,
      display_frequency: ad.displayFrequency,
    })),
  };
}

export async function getStorefrontConfigServer(): Promise<StorefrontConfigDTO> {
  return getStorefrontConfigPrisma();
}

export async function getFaqsPrisma() {
  return getReadPrisma().faqCategory.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      items: {
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
    },
  });
}

export async function recordShardedAnalyticsEventPrisma(
  shardKey: string,
  eventType: string,
  payload: Prisma.InputJsonValue = {},
) {
  const { client, shardIndex } = getShardPrisma(shardKey);
  const record = await client.shardedAnalyticsEvent.create({
    data: {
      shardKey,
      eventType,
      payload,
    },
  });
  return { record, shardIndex };
}
