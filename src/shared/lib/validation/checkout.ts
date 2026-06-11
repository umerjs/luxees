import { z } from "zod";

const pakistanPhoneRegex = /^(?:\+92|92|0)(3[0-9]{9})$/;

export const checkoutSchema = z.object({
  email: z.string().email("Invalid email address"),
  phone: z
    .string()
    .min(1, { message: "Phone is required for delivery updates" })
    .regex(pakistanPhoneRegex, {
      message: "Enter a valid Pakistan phone (e.g. 03001234567)",
    }),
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
