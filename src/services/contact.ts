import { supabase } from '@/integrations/supabase/client';
import { getFunctionErrorMessage } from '@/services/ai';

export interface ContactMessage { name: string; email: string; category: string; subject: string; message: string; website: string }

export async function sendContactMessage(message: ContactMessage): Promise<void> {
  const { data, error } = await supabase.functions.invoke('contact-message', { body: message });
  if (error) throw new Error(await getFunctionErrorMessage(error));
  if (data?.received !== true) throw new Error('Your message could not be sent. Try again.');
}
