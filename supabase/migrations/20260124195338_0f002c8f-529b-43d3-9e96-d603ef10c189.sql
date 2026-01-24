-- Fix send_order_status_email function to remove hardcoded credentials from old project
-- and use the current project's configuration properly

CREATE OR REPLACE FUNCTION public.send_order_status_email()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_email_type TEXT;
  v_supabase_url TEXT;
BEGIN
  -- Only proceed if status actually changed
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Determine email type based on new status
  v_email_type := CASE NEW.status
    WHEN 'shipped' THEN 'shipped'
    WHEN 'delivered' THEN 'delivered'
    ELSE NULL
  END;

  -- Only send emails for shipped and delivered statuses
  IF v_email_type IS NOT NULL THEN
    -- Get environment variable - use current project URL
    v_supabase_url := current_setting('app.settings.supabase_url', true);

    -- Use current project URL if setting not available
    IF v_supabase_url IS NULL OR v_supabase_url = '' THEN
      v_supabase_url := 'https://kgybyezbeeivbqwqaijg.supabase.co';
    END IF;

    -- Make async HTTP request to edge function
    -- Note: Using internal function call without auth header as trigger runs with elevated privileges
    PERFORM net.http_post(
      url := v_supabase_url || '/functions/v1/send-order-confirmation',
      headers := jsonb_build_object(
        'Content-Type', 'application/json'
      ),
      body := jsonb_build_object(
        'type', v_email_type,
        'orderId', NEW.id,
        'orderNumber', NEW.order_number,
        'userId', NEW.user_id,
        'trackingNumber', NEW.tracking_number
      )
    );
  END IF;

  RETURN NEW;
END;
$function$;