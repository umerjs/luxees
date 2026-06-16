import { z } from "zod";
import { pkPhoneSchema } from "./schemas";
import karachiAreasData from "@/data/karachi-areas.json";
import type { KarachiAreas } from "@/shared/types/areas";

const areas = karachiAreasData as KarachiAreas;

// Extract all valid area names from the delivery zones
const getAllAreaNames = (): string[] => {
  const allAreas: string[] = [];
  Object.values(areas.deliveryZones).forEach((zone) => {
    allAreas.push(...zone.areas);
  });
  return allAreas.map((area) => area.toLowerCase());
};

const validAreaNames = getAllAreaNames();

// Custom area validator with fuzzy matching
const areaValidator = z.string().min(2, "Area name is required").refine(
  (value) => {
    const normalized = value.toLowerCase().trim();
    // Check exact match
    if (validAreaNames.includes(normalized)) return true;
    
    // Check partial match (fuzzy)
    return validAreaNames.some((area) => 
      area.includes(normalized) || normalized.includes(area)
    );
  },
  {
    message: "Please select a valid Karachi area from the suggestions",
  }
);

export const checkoutSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address")
    .transform((val) => val.toLowerCase().trim()),
  phone: pkPhoneSchema,
  firstName: z
    .string()
    .min(1, "First name is required")
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name is too long")
    .regex(/^[a-zA-Z\s]+$/, "First name should only contain letters")
    .transform((val) => val.trim()),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .min(2, "Last name must be at least 2 characters")
    .max(50, "Last name is too long")
    .regex(/^[a-zA-Z\s]+$/, "Last name should only contain letters")
    .transform((val) => val.trim()),
  area: areaValidator,
  address: z
    .string()
    .min(10, "Please provide a more detailed street address")
    .max(200, "Address is too long")
    .refine(
      (val) => /\d/.test(val),
      "Address should include house/building number"
    ),
  apartment: z.string().max(50, "Apartment/floor is too long").optional(),
  zip: z
    .string()
    .min(5, "Postal code must be 5 digits")
    .max(5, "Postal code must be 5 digits")
    .regex(/^\d{5}$/, "Postal code must be exactly 5 digits"),
  deliveryNotes: z
    .string()
    .max(500, "Delivery notes are too long (max 500 characters)")
    .optional()
    .or(z.literal("")),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
