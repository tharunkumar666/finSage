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
    signal: AbortSignal.timeout(30_000),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'openrouter/free',
      messages,
      max_tokens: maxTokens,
      temperature,
    }),
  });

  if (!response.ok) {
    console.error('OpenRouter request failed:', response.status);
    throw {
      status: response.status === 429 ? 429 : 502,
      message: response.status === 429
        ? 'AI service rate limit reached. Try again later.'
        : 'AI service is temporarily unavailable.',
    };
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw { status: 502, message: 'AI service returned no response.' };
  }
  return content.trim();
}
