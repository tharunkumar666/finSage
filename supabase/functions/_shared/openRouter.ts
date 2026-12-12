type Message = { role: 'system' | 'user'; content: string };

export async function completeWithOpenRouter(
  messages: Message[],
  maxTokens = 700,
  temperature = 0.4,
): Promise<string> {
  const apiKey = Deno.env.get('OPENROUTER_API_KEY');
  if (!apiKey) throw { status: 500, message: 'AI service configuration error' };

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(45_000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://fin-sage-olive.vercel.app',
      'X-Title': 'FinSage',
    },
    body: JSON.stringify({
      model: 'openrouter/free',
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  });

  if (!response.ok) {
    const requestId = response.headers.get('x-request-id');
    console.error('OpenRouter request failed:', response.status, requestId ?? 'no request id');
    const retryAfter = response.headers.get('retry-after');
    throw {
      status: response.status === 429 ? 429 : response.status === 401 || response.status === 403 ? 500 : 502,
      ...(retryAfter ? { retryAfter } : {}),
      message: response.status === 429
        ? 'AI service rate limit reached. Try again shortly.'
        : response.status === 401 || response.status === 403
          ? 'AI provider rejected its server key. Check the Supabase OPENROUTER_API_KEY secret.'
          : `AI provider is temporarily unavailable (HTTP ${response.status}). Try again shortly.`,
    };
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw { status: 502, message: 'AI service returned no response.' };
  }
  return content.trim();
}
