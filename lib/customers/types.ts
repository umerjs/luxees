import type { Database } from "../../src/shared/lib/supabase/types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileUpdate = Pick<
  Database["public"]["Tables"]["profiles"]["Update"],
  | "full_name"
  | "phone"
  | "address_line1"
  | "address_line2"
  | "city"
  | "state"
  | "postal_code"
  | "country"
>;

export type CustomerAddress =
  Database["public"]["Tables"]["customer_addresses"]["Row"];
export type CustomerAddressInsert =
  Database["public"]["Tables"]["customer_addresses"]["Insert"];
export type CustomerAddressUpdate = Omit<
  Database["public"]["Tables"]["customer_addresses"]["Update"],
  "user_id"
>;

export type CustomerProfile = {
  profile: Profile;
  addresses: CustomerAddress[];
};

export class CustomerDataError extends Error {
  constructor(
    message: string,
    public readonly code:
      "unauthenticated" | "not_found" | "validation" | "database",
  ) {
    super(message);
    this.name = "CustomerDataError";
  }
}

export function toCustomerDataError(error: unknown): CustomerDataError {
  if (error instanceof CustomerDataError) return error;
  return new CustomerDataError(
    "Unable to complete the customer data request.",
    "database",
  );
}
