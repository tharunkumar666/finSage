import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export function getPublishableKey(): string {
  const keys = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  const named = keys ? JSON.parse(keys).default : undefined;
  return named || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY') || '';
}

/** Full database access. Use only after the caller has been verified. */
export function getSecretKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  const named = keys ? JSON.parse(keys).default : undefined;
  if (!named) throw { status: 500, message: 'The server is missing a key it needs. Nothing was changed.' };
  return named;
}

export async function authenticateRequest(req: Request) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    throw { status: 401, message: 'Authentication required' };
  }

  const url = Deno.env.get('SUPABASE_URL');
  const publishableKey = getPublishableKey();

  if (!url || !publishableKey) {
    throw { status: 500, message: 'Supabase function environment is missing its publishable key' };
  }

  const supabaseClient = createClient(
    url,
    publishableKey,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: { user }, error } = await supabaseClient.auth.getUser();
  if (error || !user) {
    throw { status: 401, message: 'Invalid or expired token' };
  }

  return { user, supabaseClient };
}
