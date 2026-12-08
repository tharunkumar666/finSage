export async function verifyCronSignature(req: Request, secret: string): Promise<boolean> {
  const timestamp = req.headers.get('x-news-timestamp') || '';
  const signature = req.headers.get('x-news-signature') || '';
  if (!secret || !/^\d{10}$/.test(timestamp) || !/^[\da-f]{64}$/i.test(signature)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signed = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(timestamp));
  const expected = [...new Uint8Array(signed)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  let difference = expected.length ^ signature.length;
  for (let index = 0; index < expected.length; index++) {
    difference |= expected.charCodeAt(index) ^ (signature.toLowerCase().charCodeAt(index) || 0);
  }
  return difference === 0;
}
