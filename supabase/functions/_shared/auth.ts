import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export async function authenticateRequest(req: Request) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    throw { status: 401, message: 'Authentication required' };
  }

  const url = Deno.env.get('SUPABASE_URL');
  const publishableKeys = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  const defaultPublishableKey = publishableKeys
    ? JSON.parse(publishableKeys).default
    : undefined;
  const publishableKey = defaultPublishableKey
    || Deno.env.get('SUPABASE_PUBLISHABLE_KEY')
    || Deno.env.get('SUPABASE_ANON_KEY');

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
