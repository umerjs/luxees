"use client";

import { useMemo, ReactNode } from "react";
import { AbilityProvider as CaslAbilityProvider, Can } from "@casl/react";
import {
  AppAbility,
  defineAbilitiesFor,
} from "@/features/permission-check/lib/abilities";
import { useAuth } from "@/app/providers/AuthContext";

export { Can };

interface AbilityProviderProps {
  children: ReactNode;
}

export const AbilityProvider = ({ children }: AbilityProviderProps) => {
  const { rawRole } = useAuth();

  // Derive abilities from the centralized AuthContext rawRole — no separate query needed.
  // Using rawRole instead of role preserves precise roles (e.g. "warehouse", "delivery")
  // that AuthContext's validated UserRole type might truncate.
  const ability = useMemo<AppAbility>(
    () => defineAbilitiesFor(rawRole || "user"),
    [rawRole],
  );

  return <CaslAbilityProvider value={ability}>{children}</CaslAbilityProvider>;
};
