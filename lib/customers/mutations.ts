import { z } from "zod";
import { createClient } from "../supabase/server";
import { addressSchema, phoneSchema } from "../../src/shared/lib/validation/schemas";
import {
  CustomerDataError,
  type CustomerAddress,
  type CustomerAddressInsert,
  type CustomerAddressUpdate,
  type Profile,
  type ProfileUpdate,
} from "./types";

const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(100).nullable().optional(),
  phone: phoneSchema.nullable(),
  address_line1: z.string().trim().max(200).nullable().optional(),
  address_line2: z.string().trim().max(200).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  state: z.string().trim().max(100).nullable().optional(),
  postal_code: z.string().trim().max(20).nullable().optional(),
  country: z.string().trim().max(100).nullable().optional(),
}).strict();

const addressUpdateSchema = addressSchema.extend({
  addressType: z.string().trim().max(50).optional().nullable(),
  isDefault: z.boolean().optional(),
});

async function authenticatedClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new CustomerDataError("Unable to verify your session.", "database");
  if (!data.user) throw new CustomerDataError("Authentication is required.", "unauthenticated");
  return { supabase, userId: data.user.id };
}

export async function updateCurrentProfile(input: ProfileUpdate): Promise<Profile> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) throw new CustomerDataError("Profile details are invalid.", "validation");
  const { supabase, userId } = await authenticatedClient();
  const { data, error } = await supabase
    .from("profiles")
    .update(parsed.data)
    .eq("id", userId)
    .select("id, email, full_name, phone, address_line1, address_line2, city, state, postal_code, country, created_at, updated_at, last_email_verified_at, last_known_lat, last_known_lng, skip_onboarding")
    .single();
  if (error) throw new CustomerDataError("Unable to update your profile.", "database");
  return data;
}

export async function createCustomerAddress(input: Omit<CustomerAddressInsert, "id" | "created_at" | "updated_at"> & { is_default?: boolean }): Promise<CustomerAddress> {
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
  if (!parsed.success) throw new CustomerDataError("Address details are invalid.", "validation");
  const { supabase, userId } = await authenticatedClient();
  const insert: CustomerAddressInsert = {
    user_id: userId,
    full_name: parsed.data.fullName,
    address_line1: parsed.data.addressLine1,
    address_line2: parsed.data.addressLine2 ?? null,
    city: parsed.data.city,
    state: parsed.data.state,
    postal_code: parsed.data.postalCode,
    country: parsed.data.country,
    phone: parsed.data.phone ?? null,
    address_type: parsed.data.addressType ?? "shipping",
    is_default: parsed.data.isDefault ?? false,
  };
  const { data, error } = await supabase.from("customer_addresses").insert(insert).select().single();
  if (error) throw new CustomerDataError("Unable to save your address.", "database");
  return data;
}

export async function updateCustomerAddress(id: string, input: CustomerAddressUpdate): Promise<CustomerAddress> {
  const { supabase, userId } = await authenticatedClient();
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
  if (!parsed.success) throw new CustomerDataError("Address details are invalid.", "validation");
  const update: CustomerAddressUpdate = {
    full_name: parsed.data.fullName,
    address_line1: parsed.data.addressLine1,
    address_line2: parsed.data.addressLine2 ?? null,
    city: parsed.data.city,
    state: parsed.data.state,
    postal_code: parsed.data.postalCode,
    country: parsed.data.country,
    phone: parsed.data.phone ?? null,
    address_type: parsed.data.addressType ?? input.address_type,
    is_default: parsed.data.isDefault ?? input.is_default,
  };
  const { data, error } = await supabase.from("customer_addresses").update(update).eq("id", id).eq("user_id", userId).select().single();
  if (error) throw new CustomerDataError("Unable to update your address.", "database");
  return data;
}

export async function deleteCustomerAddress(id: string): Promise<void> {
  const { supabase, userId } = await authenticatedClient();
  const { error } = await supabase.from("customer_addresses").delete().eq("id", id).eq("user_id", userId);
  if (error) throw new CustomerDataError("Unable to delete your address.", "database");
}
