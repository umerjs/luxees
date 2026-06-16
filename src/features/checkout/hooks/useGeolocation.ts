import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { localStorage, STORAGE_KEYS } from "@/shared/lib/storage";
import { toast } from "sonner";
import karachiAreasData from "@/data/karachi-areas.json";
import type { KarachiAreas, GeolocationResult } from "@/shared/types/areas";

const areas = karachiAreasData as KarachiAreas;

interface NominatimResponse {
  address?: {
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    city?: string;
    town?: string;
    county?: string;
    residential?: string;
    hamlet?: string;
  };
  lat?: string;
  lon?: string;
}

/**
 * Check if coordinates are within Karachi bounds
 */
const isWithinKarachi = (lat: number, lng: number): boolean => {
  const { karachi_bounds } = areas.coordinates;
  return (
    lat >= karachi_bounds.south &&
    lat <= karachi_bounds.north &&
    lng >= karachi_bounds.west &&
    lng <= karachi_bounds.east
  );
};

/**
 * Get all area names from delivery zones
 */
const getAllAreas = (): string[] => {
  const allAreas: string[] = [];
  Object.values(areas.deliveryZones).forEach((zone) => {
    allAreas.push(...zone.areas);
  });
  return allAreas;
};

/**
 * Fuzzy match detected area with known Karachi areas
 */
const fuzzyMatchArea = (
  detected: string,
): {
  area: string | null;
  zone: string | null;
  confidence: "high" | "medium" | "low";
} => {
  const normalized = detected.toLowerCase().trim();
  const allAreas = getAllAreas();

  // Check exact match (high confidence)
  for (const area of allAreas) {
    if (area.toLowerCase() === normalized) {
      const zone = findZoneForArea(area);
      return { area, zone, confidence: "high" };
    }
  }

  // Check aliases (high confidence)
  for (const [canonical, aliasList] of Object.entries(areas.aliases)) {
    if (aliasList.some((alias) => alias.toLowerCase() === normalized)) {
      const zone = findZoneForArea(canonical);
      return { area: canonical, zone, confidence: "high" };
    }
  }

  // Check substring match (medium confidence)
  for (const area of allAreas) {
    if (
      area.toLowerCase().includes(normalized) ||
      normalized.includes(area.toLowerCase())
    ) {
      const zone = findZoneForArea(area);
      return { area, zone, confidence: "medium" };
    }
  }

  // Check partial words (low confidence)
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
};

/**
 * Find which zone an area belongs to
 */
const findZoneForArea = (areaName: string): string | null => {
  for (const [zoneName, zoneData] of Object.entries(areas.deliveryZones)) {
    if (
      zoneData.areas.some((a) => a.toLowerCase() === areaName.toLowerCase())
    ) {
      return zoneName;
    }
  }
  return null;
};

/**
 * Reverse geocode coordinates to address
 */
const reverseGeocode = async (
  lat: number,
  lng: number,
): Promise<Omit<GeolocationResult, "lat" | "lng">> => {
  // First check if within Karachi bounds
  if (!isWithinKarachi(lat, lng)) {
    return {
      area: null,
      zone: null,
      isOutsideKarachi: true,
      confidence: "high",
    };
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: {
          "User-Agent": "LuxeeStore/2.0 (Checkout Geolocation)",
        },
      },
    );

    if (!response.ok) {
      throw new Error("Reverse geocoding failed");
    }

    const data: NominatimResponse = await response.json();
    const address = data.address;

    if (!address) {
      return {
        area: null,
        zone: null,
        isOutsideKarachi: false,
        confidence: "low",
      };
    }

    // Double-check city name
    const city = address.city || address.town || address.county || "";
    const isKarachi = city.toLowerCase().includes("karachi");

    if (!isKarachi && city) {
      return {
        area: null,
        zone: null,
        isOutsideKarachi: true,
        confidence: "high",
      };
    }

    // Try to extract area from multiple address fields
    const detectedArea =
      address.suburb ||
      address.neighbourhood ||
      address.quarter ||
      address.residential ||
      address.hamlet ||
      "";

    if (detectedArea) {
      const matched = fuzzyMatchArea(detectedArea);
      return {
        area: matched.area,
        zone: matched.zone,
        isOutsideKarachi: false,
        confidence: matched.confidence,
      };
    }

    return {
      area: null,
      zone: null,
      isOutsideKarachi: false,
      confidence: "low",
    };
  } catch (error) {
    console.error("Geocoding error:", error);
    return {
      area: null,
      zone: null,
      isOutsideKarachi: false,
      confidence: "low",
    };
  }
};

export interface GeolocationState {
  lat: number | null;
  lng: number | null;
  area: string | null;
  zone: string | null;
  isOutsideKarachi: boolean;
  loading: boolean;
  error: string | null;
  permissionDenied: boolean;
  confidence: "high" | "medium" | "low" | null;
}

export const useGeolocation = (userId: string | undefined) => {
  const [state, setState] = useState<GeolocationState>({
    lat: null,
    lng: null,
    area: null,
    zone: null,
    isOutsideKarachi: false,
    loading: false,
    error: null,
    permissionDenied: false,
    confidence: null,
  });

  const detectLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        error: "Geolocation not supported",
        permissionDenied: true,
      }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        const geocodingResult = await reverseGeocode(latitude, longitude);

        const newState: GeolocationState = {
          lat: latitude,
          lng: longitude,
          ...geocodingResult,
          loading: false,
          error: null,
          permissionDenied: false,
        };

        setState(newState);

        // Persist location
        if (userId) {
          await supabase
            .from("profiles")
            .update({
              last_known_lat: latitude,
              last_known_lng: longitude,
            })
            .eq("id", userId);
        } else {
          localStorage.setItem(
            STORAGE_KEYS.GUEST_LOCATION,
            JSON.stringify({
              lat: latitude,
              lng: longitude,
              timestamp: Date.now(),
            }),
          );
        }

        // Show appropriate toast based on detection result
        if (geocodingResult.isOutsideKarachi) {
          toast.error("Location outside Karachi", {
            description:
              "We currently only deliver within Karachi city limits.",
          });
        } else if (
          geocodingResult.area &&
          geocodingResult.confidence === "high"
        ) {
          toast.success(`Location detected: ${geocodingResult.area}`, {
            description: "You can edit this if it's not correct.",
          });
        } else if (
          geocodingResult.area &&
          geocodingResult.confidence === "medium"
        ) {
          toast.info(`Area suggested: ${geocodingResult.area}`, {
            description: "Please verify this is correct.",
          });
        }
      },
      (error) => {
        const denied = error.code === error.PERMISSION_DENIED;

        setState((prev) => ({
          ...prev,
          loading: false,
          error: error.message,
          permissionDenied: denied,
        }));

        if (denied) {
          toast.error("Location access denied", {
            description:
              "Please enable location permissions to auto-detect your delivery area.",
            duration: 5000,
          });
        } else if (error.code === error.TIMEOUT) {
          toast.error("Location timeout", {
            description:
              "Took too long to get your location. Please enter manually.",
          });
        } else {
          toast.error("Location error", {
            description: "Unable to detect location. Please enter manually.",
          });
        }
      },
      {
        timeout: 10000,
        enableHighAccuracy: false,
        maximumAge: 300000, // 5 minutes cache
      },
    );
  }, [userId]);

  useEffect(() => {
    // Auto-detect on mount
    detectLocation();
  }, [detectLocation]);

  return { ...state, detectLocation };
};
