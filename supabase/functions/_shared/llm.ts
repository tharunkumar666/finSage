import { completeWithOpenRouter } from './openRouter.ts';

type Message = { role: 'system' | 'user'; content: string };

// Cheapest stable Gemini text model (Google AI Studio free tier). Override with GEMINI_MODEL.
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

async function callGemini(messages: Message[], maxTokens: number, temperature: number, apiKey: string, minimalThinking: boolean): Promise<Response> {
  const model = Deno.env.get('GEMINI_MODEL') || DEFAULT_GEMINI_MODEL;
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const user = messages.filter((m) => m.role === 'user').map((m) => m.content).join('\n\n');
  return fetch(`${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    signal: AbortSignal.timeout(30_000),
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      ...(system ? { system_instruction: { parts: [{ text: system }] } } : {}),
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature,
        // Thinking tokens count against quota; ask for the least. Retried without it if rejected.
        ...(minimalThinking ? { thinkingConfig: { thinkingLevel: 'MINIMAL' } } : {}),
      },
    }),
  });
}

export async function completeWithGemini(messages: Message[], maxTokens = 700, temperature = 0.4): Promise<string> {
  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) throw { status: 500, message: 'Gemini is not configured' };

  let response = await callGemini(messages, maxTokens, temperature, apiKey, true);
  if (response.status === 400) response = await callGemini(messages, maxTokens, temperature, apiKey, false);

  if (!response.ok) {
    console.error('Gemini request failed:', response.status);
    throw { status: response.status === 429 ? 429 : 502, message: `Gemini unavailable (HTTP ${response.status})` };
  }

  const data = await response.json();
  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((part: { text?: string; thought?: boolean }) => typeof part.text === 'string' && !part.thought)
    .map((part: { text: string }) => part.text)
    .join('')
    .trim();
  if (!text) {
    console.error('Gemini returned no text; finishReason:', candidate?.finishReason ?? 'none');
    throw { status: 502, message: 'Gemini returned no response' };
  }
  return text;
}

/** Gemini first, OpenRouter if Gemini is missing, rate-limited or failing. */
export async function completeGeminiFirst(messages: Message[], maxTokens = 700, temperature = 0.4): Promise<string> {
  try {
    return await completeWithGemini(messages, maxTokens, temperature);
  } catch (geminiError) {
    console.error('Falling back to OpenRouter:', (geminiError as { message?: string })?.message ?? geminiError);
    return completeWithOpenRouter(messages, maxTokens, temperature);
  }
}
