type Message = { role: 'system' | 'user'; content: string };

/** Thrown when a provider has no key set, so the fallback chain moves on quietly. */
export class ProviderNotConfigured extends Error {}

interface Provider {
  name: string;
  url: string;
  keyEnv: string;
  modelEnv: string;
  defaultModel: string;
  /** Extra body fields that switch off the model's thinking text. */
  quiet: Record<string, unknown>;
}

// Groq: free plan, does not train on inputs or outputs. gpt-oss-20b is its small production model.
export const GROQ: Provider = {
  name: 'Groq',
  url: 'https://api.groq.com/openai/v1/chat/completions',
  keyEnv: 'GROQ_API_KEY',
  modelEnv: 'GROQ_MODEL',
  defaultModel: 'openai/gpt-oss-20b',
  quiet: { include_reasoning: false, reasoning_effort: 'low' },
};

// Cerebras: trial credit only, so it is skipped once its key is removed.
export const CEREBRAS: Provider = {
  name: 'Cerebras',
  url: 'https://api.cerebras.ai/v1/chat/completions',
  keyEnv: 'CEREBRAS_API_KEY',
  modelEnv: 'CEREBRAS_MODEL',
  defaultModel: 'qwen-3.8-27b',
  quiet: { reasoning_effort: 'none' },
};

/** One request to an OpenAI-style chat endpoint (Groq or Cerebras). */
export async function completeWith(
  provider: Provider,
  messages: Message[],
  maxTokens = 700,
  temperature = 0.4,
): Promise<string> {
  const apiKey = Deno.env.get(provider.keyEnv);
  if (!apiKey) throw new ProviderNotConfigured(`${provider.name} is not configured`);

  const response = await fetch(provider.url, {
    method: 'POST',
    signal: AbortSignal.timeout(30_000),
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: Deno.env.get(provider.modelEnv) || provider.defaultModel,
      messages,
      max_completion_tokens: maxTokens,
      temperature,
      ...provider.quiet,
    }),
  });

  if (!response.ok) {
    console.error(`${provider.name} request failed:`, response.status);
    throw { status: response.status === 429 ? 429 : 502, message: `${provider.name} unavailable (HTTP ${response.status})` };
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content;
  // Some models put their thinking inside <think> tags; never show that to people.
  const text = typeof raw === 'string' ? raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim() : '';
  if (!text) throw { status: 502, message: `${provider.name} returned no response` };
  return text;
}
