import { z } from "zod";
import { prisma } from "../prisma";
import { createClient } from "../supabase/server";
import {
  addressSchema,
  phoneSchema,
} from "../../src/shared/lib/validation/schemas";
import {
  CustomerDataError,
  type CustomerAddress,
  type CustomerAddressInsert,
  type CustomerAddressUpdate,
  type Profile,
  type ProfileUpdate,
} from "./types";

const profileUpdateSchema = z
  .object({
    full_name: z.string().trim().min(2).max(100).nullable().optional(),
    phone: phoneSchema.nullable(),
    address_line1: z.string().trim().max(200).nullable().optional(),
    address_line2: z.string().trim().max(200).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional(),
    state: z.string().trim().max(100).nullable().optional(),
    postal_code: z.string().trim().max(20).nullable().optional(),
    country: z.string().trim().max(100).nullable().optional(),
  })
  .strict();

const addressUpdateSchema = addressSchema.extend({
  addressType: z.string().trim().max(50).optional().nullable(),
  isDefault: z.boolean().optional(),
});

async function authenticatedUserId(): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error)
    throw new CustomerDataError("Unable to verify your session.", "database");
  if (!data.user)
    throw new CustomerDataError(
      "Authentication is required.",
      "unauthenticated",
    );
  return data.user.id;
}

function mapProfile(row: {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastEmailVerifiedAt: Date | null;
  lastKnownLat: number | null;
  lastKnownLng: number | null;
  skipOnboarding: boolean;
}): Profile {
  return {
    id: row.id,
    email: row.email,
    full_name: row.fullName,
    phone: row.phone,
    address_line1: row.addressLine1,
    address_line2: row.addressLine2,
    city: row.city,
    state: row.state,
    postal_code: row.postalCode,
    country: row.country,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    last_email_verified_at: row.lastEmailVerifiedAt
      ? row.lastEmailVerifiedAt.toISOString()
      : null,
    last_known_lat: row.lastKnownLat,
    last_known_lng: row.lastKnownLng,
    skip_onboarding: row.skipOnboarding,
  } as Profile;
}

function mapAddress(row: {
  id: string;
  userId: string;
  fullName: string;
  phone: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  addressType: string | null;
  isDefault: boolean | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}): CustomerAddress {
  return {
    id: row.id,
    user_id: row.userId,
    full_name: row.fullName,
    phone: row.phone,
    address_line1: row.addressLine1,
    address_line2: row.addressLine2,
    city: row.city,
    state: row.state,
    postal_code: row.postalCode,
    country: row.country,
    address_type: row.addressType,
    is_default: row.isDefault,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
    updated_at: row.updatedAt ? row.updatedAt.toISOString() : null,
  } as CustomerAddress;
}

export async function updateCurrentProfile(
  input: ProfileUpdate,
): Promise<Profile> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success)
    throw new CustomerDataError("Profile details are invalid.", "validation");
  const userId = await authenticatedUserId();

  try {
    const row = await prisma.profile.update({
      where: { id: userId },
      data: {
        ...(parsed.data.full_name === undefined
          ? {}
          : { fullName: parsed.data.full_name }),
        ...(parsed.data.phone === undefined
          ? {}
          : { phone: parsed.data.phone }),
        ...(parsed.data.address_line1 === undefined
          ? {}
          : { addressLine1: parsed.data.address_line1 }),
        ...(parsed.data.address_line2 === undefined
          ? {}
          : { addressLine2: parsed.data.address_line2 }),
        ...(parsed.data.city === undefined ? {} : { city: parsed.data.city }),
        ...(parsed.data.state === undefined
          ? {}
          : { state: parsed.data.state }),
        ...(parsed.data.postal_code === undefined
          ? {}
          : { postalCode: parsed.data.postal_code }),
        ...(parsed.data.country === undefined
          ? {}
          : { country: parsed.data.country }),
      },
    });
    return mapProfile(row);
  } catch {
    throw new CustomerDataError("Unable to update your profile.", "database");
  }
}

export async function createCustomerAddress(
  input: Omit<CustomerAddressInsert, "id" | "created_at" | "updated_at"> & {
    is_default?: boolean;
  },
): Promise<CustomerAddress> {
  const parsed = addressUpdateSchema.safeParse({
    fullName: input.full_name,
    addressLine1: input.address_line1,
    addressLine2: input.address_line2,
    city: input.city,
    state: input.state,
    postalCode: input.postal_code,
    country: input.country,
    phone: input.phone,
    addressType: input.address_type,
    isDefault: input.is_default,
  });
  if (!parsed.success)
    throw new CustomerDataError("Address details are invalid.", "validation");
  const userId = await authenticatedUserId();

  try {
    const row = await prisma.customerAddress.create({
      data: {
        userId,
        fullName: parsed.data.fullName,
        addressLine1: parsed.data.addressLine1,
        addressLine2: parsed.data.addressLine2 ?? null,
        city: parsed.data.city,
        state: parsed.data.state,
        postalCode: parsed.data.postalCode,
        country: parsed.data.country,
        phone: parsed.data.phone ?? null,
        addressType: parsed.data.addressType ?? "shipping",
        isDefault: parsed.data.isDefault ?? false,
      },
    });
    return mapAddress(row);
  } catch {
    throw new CustomerDataError("Unable to save your address.", "database");
  }
}

export async function updateCustomerAddress(
  id: string,
  input: CustomerAddressUpdate,
): Promise<CustomerAddress> {
  const userId = await authenticatedUserId();
  const parsed = addressUpdateSchema.safeParse({
    fullName: input.full_name,
    addressLine1: input.address_line1,
    addressLine2: input.address_line2,
    city: input.city,
    state: input.state,
    postalCode: input.postal_code,
    country: input.country,
    phone: input.phone,
    addressType: input.address_type,
    isDefault: input.is_default,
  });
  if (!parsed.success)
    throw new CustomerDataError("Address details are invalid.", "validation");

  try {
    const existing = await prisma.customerAddress.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing)
      throw new CustomerDataError("Address not found.", "not_found");

    const row = await prisma.customerAddress.update({
      where: { id },
      data: {
        fullName: parsed.data.fullName,
        addressLine1: parsed.data.addressLine1,
        addressLine2: parsed.data.addressLine2 ?? null,
        city: parsed.data.city,
        state: parsed.data.state,
        postalCode: parsed.data.postalCode,
        country: parsed.data.country,
        phone: parsed.data.phone ?? null,
        addressType:
          parsed.data.addressType ?? input.address_type ?? "shipping",
        isDefault: parsed.data.isDefault ?? input.is_default ?? false,
      },
    });
    return mapAddress(row);
  } catch (error) {
    if (error instanceof CustomerDataError) throw error;
    throw new CustomerDataError("Unable to update your address.", "database");
  }
}

export async function deleteCustomerAddress(id: string): Promise<void> {
  const userId = await authenticatedUserId();
  const result = await prisma.customerAddress.deleteMany({
    where: { id, userId },
  });
  if (!result.count)
    throw new CustomerDataError("Address not found.", "not_found");
}
