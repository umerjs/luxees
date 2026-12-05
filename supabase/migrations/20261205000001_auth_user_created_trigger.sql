-- Attach the new-user trigger to auth.users (needs the postgres role, so it
-- cannot run through Prisma). The function itself is created by the Prisma
-- migration 20261205000000_first_user_admin_and_store_onboarding.
-- Apply with: npx supabase db query --linked -f <this file>
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
