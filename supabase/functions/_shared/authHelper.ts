import { createClient, SupabaseClient, User } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { createLogger } from './logger.ts';

const logger = createLogger('auth-helper');

export interface AuthResult {
  user: User | null;
  error: string | null;
  isExpired: boolean;
  supabaseClient: SupabaseClient | null;
}

/**
 * Validates the authorization header and returns user info
 * Handles token expiry gracefully and provides clear error messages
 */
export async function validateAuth(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get('Authorization');
  
  if (!authHeader) {
    return {
      user: null,
      error: 'Missing authorization header',
      isExpired: false,
      supabaseClient: null,
    };
  }

  if (!authHeader.startsWith('Bearer ')) {
    return {
      user: null,
      error: 'Invalid authorization format',
      isExpired: false,
      supabaseClient: null,
    };
  }

  const token = authHeader.replace('Bearer ', '');
  
  // Basic token validation
  if (token.length < 10 || token.length > 5000) {
    return {
      user: null,
      error: 'Invalid token format',
      isExpired: false,
      supabaseClient: null,
    };
  }

  // Check if it's just the anon key (not a user token)
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (token === anonKey) {
    return {
      user: null,
      error: 'No user session provided',
      isExpired: false,
      supabaseClient: null,
    };
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_ANON_KEY') || '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError) {
      // Check for specific error types
      const errorMessage = userError.message.toLowerCase();
      
      if (errorMessage.includes('expired') || errorMessage.includes('invalid jwt')) {
        logger.warn('Token expired or invalid', { error: userError.message });
        return {
          user: null,
          error: 'Session expired. Please sign in again.',
          isExpired: true,
          supabaseClient: null,
        };
      }

      if (errorMessage.includes('invalid claim') || errorMessage.includes('malformed')) {
        return {
          user: null,
          error: 'Invalid session token',
          isExpired: false,
          supabaseClient: null,
        };
      }

      logger.warn('Auth validation failed', { error: userError.message });
      return {
        user: null,
        error: 'Authentication failed',
        isExpired: false,
        supabaseClient: null,
      };
    }

    if (!user) {
      return {
        user: null,
        error: 'User not found',
        isExpired: false,
        supabaseClient: null,
      };
    }

    return {
      user,
      error: null,
      isExpired: false,
      supabaseClient,
    };
  } catch (error: any) {
    logger.error('Auth validation error', error);
    return {
      user: null,
      error: 'Authentication error',
      isExpired: false,
      supabaseClient: null,
    };
  }
}

/**
 * Creates auth error response with proper headers
 */
export function authErrorResponse(
  result: AuthResult,
  corsHeaders: Record<string, string>
): Response {
  const status = result.isExpired ? 401 : 401;
  const body = {
    error: result.error || 'Authentication required',
    code: result.isExpired ? 'SESSION_EXPIRED' : 'UNAUTHORIZED',
  };

  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }
  );
}

/**
 * Check if user has admin role using service role key
 */
export async function checkAdminRole(userId: string): Promise<boolean> {
  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    );

    const { data: roleData, error } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();

    if (error) {
      logger.error('Admin role check failed', error);
      return false;
    }

    return !!roleData;
  } catch (error) {
    logger.error('Admin role check error', error);
    return false;
  }
}
