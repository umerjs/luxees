import { z } from "zod";
import { pkPhoneSchema } from "./schemas";

export const checkoutSchema = z.object({
  email: z.string().email("Invalid email address"),
  phone: pkPhoneSchema,
  firstName: z.string().min(1, { message: "First name is required" }),
  lastName: z.string().min(1, { message: "Last name is required" }),
  area: z.string().min(1, { message: "Area is required" }),
  address: z
    .string()
    .min(5, { message: "Street address must be at least 5 characters" }),
  apartment: z.string().min(1, { message: "Apartment/Floor is required" }),
  zip: z.string().min(5, { message: "Postal code is required" }),
  deliveryNotes: z
    .string()
    .max(1000, { message: "Notes are too long" })
    .optional(),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
