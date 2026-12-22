import { supabase } from '@/integrations/supabase/client';
import { getFunctionErrorMessage } from '@/services/ai';

/** Permanently deletes the signed-in account. Throws with a plain message if nothing was deleted. */
export async function deleteAccount(password: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke('delete-account', { body: { password } });
  if (error) throw new Error(await getFunctionErrorMessage(error));
  if (data?.deleted !== true) throw new Error('Your account could not be deleted. Try again shortly.');
}
