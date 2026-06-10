import { useAbility as useCaslAbility } from '@casl/react';
import { AppAbility } from '@/lib/abilities';

export const useAbility = (): AppAbility => {
  return useCaslAbility<AppAbility>();
};
