import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecretKey } from '../_shared/auth.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { errorResponse, handleEdgeFunctionError } from '../_shared/errors.ts';

// Contact form: open to everyone, so it is limited per sender and overall. Every message is saved first,
// then emailed to the owner. A message that could not be emailed is sent again with the next one.
const OWNER_EMAIL = 'tharunkumarm2405@gmail.com';
const MAX_PER_HOUR = 30;
const MAX_PER_SENDER_PER_DAY = 3;

const oneLine = (max: number) => z.string().trim().min(1).max(max).transform((value) => value.replace(/\s+/g, ' '));
const requestSchema = z.object({
  name: oneLine(100),
  email: z.string().trim().toLowerCase().email().max(254),
  category: z.enum(['privacy', 'general', 'support', 'feature', 'partnership']),
  subject: oneLine(150),
  message: z.string().trim().min(1).max(5000),
  website: z.string().max(200).optional(), // hidden field that only bots fill in
}).strict();

type Saved = { id: string; name: string; email: string; category: string; subject: string; message: string; created_at: string };

async function emailOwner(row: Saved, apiKey: string): Promise<boolean> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': row.id },
    body: JSON.stringify({
      from: 'FinSage <onboarding@resend.dev>',
      to: [OWNER_EMAIL],
      reply_to: row.email,
      subject: `[FinSage ${row.category}] ${row.subject}`,
      // Plain text only, so nothing a sender types can become a link or a script.
      text: `From: ${row.name} <${row.email}>\nAbout: ${row.category}\nSent: ${row.created_at}\n\n${row.message}`,
    }),
  });
  if (!response.ok) console.error('Email provider refused the message:', response.status);
  return response.ok;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return errorResponse(405, 'Method not allowed', corsHeaders);
  const received = () => new Response(JSON.stringify({ received: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  try {
    if (Number(req.headers.get('Content-Length') ?? 0) > 20_000) return errorResponse(413, 'That message is too long.', corsHeaders);
    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return errorResponse(400, 'Check that every field is filled in and the email address is complete.', corsHeaders);
    const { website, ...message } = parsed.data;
    if (website) return received();

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, getSecretKey(), { auth: { persistSession: false } });
    const since = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
    const count = { count: 'exact' as const, head: true };
    const [all, sender] = await Promise.all([
      supabase.from('contact_messages').select('id', count).gte('created_at', since(1)),
      supabase.from('contact_messages').select('id', count).eq('email', message.email).gte('created_at', since(24)),
    ]);
    if (all.error || sender.error) throw new Error(all.error?.message ?? sender.error?.message);
    if ((all.count ?? 0) >= MAX_PER_HOUR || (sender.count ?? 0) >= MAX_PER_SENDER_PER_DAY) {
      return errorResponse(429, 'Too many messages for now. Try again tomorrow, or write to the email address on this page.', corsHeaders);
    }

    const { error: saveError } = await supabase.from('contact_messages').insert(message);
    if (saveError) throw new Error(saveError.message);

    const apiKey = Deno.env.get('RESEND_API_KEY');
    if (!apiKey) {
      console.error('RESEND_API_KEY is not set: messages are saved but not emailed.');
      return received();
    }
    // Saved is what matters to the sender; a mail problem is retried with the next message.
    try {
      const { data: waiting } = await supabase.from('contact_messages')
        .select('id, name, email, category, subject, message, created_at').is('emailed_at', null).order('created_at').limit(10);
      for (const row of (waiting ?? []) as Saved[]) {
        if (!await emailOwner(row, apiKey)) break;
        await supabase.from('contact_messages').update({ emailed_at: new Date().toISOString() }).eq('id', row.id);
      }
    } catch (mailError) {
      console.error('Email failed:', mailError instanceof Error ? mailError.message : mailError);
    }
    return received();
  } catch (error) {
    console.error('Error in contact-message:', error instanceof Error ? error.message : error);
    return handleEdgeFunctionError({ status: 500, message: 'Your message could not be sent. Try again, or write to the email address on this page.' }, corsHeaders);
  }
});
