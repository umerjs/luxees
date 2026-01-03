import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from '../_shared/logger.ts';
import {
  checkCombinedRateLimit,
  rateLimitExceededResponse,
  RATE_LIMITS
} from "../_shared/rateLimit.ts";

const logger = createLogger('verify-admin');

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limit check
    const rateLimitResult = await checkCombinedRateLimit(req, 'verify-admin', RATE_LIMITS.AUTH_NORMAL);
    if (!rateLimitResult.allowed) {
      logger.warn('Rate limit exceeded for verify-admin');
      return rateLimitExceededResponse(rateLimitResult, corsHeaders);
    }

    const authHeader = req.headers.get('Authorization');
    
    if (!authHeader) {
      logger.warn('Missing Authorization header');
      return new Response(
        JSON.stringify({ error: 'Missing authorization', isAdmin: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!authHeader.startsWith('Bearer ')) {
      logger.warn('Invalid Authorization header format');
      return new Response(
        JSON.stringify({ error: 'Invalid authorization format', isAdmin: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    
    // Validate token length
    if (token.length < 10 || token.length > 5000) {
      logger.warn('Invalid token length');
      return new Response(
        JSON.stringify({ error: 'Invalid token', isAdmin: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    
    if (userError || !user) {
      logger.warn('User verification failed', { error: userError?.message });
      return new Response(
        JSON.stringify({ error: 'Authentication failed', isAdmin: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    logger.info('User authenticated successfully', { userId: user.id });

    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError) {
      logger.error('Role check failed', roleError, { userId: user.id });
      return new Response(
        JSON.stringify({ error: 'Role check failed', isAdmin: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isAdmin = !!roleData;
    logger.info('Admin check completed', { userId: user.id, isAdmin });

    return new Response(
      JSON.stringify({ 
        isAdmin,
        userId: user.id,
        email: user.email
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    logger.error('Unhandled error in verify-admin', error);
    return new Response(
      JSON.stringify({ error: 'Internal error', isAdmin: false }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});