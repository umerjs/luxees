import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PASSWORD_MIN_LENGTH = 8;
// Any symbol counts as the special character (matches the strength
// checklist shown on the sign-up and reset forms).
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

// Primitive validators
export const uuidSchema = z
  .string()
  .regex(UUID_REGEX, { error: "Invalid UUID format" });
export const positiveIntSchema = z
  .number()
  .int()
  .positive({ error: "Must be a positive integer" });
export const emailSchema = z.string().email("Invalid email address").max(255);
export const phoneSchema = z.string().min(10).max(20).optional();

// Pakistani mobile number — normalizes to +92XXXXXXXXX
export const pkPhoneSchema = z
  .string()
  .min(1, "Phone number is required")
  // People type "0312 3456789", "0312-3456789" or "+92 (312) 3456789".
  .transform((val) => val.replace(/[\s\-()]/g, ""))
  .pipe(
    z
      .string()
      .regex(
        /^(\+92|0092|0)?[3][0-9]{9}$/,
        "Enter a valid Pakistani mobile number (e.g. 0312 3456789)",
      ),
  )
  .transform((val) => {
    const digits = val.replace(/\D/g, "");
    if (digits.startsWith("92")) return `+${digits}`;
    if (digits.startsWith("0")) return `+92${digits.slice(1)}`;
    return `+92${digits}`;
  });

// Password validation with strength requirements
export const passwordSchema = z
  .string()
  .trim()
  .min(PASSWORD_MIN_LENGTH, {
    error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
  })
  .max(128, { error: "Password too long" })
  .regex(PASSWORD_REGEX, {
    error:
      "Password must include uppercase, lowercase, number, and a special character",
  });

// Simple password for login (no strength check)
export const loginPasswordSchema = z
  .string()
  .min(1, { error: "Password is required" })
  .max(128, { error: "Password too long" });

// OTP verification code schema — 6 numeric digits, no whitespace
export const otpSchema = z.object({
  code: z
    .string()
    .trim()
    .length(6, { message: "Verification code must contain exactly 6 digits." })
    .regex(/^\d{6}$/, {
      message: "Verification code must contain exactly 6 digits.",
    }),
});

export type OTPInput = z.infer<typeof otpSchema>;

// Auth schemas
export const signUpSchema = z
  .object({
    email: emailSchema.trim().toLowerCase(),
    password: passwordSchema,
    confirmPassword: z.string().trim(),
    fullName: z
      .string()
      .min(2, { error: "Name must be at least 2 characters" })
      .max(100, { error: "Name too long" })
      .trim(),
    phone: pkPhoneSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  email: emailSchema.trim().toLowerCase(),
  password: loginPasswordSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema.trim().toLowerCase(),
});

export const adminSignInSchema = z.object({
  email: emailSchema.trim().toLowerCase(),
  password: loginPasswordSchema,
});

// First account on a fresh store (becomes the admin/owner)
export const ownerSignUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, { error: "Name must be at least 2 characters" })
      .max(100, { error: "Name too long" }),
    email: emailSchema.trim().toLowerCase(),
    password: passwordSchema,
    confirmPassword: z.string().trim(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  });

// Entity-specific schemas
export const cartItemSchema = z.object({
  productId: uuidSchema,
  variantId: uuidSchema.nullable().optional(),
  quantity: positiveIntSchema.max(99, { error: "Maximum quantity is 99" }),
});

export const addressSchema = z.object({
  fullName: z
    .string()
    .min(2, { error: "Name too short" })
    .max(100, { error: "Name too long" }),
  addressLine1: z
    .string()
    .min(5, { error: "Address too short" })
    .max(200, { error: "Address too long" }),
  addressLine2: z.string().max(200).optional().nullable(),
  city: z
    .string()
    .min(2, { error: "City too short" })
    .max(100, { error: "City too long" }),
  state: z
    .string()
    .min(2, { error: "State too short" })
    .max(100, { error: "State too long" }),
  postalCode: z
    .string()
    .min(3, { error: "Postal code too short" })
    .max(20, { error: "Postal code too long" }),
  country: z
    .string()
    .min(2, { error: "Country too short" })
    .max(100, { error: "Country too long" }),
  phone: phoneSchema,
});

export const contactFormSchema = z.object({
  name: z
    .string()
    .min(2, { error: "Name too short" })
    .max(100, { error: "Name too long" })
    .trim(),
  email: emailSchema.trim(),
  subject: z
    .string()
    .min(5, { error: "Subject too short" })
    .max(200, { error: "Subject too long" })
    .trim(),
  message: z
    .string()
    .min(10, { error: "Message too short" })
    .max(2000, { error: "Message too long" })
    .trim(),
});

export const profileSchema = z.object({
  fullName: z.string().min(2).max(100).optional().nullable(),
  email: emailSchema,
  phone: phoneSchema.nullable(),
  addressLine1: z.string().max(200).optional().nullable(),
  addressLine2: z.string().max(200).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  postalCode: z.string().max(20).optional().nullable(),
  country: z.string().max(100).optional().nullable(),
});

export const reviewSchema = z.object({
  productId: uuidSchema,
  rating: z
    .number()
    .int()
    .min(1, { error: "Minimum rating is 1" })
    .max(5, { error: "Maximum rating is 5" }),
  reviewText: z
    .string()
    .max(2000, { error: "Review too long" })
    .optional()
    .nullable(),
});

export const newsletterSchema = z.object({
  email: emailSchema,
});

export const discountCodeSchema = z.object({
  code: z
    .string()
    .min(3, { error: "Code too short" })
    .max(50, { error: "Code too long" })
    .regex(/^[A-Za-z0-9_-]+$/, {
      error: "Code can only contain letters, numbers, hyphens, and underscores",
    })
    .transform((val) => val.toUpperCase()),
});

// Type exports
export type CartItemInput = z.infer<typeof cartItemSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type ContactFormInput = z.infer<typeof contactFormSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type NewsletterInput = z.infer<typeof newsletterSchema>;
export type DiscountCodeInput = z.infer<typeof discountCodeSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type AdminSignInInput = z.infer<typeof adminSignInSchema>;

// Validation helper
export function validateInput<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
): {
  success: boolean;
  data?: T;
  errors?: string[];
} {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors = result.error.issues.map((issue) => issue.message);
  return { success: false, errors };
}
