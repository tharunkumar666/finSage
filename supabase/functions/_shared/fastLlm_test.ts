import { CEREBRAS, completeWith, GROQ, ProviderNotConfigured } from './fastLlm.ts';
import { firstThatAnswers } from './llm.ts';

const messages = [{ role: 'user' as const, content: 'hello' }];

function withFetch(reply: (url: string, body: Record<string, unknown>) => Response, test: () => Promise<void>) {
  return async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) =>
      Promise.resolve(reply(String(input), JSON.parse(String(init?.body ?? '{}'))))) as typeof fetch;
    try {
      await test();
    } finally {
      globalThis.fetch = realFetch;
    }
  };
}

const answer = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));

Deno.test('a provider with no key is reported as not configured', async () => {
  Deno.env.delete('CEREBRAS_API_KEY');
  let thrown: unknown;
  try {
    await completeWith(CEREBRAS, messages);
  } catch (error) {
    thrown = error;
  }
  if (!(thrown instanceof ProviderNotConfigured)) throw new Error('expected ProviderNotConfigured');
});

Deno.test('Groq gets its model, a token cap and no thinking text', withFetch((url, body) => {
  if (url !== GROQ.url) throw new Error(`wrong url ${url}`);
  if (body.model !== 'openai/gpt-oss-20b' || body.max_completion_tokens !== 300 || body.include_reasoning !== false) {
    throw new Error(`wrong body ${JSON.stringify(body)}`);
  }
  return answer('  <think>secret</think>Markets were calm.  ');
}, async () => {
  Deno.env.set('GROQ_API_KEY', 'test-key');
  Deno.env.delete('GROQ_MODEL');
  const text = await completeWith(GROQ, messages, 300);
  if (text !== 'Markets were calm.') throw new Error(`got "${text}"`);
}));

Deno.test('a rate-limited provider throws status 429', withFetch(() => new Response('', { status: 429 }), async () => {
  Deno.env.set('GROQ_API_KEY', 'test-key');
  try {
    await completeWith(GROQ, messages);
  } catch (error) {
    if ((error as { status?: number }).status !== 429) throw new Error('expected 429');
    return;
  }
  throw new Error('expected an error');
}));

Deno.test('the chain skips failures and returns the first answer', async () => {
  const tried: string[] = [];
  const text = await firstThatAnswers([
    { name: 'A', run: () => { tried.push('A'); return Promise.reject({ status: 429, message: 'busy' }); } },
    { name: 'B', run: () => { tried.push('B'); return Promise.reject(new ProviderNotConfigured('no key')); } },
    { name: 'C', run: () => { tried.push('C'); return Promise.resolve('ok'); } },
    { name: 'D', run: () => { tried.push('D'); return Promise.resolve('late'); } },
  ]);
  if (text !== 'ok' || tried.join('') !== 'ABC') throw new Error(`got ${text} after ${tried.join('')}`);
});

Deno.test('the chain throws the last error when nobody answers', async () => {
  try {
    await firstThatAnswers([
      { name: 'A', run: () => Promise.reject({ status: 429, message: 'busy' }) },
      { name: 'B', run: () => Promise.reject({ status: 502, message: 'down' }) },
    ]);
  } catch (error) {
    if ((error as { message?: string }).message !== 'down') throw new Error('wrong error kept');
    return;
  }
  throw new Error('expected an error');
});
