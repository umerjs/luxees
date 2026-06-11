import { z } from "zod";

const pakistanPhoneRegex = /^(?:\+92|92|0)(3[0-9]{9})$/;

export const checkoutSchema = z.object({
  email: z.email("Invalid email address"),
  phone: z
    .string()
    .min(1, { error: "Phone is required for delivery updates" })
    .regex(pakistanPhoneRegex, {
      error: "Enter a valid Pakistan phone (e.g. 03001234567)",
    }),
  firstName: z.string().min(1, { error: "First name is required" }),
  lastName: z.string().min(1, { error: "Last name is required" }),
  address: z
    .string()
    .min(5, { error: "Address must be at least 5 characters" }),
  city: z.string().min(1, { error: "City is required" }),
  state: z.string().min(1, { error: "State is required" }),
  zip: z.string().min(5, { error: "Invalid postal code" }),
  country: z.string().min(1, { error: "Country is required" }),
  promoCode: z.string().optional(),
  deliveryNotes: z
    .string()
    .max(1000, { error: "Notes are too long" })
    .optional(),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
