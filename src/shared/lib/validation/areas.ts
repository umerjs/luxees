import { z } from "zod";
import karachiAreasData from "@/data/karachi-areas.json";

export const GeoCoordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const KarachiBoundsSchema = z.object({
  north: z.number(),
  south: z.number(),
  east: z.number(),
  west: z.number(),
});

export const DeliveryZoneSchema = z.object({
  name: z.string().min(1),
  deliveryTime: z.string(),
  fee: z.number().min(0),
  areas: z.array(z.string().min(1)),
});

export const KarachiAreasSchema = z.object({
  version: z.string(),
  lastUpdated: z.string(),
  deliveryZones: z.record(z.string(), DeliveryZoneSchema),
  aliases: z.record(z.string(), z.array(z.string())),
  coordinates: z.object({
    karachi_center: GeoCoordinatesSchema,
    karachi_bounds: KarachiBoundsSchema,
  }),
});

export type KarachiAreas = z.infer<typeof KarachiAreasSchema>;
export type DeliveryZone = z.infer<typeof DeliveryZoneSchema>;

const parsed = KarachiAreasSchema.safeParse(karachiAreasData);
if (!parsed.success) {
  console.error("karachi-areas.json validation failed:", parsed.error.issues);
}

export const validatedAreas: KarachiAreas = parsed.success
  ? parsed.data
  : (karachiAreasData as unknown as KarachiAreas);
