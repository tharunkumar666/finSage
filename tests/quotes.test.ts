import assert from 'node:assert/strict';
import test from 'node:test';
import { createRupeeRates, rupeePrice } from '../supabase/functions/_shared/quotes.ts';

const quotes: Record<string, { regularMarketPrice: number; currency: string }> = {
  'TCS.NS': { regularMarketPrice: 2533, currency: 'INR' },
  AAPL: { regularMarketPrice: 344, currency: 'USD' },
  'HSBA.L': { regularMarketPrice: 1200, currency: 'GBp' },
  'NORATE.X': { regularMarketPrice: 10, currency: 'XYZ' },
  'ZERO.NS': { regularMarketPrice: 0, currency: 'INR' },
  'USDINR=X': { regularMarketPrice: 90, currency: 'INR' },
  'GBPINR=X': { regularMarketPrice: 120, currency: 'INR' },
};
let calls: string[] = [];
const getMeta = async (symbol: string) => { calls.push(symbol); return quotes[symbol] ?? null; };

test('rupee prices are kept and foreign prices are converted', async () => {
  const rates = createRupeeRates(getMeta);
  assert.equal(await rupeePrice('TCS.NS', rates, getMeta), 2533);
  assert.equal(await rupeePrice('AAPL', rates, getMeta), 30960);
  // Pence: 1200p is £12.
  assert.equal(await rupeePrice('HSBA.L', rates, getMeta), 1440);
});

test('no price is returned when the quote or exchange rate is missing', async () => {
  const rates = createRupeeRates(getMeta);
  for (const symbol of ['MISSING', 'NORATE.X', 'ZERO.NS']) assert.equal(await rupeePrice(symbol, rates, getMeta), null);
});

test('each exchange rate is fetched once', async () => {
  calls = [];
  const rates = createRupeeRates(getMeta);
  await Promise.all([rates('USD'), rates('USD'), rates('INR')]);
  assert.deepEqual(calls, ['USDINR=X']);
});
