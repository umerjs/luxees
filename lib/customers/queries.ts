import { prisma } from "../prisma";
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
  if (error)
    throw new CustomerDataError("Unable to verify your session.", "database");
  if (!data.user)
    throw new CustomerDataError(
      "Authentication is required.",
      "unauthenticated",
    );
  return { supabase, user: data.user };
}

export async function getProfileByIdPrisma(
  userId: string,
): Promise<Profile | null> {
  try {
    const profile = await prisma.profile.findUnique({
      where: { id: userId },
    });
    if (!profile) return null;
    return {
      id: profile.id,
      email: profile.email,
      full_name: profile.fullName,
      phone: profile.phone,
      address_line1: profile.addressLine1,
      address_line2: profile.addressLine2,
      city: profile.city,
      state: profile.state,
      postal_code: profile.postalCode,
      country: profile.country,
      created_at: profile.createdAt.toISOString(),
      updated_at: profile.updatedAt.toISOString(),
      last_email_verified_at: profile.lastEmailVerifiedAt
        ? profile.lastEmailVerifiedAt.toISOString()
        : null,
      last_known_lat: profile.lastKnownLat,
      last_known_lng: profile.lastKnownLng,
      skip_onboarding: profile.skipOnboarding,
    };
  } catch {
    throw new CustomerDataError("Unable to load your profile.", "database");
  }
}

export async function getAddressesByUserIdPrisma(
  userId: string,
): Promise<CustomerAddress[]> {
  try {
    const addresses = await prisma.customerAddress.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return addresses.map((address) => ({
      id: address.id,
      user_id: address.userId,
      full_name: address.fullName,
      phone: address.phone,
      address_line1: address.addressLine1,
      address_line2: address.addressLine2,
      city: address.city,
      state: address.state,
      postal_code: address.postalCode,
      country: address.country,
      address_type: address.addressType,
      is_default: address.isDefault,
      created_at: address.createdAt ? address.createdAt.toISOString() : null,
      updated_at: address.updatedAt ? address.updatedAt.toISOString() : null,
    }));
  } catch {
    throw new CustomerDataError(
      "Unable to load your saved addresses.",
      "database",
    );
  }
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const { user } = await getAuthenticatedUser();
  return getProfileByIdPrisma(user.id);
}

export async function getCustomerAddresses(): Promise<CustomerAddress[]> {
  const { user } = await getAuthenticatedUser();
  return getAddressesByUserIdPrisma(user.id);
}

export async function getCurrentCustomerProfile(): Promise<CustomerProfile> {
  const [profile, addresses] = await Promise.all([
    getCurrentProfile(),
    getCustomerAddresses(),
  ]);
  if (!profile)
    throw new CustomerDataError(
      "Your profile could not be found.",
      "not_found",
    );
  return { profile, addresses };
}
