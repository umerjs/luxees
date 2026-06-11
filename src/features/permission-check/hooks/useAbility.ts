import { useAbility as useCaslAbility } from '@casl/react';
import { AppAbility } from '@/features/permission-check/lib/abilities';

export const useAbility = (): AppAbility => {
  return useCaslAbility<AppAbility>();
};
