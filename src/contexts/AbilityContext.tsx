import { createContext, useEffect, useState, ReactNode } from 'react';
import { createContextualCan } from '@casl/react';
import { AppAbility, defineAbilitiesFor } from '@/lib/abilities';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { logger } from '@/lib/logger';

export const AbilityContext = createContext<AppAbility>(defineAbilitiesFor('user'));
export const Can = createContextualCan(AbilityContext.Consumer);

interface AbilityProviderProps {
  children: ReactNode;
}

export const AbilityProvider = ({ children }: AbilityProviderProps) => {
  const { user } = useAuth();
  const [ability, setAbility] = useState<AppAbility>(() => defineAbilitiesFor('user'));

  // Derive abilities from the centralized AuthContext user — no separate listener needed.
  useEffect(() => {
    const fetchUserRole = async () => {
      if (!user) {
        setAbility(defineAbilitiesFor('user'));
        return;
      }

      try {
        const { data: userRoles, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();

        // maybeSingle returns null without error if no row exists
        // Only log actual errors, not "no rows found" which is expected for regular users
        if (error && error.code !== 'PGRST116') {
          logger.error('Error fetching user role:', error);
        }

        // Default to 'user' role if no role found (expected for non-admin users)
        setAbility(defineAbilitiesFor(userRoles?.role || 'user'));
      } catch (error) {
        logger.error('Error in fetchUserRole:', error);
        setAbility(defineAbilitiesFor('user'));
      }
    };

    fetchUserRole();
  }, [user]);

  return (
    <AbilityContext.Provider value={ability}>
      {children}
    </AbilityContext.Provider>
  );
};

