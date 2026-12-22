import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { authenticateRequest, getPublishableKey, getSecretKey } from '../_shared/auth.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { errorResponse, handleEdgeFunctionError } from '../_shared/errors.ts';
import { checkRateLimit } from '../_shared/rateLimiter.ts';

// Permanently deletes the caller's own account. Every table with their data references auth.users
// with ON DELETE CASCADE, so removing the user removes the rows in the same transaction.
const requestSchema = z.object({ password: z.string().min(1).max(200) }).strict();

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Method not allowed', corsHeaders);
  try {
    const { user, supabaseClient } = await authenticateRequest(req);
    // Also stops a stolen session from being used to guess the password.
    const rateCheck = await checkRateLimit(supabaseClient, user.id, 'delete-account');
    if (!rateCheck.allowed) {
      return errorResponse(429, 'Too many attempts. Wait a while, then try again.', { ...corsHeaders, 'Retry-After': String(rateCheck.retryAfter || 60) });
    }
    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success || !user.email) return errorResponse(400, 'Enter your password.', corsHeaders);

    // The account comes from the verified session, never from the request body.
    const url = Deno.env.get('SUPABASE_URL')!;
    const stateless = { auth: { persistSession: false, autoRefreshToken: false } };
    const { data: check, error: passwordError } = await createClient(url, getPublishableKey(), stateless)
      .auth.signInWithPassword({ email: user.email, password: parsed.data.password });
    if (passwordError || check.user?.id !== user.id) {
      if (passwordError && passwordError.code !== 'invalid_credentials') {
        console.error('Password check failed:', passwordError.code);
        return errorResponse(503, 'Your password could not be checked. Try again shortly. Nothing was deleted.', corsHeaders);
      }
      return errorResponse(403, 'That password is not right. Nothing was deleted.', corsHeaders);
    }

    const admin = createClient(url, getSecretKey(), stateless);
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      console.error('Account deletion failed:', error.message);
      return errorResponse(500, 'Your account could not be deleted. Nothing was removed. Try again shortly.', corsHeaders);
    }
    // Usage counters are not linked to the user table. They also expire by themselves after two days.
    const { error: countersError } = await admin.from('rate_limits').delete().eq('user_id', user.id);
    if (countersError) console.error('Usage counters not removed:', countersError.message);

    return new Response(JSON.stringify({ deleted: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Error in delete-account:', error instanceof Error ? error.message : error);
    return handleEdgeFunctionError(error, corsHeaders);
  }
});
