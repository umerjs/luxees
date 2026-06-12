import { useState, useEffect } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { localStorage, STORAGE_KEYS } from "@/shared/lib/storage";
import { toast } from "sonner";
import karachiAreas from "@/data/karachi-areas.json";

interface GeolocationState {
  lat: number | null;
  lng: number | null;
  area: string | null;
  isOutsideKarachi: boolean;
  loading: boolean;
  error: string | null;
  permissionDenied: boolean;
}

interface NominatimResponse {
  address?: {
    suburb?: string;
    neighbourhood?: string;
    quarter?: string;
    city?: string;
    town?: string;
    county?: string;
  };
}

const getAllAreas = (): string[] => {
  return [
    ...karachiAreas.central,
    ...karachiAreas.east,
    ...karachiAreas.south,
    ...karachiAreas.dha,
    ...karachiAreas.korangi,
    ...karachiAreas.malir,
    ...karachiAreas.west,
    ...karachiAreas.keamari,
    ...karachiAreas.industrial,
    ...karachiAreas.housingSocieties,
  ];
};

const fuzzyMatch = (detected: string, areas: string[]): string | null => {
  const normalized = detected.toLowerCase().trim();

  for (const area of areas) {
    if (
      area.toLowerCase().includes(normalized) ||
      normalized.includes(area.toLowerCase())
    ) {
      return area;
    }
  }

  return null;
};

const reverseGeocode = async (
  lat: number,
  lng: number,
): Promise<{ area: string | null; isOutsideKarachi: boolean }> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      {
        headers: {
          "User-Agent": "LuxeeStore/1.0",
        },
      },
    );

    if (!response.ok) {
      throw new Error("Reverse geocoding failed");
    }

    const data: NominatimResponse = await response.json();
    const address = data.address;

    if (!address) {
      return { area: null, isOutsideKarachi: false };
    }

    const city = address.city || address.town || address.county || "";
    const isKarachi = city.toLowerCase().includes("karachi");

    if (!isKarachi) {
      return { area: null, isOutsideKarachi: true };
    }

    const detectedArea =
      address.suburb || address.neighbourhood || address.quarter || "";
    if (detectedArea) {
      const matched = fuzzyMatch(detectedArea, getAllAreas());
      return { area: matched, isOutsideKarachi: false };
    }

    return { area: null, isOutsideKarachi: false };
  } catch (error) {
    return { area: null, isOutsideKarachi: false };
  }
};

export const useGeolocation = (userId: string | undefined) => {
  const [state, setState] = useState<GeolocationState>({
    lat: null,
    lng: null,
    area: null,
    isOutsideKarachi: false,
    loading: false,
    error: null,
    permissionDenied: false,
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      return;
    }

    setState((prev) => ({ ...prev, loading: true }));

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        const { area, isOutsideKarachi } = await reverseGeocode(
          latitude,
          longitude,
        );

        setState({
          lat: latitude,
          lng: longitude,
          area,
          isOutsideKarachi,
          loading: false,
          error: null,
          permissionDenied: false,
        });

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
      },
      (error) => {
        const denied = error.code === error.PERMISSION_DENIED;
        if (denied) {
          toast.error("Location access denied", {
            description:
              "Please enable location permissions in your browser settings to auto-detect your delivery area.",
          });
        }
        setState((prev) => ({
          ...prev,
          loading: false,
          error: error.message,
          permissionDenied: denied,
        }));
      },
    );
  }, [userId]);

  return state;
};
