import { createContext, useEffect, useState, ReactNode } from 'react';
import { createContextualCan } from '@casl/react';
import { AppAbility, defineAbilitiesFor } from '@/lib/abilities';
import { supabase } from '@/integrations/supabase/client';

export const AbilityContext = createContext<AppAbility | undefined>(undefined);
export const Can = createContextualCan(AbilityContext.Consumer);

interface AbilityProviderProps {
  children: ReactNode;
}

export const AbilityProvider = ({ children }: AbilityProviderProps) => {
  const [ability, setAbility] = useState<AppAbility>(() => defineAbilitiesFor('user'));

  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setAbility(defineAbilitiesFor('user'));
          return;
        }

        const { data: userRoles, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        if (error) {
          console.error('Error fetching user role:', error);
          setAbility(defineAbilitiesFor('user'));
          return;
        }

        setAbility(defineAbilitiesFor(userRoles?.role || 'user'));
      } catch (error) {
        console.error('Error in fetchUserRole:', error);
        setAbility(defineAbilitiesFor('user'));
      }
    };

    fetchUserRole();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      fetchUserRole();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AbilityContext.Provider value={ability}>
      {children}
    </AbilityContext.Provider>
  );
};
