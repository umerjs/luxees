import { createClient } from "../supabase/server";
import {
  CustomerDataError,
  type CustomerAddress,
  type CustomerProfile,
  type Profile,
} from "./types";

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new CustomerDataError("Unable to verify your session.", "database");
  if (!data.user) throw new CustomerDataError("Authentication is required.", "unauthenticated");
  return { supabase, user: data.user };
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const { supabase, user } = await getAuthenticatedUser();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, address_line1, address_line2, city, state, postal_code, country, created_at, updated_at, last_email_verified_at, last_known_lat, last_known_lng, skip_onboarding")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new CustomerDataError("Unable to load your profile.", "database");
  return data;
}

export async function getCustomerAddresses(): Promise<CustomerAddress[]> {
  const { supabase, user } = await getAuthenticatedUser();
  const { data, error } = await supabase
    .from("customer_addresses")
    .select("id, user_id, full_name, phone, address_line1, address_line2, city, state, postal_code, country, address_type, is_default, created_at, updated_at")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new CustomerDataError("Unable to load your saved addresses.", "database");
  return data ?? [];
}

export async function getCurrentCustomerProfile(): Promise<CustomerProfile> {
  const [profile, addresses] = await Promise.all([
    getCurrentProfile(),
    getCustomerAddresses(),
  ]);
  if (!profile) throw new CustomerDataError("Your profile could not be found.", "not_found");
  return { profile, addresses };
}
