import { z } from "zod";

export const checkoutSchema = z.object({
    email: z.string().email("Invalid email address"),
    phone: z.string().optional(),
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    address: z.string().min(5, "Address must be at least 5 characters"),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    zip: z.string().min(5, "Invalid ZIP code"),
    country: z.string().min(1, "Country is required"),
    promoCode: z.string().optional(),
    deliveryNotes: z.string().max(1000, "Notes are too long").optional(),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;
