import { verifyCronSignature } from './cronAuth.ts';

async function signTimestamp(timestamp: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(timestamp));
  return [...new Uint8Array(signed)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

Deno.test('cron HMAC accepts a valid current signature', async () => {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = await signTimestamp(timestamp, 'test-secret');
  const request = new Request('https://example.test', {
    headers: { 'x-news-timestamp': timestamp, 'x-news-signature': signature },
  });
  if (!await verifyCronSignature(request, 'test-secret')) throw new Error('valid signature was rejected');
});

Deno.test('cron HMAC rejects an invalid secret and stale timestamp', async () => {
  const staleTimestamp = (Math.floor(Date.now() / 1000) - 301).toString();
  const staleSignature = await signTimestamp(staleTimestamp, 'test-secret');
  const staleRequest = new Request('https://example.test', {
    headers: { 'x-news-timestamp': staleTimestamp, 'x-news-signature': staleSignature },
  });
  if (await verifyCronSignature(staleRequest, 'test-secret')) throw new Error('stale signature was accepted');

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = await signTimestamp(timestamp, 'test-secret');
  const request = new Request('https://example.test', {
    headers: { 'x-news-timestamp': timestamp, 'x-news-signature': signature },
  });
  if (await verifyCronSignature(request, 'wrong-secret')) throw new Error('signature with wrong secret was accepted');
});
