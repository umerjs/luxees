import { validatedAreas } from "@/shared/lib/validation/areas";
import type { KarachiAreas } from "@/shared/types/areas";

export interface AreaMatch {
  area: string | null;
  zone: string | null;
  confidence: "high" | "medium" | "low";
}

export function getAllAreaNames(): string[] {
  const allAreas: string[] = [];
  Object.values(validatedAreas.deliveryZones).forEach((zone) => {
    allAreas.push(...zone.areas);
  });
  return allAreas;
}

export function findZoneForArea(areaName: string): string | null {
  const normalized = areaName.toLowerCase().trim();
  for (const [zoneName, zoneData] of Object.entries(
    validatedAreas.deliveryZones,
  )) {
    if (
      zoneData.areas.some((a) => a.toLowerCase() === normalized)
    ) {
      return zoneName;
    }
  }
  return null;
}

export function fuzzyMatchArea(detected: string): AreaMatch {
  const normalized = detected.toLowerCase().trim();
  const allAreas = getAllAreaNames();

  for (const area of allAreas) {
    if (area.toLowerCase() === normalized) {
      const zone = findZoneForArea(area);
      return { area, zone, confidence: "high" };
    }
  }

  for (const [canonical, aliasList] of Object.entries(
    validatedAreas.aliases,
  )) {
    if (aliasList.some((alias) => alias.toLowerCase() === normalized)) {
      const zone = findZoneForArea(canonical);
      return { area: canonical, zone, confidence: "high" };
    }
  }

  for (const area of allAreas) {
    if (
      area.toLowerCase().includes(normalized) ||
      normalized.includes(area.toLowerCase())
    ) {
      const zone = findZoneForArea(area);
      return { area, zone, confidence: "medium" };
    }
  }

  const words = normalized.split(/\s+/);
  for (const area of allAreas) {
    const areaWords = area.toLowerCase().split(/\s+/);
    if (
      words.some((word) =>
        areaWords.some((aw) => aw.includes(word) && word.length > 2),
      )
    ) {
      const zone = findZoneForArea(area);
      return { area, zone, confidence: "low" };
    }
  }

  return { area: null, zone: null, confidence: "low" };
}

export function isWithinKarachiBounds(
  lat: number,
  lng: number,
): boolean {
  const { karachi_bounds } = validatedAreas.coordinates;
  return (
    lat >= karachi_bounds.south &&
    lat <= karachi_bounds.north &&
    lng >= karachi_bounds.west &&
    lng <= karachi_bounds.east
  );
}

export { validatedAreas };
