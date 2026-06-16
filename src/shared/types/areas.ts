// Type definitions for Karachi areas configuration
export interface DeliveryZone {
  name: string;
  deliveryTime: string;
  fee: number;
  areas: string[];
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface KarachiAreas {
  version: string;
  lastUpdated: string;
  deliveryZones: Record<string, DeliveryZone>;
  aliases: Record<string, string[]>;
  coordinates: {
    karachi_center: Coordinates;
    karachi_bounds: {
      north: number;
      south: number;
      east: number;
      west: number;
    };
  };
}

export interface GeolocationResult {
  lat: number;
  lng: number;
  area: string | null;
  zone: string | null;
  isOutsideKarachi: boolean;
  confidence: "high" | "medium" | "low";
}
