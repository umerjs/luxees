import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { localStorage, STORAGE_KEYS } from "@/shared/lib/storage";
import { toast } from "sonner";
import {
  isWithinKarachiBounds,
  fuzzyMatchArea,
} from "@/shared/lib/areas";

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
 * Reverse geocode coordinates to address
 */
const reverseGeocode = async (
  lat: number,
  lng: number,
): Promise<{
  area: string | null;
  zone: string | null;
  isOutsideKarachi: boolean;
  confidence: "high" | "medium" | "low";
}> => {
  if (!isWithinKarachiBounds(lat, lng)) {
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
