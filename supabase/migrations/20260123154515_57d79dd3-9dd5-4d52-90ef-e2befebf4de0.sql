-- Create function to send welcome email via edge function
CREATE OR REPLACE FUNCTION public.send_welcome_email_on_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_supabase_url TEXT;
BEGIN
  -- Get the Supabase URL from environment
  v_supabase_url := current_setting('app.settings.supabase_url', true);
  
  -- Use default if not set
  IF v_supabase_url IS NULL THEN
    v_supabase_url := 'https://kgybyezbeeivbqwqaijg.supabase.co';
  END IF;

  -- Make async HTTP request to send welcome email
  PERFORM net.http_post(
    url := v_supabase_url || '/functions/v1/send-welcome-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'record', jsonb_build_object(
        'id', NEW.id,
        'email', NEW.email,
        'full_name', NEW.full_name
      )
    )
  );

  RETURN NEW;
END;
$$;

-- Create trigger on profiles table for new user signups
DROP TRIGGER IF EXISTS trigger_send_welcome_email ON public.profiles;
CREATE TRIGGER trigger_send_welcome_email
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.send_welcome_email_on_signup();