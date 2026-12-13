import assert from 'node:assert/strict';
import test from 'node:test';
import { indiaStockLinks } from '../src/lib/indiaStockLinks.ts';

test('NSE symbol gets Moneycontrol ticker search and Sensibull option chain', () => {
  const links = indiaStockLinks('tcs.ns');
  assert.ok(links);
  assert.match(links.moneycontrol, /search_str=TCS$/);
  assert.equal(links.sensibull, 'https://web.sensibull.com/option-chain?tradingsymbol=TCS');
});

test('ISIN is preferred for an exact Moneycontrol page', () => {
  assert.match(indiaStockLinks('INFY.NS', 'ine009a01021')!.moneycontrol, /search_str=INE009A01021$/);
  assert.match(indiaStockLinks('INFY.NS', 'not-an-isin')!.moneycontrol, /search_str=INFY$/);
});

test('BSE symbol has no Sensibull link; ampersands are encoded', () => {
  const links = indiaStockLinks('M&M.BO');
  assert.ok(links);
  assert.equal(links.sensibull, null);
  assert.match(links.moneycontrol, /search_str=M%26M$/);
});

test('non-Indian symbols get no links', () => {
  assert.equal(indiaStockLinks('AAPL'), null);
  assert.equal(indiaStockLinks('VOD.L'), null);
});
