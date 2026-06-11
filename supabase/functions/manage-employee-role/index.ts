import { createClient } from "@supabase/supabase-js";
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("manage-employee-role");

Deno.serve(async (req: Request) => {
    const origin = req.headers.get('origin');
    const corsHeaders = getCorsHeaders(origin);

    if (req.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const supabase = createClient(supabaseUrl, supabaseKey);

        // Verify authentication
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(
                JSON.stringify({ error: 'Missing authorization header' }),
                { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        const token = authHeader.replace('Bearer ', '');
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return new Response(
                JSON.stringify({ error: 'Invalid authentication' }),
                { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        // Verify caller is an admin
        const { data: callerRole, error: callerRoleError } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', user.id)
            .eq('role', 'admin')
            .maybeSingle();

        if (callerRoleError || !callerRole) {
            return new Response(
                JSON.stringify({ error: 'Unauthorized: Admin access required' }),
                { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        // Get parameters from request
        const { userId: paramUserId, email, role: newRole } = await req.json();

        let targetUserId = paramUserId;

        // If no userId but email provided, look up the user
        if (!targetUserId && email) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('id')
                .eq('email', email.trim())
                .maybeSingle();

            if (profile) {
                targetUserId = profile.id;
            } else {
                return new Response(
                    JSON.stringify({ error: 'User not found with that email. Please ask them to sign up first.' }),
                    { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                );
            }
        }

        if (!targetUserId) {
            return new Response(
                JSON.stringify({ error: 'Missing userId or email parameter' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        // Prevent self-modification (to avoid accidental lockout)
        if (targetUserId === user.id) {
            return new Response(
                JSON.stringify({ error: 'You cannot modify your own role' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        const validRoles = ['admin', 'delivery', 'warehouse', 'support', 'product_manager', 'content_creator'];

        if (newRole && newRole !== 'user' && !validRoles.includes(newRole)) {
            return new Response(
                JSON.stringify({ error: `Invalid role. Must be one of: ${validRoles.join(', ')}` }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        // If role is changing FROM admin, check if it's the last admin
        const { data: currentTargetRole } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', targetUserId)
            .maybeSingle();

        if (currentTargetRole?.role === 'admin' && newRole !== 'admin') {
            // Check total admin count
            const { count: adminCount, error: countError } = await supabase
                .from('user_roles')
                .select('user_id', { count: 'exact', head: true })
                .eq('role', 'admin');

            if (countError) throw countError;

            if ((adminCount ?? 0) <= 1) {
                return new Response(
                    JSON.stringify({ error: 'Cannot remove the last admin' }),
                    { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
                );
            }
        }

        // Perform Update
        // Strategy: Delete existing role first (to ensure 1 role max), then insert if new role is not 'user'

        // 1. Delete existing
        const { error: deleteError } = await supabase
            .from('user_roles')
            .delete()
            .eq('user_id', targetUserId);

        if (deleteError) throw deleteError;

        // 2. Insert new if not 'user'
        if (newRole && newRole !== 'user') {
            const { error: insertError } = await supabase
                .from('user_roles')
                .insert({
                    user_id: targetUserId,
                    role: newRole
                });

            if (insertError) throw insertError;
        }

        return new Response(
            JSON.stringify({ success: true, message: `Role updated to ${newRole || 'user'}` }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );

    } catch (error: any) {
        log.error('Error in manage-employee-role', error);
        const origin = req.headers.get('origin');
        const corsHeaders = getCorsHeaders(origin);
        return new Response(
            JSON.stringify({ error: error.message || 'Internal server error' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});
