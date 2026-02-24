-- =============================================================================
-- Security Hardening Migration
-- Implements additional security measures identified in security audit
-- =============================================================================

-- =============================================================================
-- 1. AUDIT LOGGING FOR SENSITIVE OPERATIONS
-- =============================================================================

-- Create audit log table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.security_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource_type TEXT,
    resource_id UUID,
    ip_address TEXT,
    user_agent TEXT,
    details JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on audit log
ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

-- Only service role can insert into audit log
CREATE POLICY "Only service role can insert audit logs"
ON public.security_audit_log
FOR INSERT
TO service_role
WITH CHECK (true);

-- Admins can view audit logs
CREATE POLICY "Admins can view audit logs"
ON public.security_audit_log
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_roles.user_id = auth.uid()
        AND user_roles.role = 'admin'
    )
);

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_security_audit_log_user_id ON public.security_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_created_at ON public.security_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_action ON public.security_audit_log(action);

-- =============================================================================
-- 2. ENHANCED SESSION TRACKING
-- =============================================================================

-- Create table for tracking active sessions
CREATE TABLE IF NOT EXISTS public.user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    session_token_hash TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    device_fingerprint TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_activity_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    is_revoked BOOLEAN DEFAULT FALSE
);

-- Enable RLS
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- Users can view their own sessions
CREATE POLICY "Users can view their own sessions"
ON public.user_sessions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Only service role can insert/update
CREATE POLICY "Only service role can manage sessions"
ON public.user_sessions
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON public.user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON public.user_sessions(session_token_hash);

-- =============================================================================
-- 3. FAILED LOGIN TRACKING
-- =============================================================================

-- Create table for tracking failed login attempts
CREATE TABLE IF NOT EXISTS public.failed_login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier TEXT NOT NULL, -- email or IP
    identifier_type TEXT NOT NULL CHECK (identifier_type IN ('email', 'ip')),
    ip_address TEXT,
    user_agent TEXT,
    attempted_at TIMESTAMPTZ DEFAULT NOW(),
    was_successful BOOLEAN DEFAULT FALSE
);

-- Index for rate limiting queries
CREATE INDEX IF NOT EXISTS idx_failed_login_attempts_identifier ON public.failed_login_attempts(identifier, attempted_at DESC);

-- Function to check if account is temporarily locked
CREATE OR REPLACE FUNCTION public.check_account_lockout(
    p_email TEXT,
    p_max_attempts INTEGER DEFAULT 5,
    p_lockout_minutes INTEGER DEFAULT 30
)
RETURNS TABLE(is_locked BOOLEAN, failed_attempts INTEGER, locked_until TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    v_attempts INTEGER;
    v_last_attempt TIMESTAMPTZ;
BEGIN
    -- Count failed attempts in the last hour
    SELECT 
        COUNT(*),
        MAX(attempted_at)
    INTO v_attempts, v_last_attempt
    FROM public.failed_login_attempts
    WHERE identifier = p_email
    AND identifier_type = 'email'
    AND was_successful = FALSE
    AND attempted_at > NOW() - INTERVAL '1 hour';
    
    -- Check if locked out
    IF v_attempts >= p_max_attempts THEN
        RETURN QUERY SELECT 
            TRUE,
            v_attempts,
            v_last_attempt + (p_lockout_minutes || ' minutes')::INTERVAL;
    ELSE
        RETURN QUERY SELECT 
            FALSE,
            v_attempts,
            NULL::TIMESTAMPTZ;
    END IF;
END;
$$;

-- =============================================================================
-- 4. SECURITY SETTINGS TABLE
-- =============================================================================

-- Create table for security configuration
CREATE TABLE IF NOT EXISTS public.security_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    max_login_attempts INTEGER DEFAULT 5,
    lockout_duration_minutes INTEGER DEFAULT 30,
    password_min_length INTEGER DEFAULT 8,
    password_require_uppercase BOOLEAN DEFAULT TRUE,
    password_require_lowercase BOOLEAN DEFAULT TRUE,
    password_require_number BOOLEAN DEFAULT TRUE,
    password_require_special BOOLEAN DEFAULT TRUE,
    session_timeout_minutes INTEGER DEFAULT 60,
    require_2fa_for_admin BOOLEAN DEFAULT TRUE,
    allowed_login_domains TEXT[] DEFAULT '{}', -- Empty means all domains allowed
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT single_row CHECK (id = 1)
);

-- Insert default settings if not exists
INSERT INTO public.security_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- 5. SENSITIVE DATA ACCESS LOGGING
-- =============================================================================

-- Function to log sensitive data access
CREATE OR REPLACE FUNCTION public.log_sensitive_access(
    p_user_id UUID,
    p_action TEXT,
    p_resource_type TEXT,
    p_resource_id UUID DEFAULT NULL,
    p_details JSONB DEFAULT '{}'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
    INSERT INTO public.security_audit_log (
        user_id,
        action,
        resource_type,
        resource_id,
        details
    ) VALUES (
        p_user_id,
        p_action,
        p_resource_type,
        p_resource_id,
        p_details
    );
END;
$$;

-- =============================================================================
-- 6. AUTOMATIC CLEANUP OF OLD DATA
-- =============================================================================

-- Function to clean up old audit logs (keep 90 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_audit_logs()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
    DELETE FROM public.security_audit_log
    WHERE created_at < NOW() - INTERVAL '90 days';
    
    DELETE FROM public.failed_login_attempts
    WHERE attempted_at < NOW() - INTERVAL '30 days';
END;
$$;

-- Schedule cleanup using pg_cron (if available)
-- This runs daily at 3 AM UTC
SELECT cron.schedule(
    'cleanup-security-audit-logs',
    '0 3 * * *',
    'SELECT public.cleanup_old_audit_logs()'
) WHERE EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron');

-- =============================================================================
-- 7. ENHANCED RLS POLICIES
-- =============================================================================

-- Add policy for orders to prevent IDOR
-- Users can only access their own orders (already exists, but adding comment for clarity)
-- Additional policies for order items
DROP POLICY IF EXISTS "Users can view their own order items" ON public.order_items;

CREATE POLICY "Users can view order items for their orders"
ON public.order_items
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = order_items.order_id
        AND orders.user_id = auth.uid()
    )
);

-- =============================================================================
-- 8. DATA ENCRYPTION HELPERS
-- =============================================================================

-- Function to check if a value looks like sensitive data
CREATE OR REPLACE FUNCTION public.is_sensitive_value(value TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    -- Check for credit card patterns
    IF value ~ '^\d{13,19}$' THEN
        RETURN TRUE;
    END IF;
    
    -- Check for email patterns
    IF value ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
        RETURN TRUE;
    END IF;
    
    -- Check for phone patterns
    IF value ~ '^\+?[0-9]{10,15}$' THEN
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$$;

-- =============================================================================
-- 9. RATE LIMITING TABLE
-- =============================================================================

-- Create table for application-level rate limiting (backup for Redis)
CREATE TABLE IF NOT EXISTS public.rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    request_count INTEGER DEFAULT 1,
    window_start TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    UNIQUE(identifier, endpoint)
);

-- Index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_rate_limits_lookup ON public.rate_limits(identifier, endpoint, window_start);

-- Function to check and increment rate limit
CREATE OR REPLACE FUNCTION public.check_rate_limit_db(
    p_identifier TEXT,
    p_endpoint TEXT,
    p_max_requests INTEGER DEFAULT 60,
    p_window_seconds INTEGER DEFAULT 60
)
RETURNS TABLE(allowed BOOLEAN, remaining INTEGER, reset_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    v_count INTEGER;
    v_window_start TIMESTAMPTZ;
    v_expires TIMESTAMPTZ;
BEGIN
    -- Clean up expired entries first
    DELETE FROM public.rate_limits WHERE expires_at < NOW();
    
    -- Get current count
    SELECT 
        rl.request_count,
        rl.window_start,
        rl.expires_at
    INTO v_count, v_window_start, v_expires
    FROM public.rate_limits rl
    WHERE rl.identifier = p_identifier
    AND rl.endpoint = p_endpoint;
    
    IF NOT FOUND THEN
        -- First request, create entry
        INSERT INTO public.rate_limits (identifier, endpoint, request_count, expires_at)
        VALUES (p_identifier, p_endpoint, 1, NOW() + (p_window_seconds || ' seconds')::INTERVAL)
        ON CONFLICT (identifier, endpoint) DO UPDATE
        SET request_count = 1, window_start = NOW(), expires_at = NOW() + (p_window_seconds || ' seconds')::INTERVAL;
        
        RETURN QUERY SELECT TRUE, p_max_requests - 1, NOW() + (p_window_seconds || ' seconds')::INTERVAL;
    ELSIF v_count >= p_max_requests THEN
        -- Rate limit exceeded
        RETURN QUERY SELECT FALSE, 0, v_expires;
    ELSE
        -- Increment count
        UPDATE public.rate_limits
        SET request_count = request_count + 1
        WHERE identifier = p_identifier
        AND endpoint = p_endpoint;
        
        RETURN QUERY SELECT TRUE, p_max_requests - v_count - 1, v_expires;
    END IF;
END;
$$;

-- =============================================================================
-- 10. GRANT PERMISSIONS
-- =============================================================================

-- Grant necessary permissions to authenticated users
GRANT SELECT ON public.security_audit_log TO authenticated;
GRANT SELECT ON public.user_sessions TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Service role needs full access
GRANT ALL ON public.security_audit_log TO service_role;
GRANT ALL ON public.user_sessions TO service_role;
GRANT ALL ON public.failed_login_attempts TO service_role;
GRANT ALL ON public.security_settings TO service_role;
GRANT ALL ON public.rate_limits TO service_role;

-- =============================================================================
-- COMMENTS
-- =============================================================================

COMMENT ON TABLE public.security_audit_log IS 'Audit log for security-sensitive operations';
COMMENT ON TABLE public.user_sessions IS 'Active user session tracking';
COMMENT ON TABLE public.failed_login_attempts IS 'Failed login attempt tracking for rate limiting';
COMMENT ON TABLE public.security_settings IS 'Application security configuration';
COMMENT ON TABLE public.rate_limits IS 'Application-level rate limiting (backup for Redis)';

COMMENT ON FUNCTION public.check_account_lockout IS 'Check if an account is temporarily locked due to failed login attempts';
COMMENT ON FUNCTION public.log_sensitive_access IS 'Log access to sensitive data';
COMMENT ON FUNCTION public.check_rate_limit_db IS 'Check and increment rate limit for an identifier/endpoint combination';
