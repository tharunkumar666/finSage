import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { describeSymbol, holdingLabel, manualSymbol, symbolLine } from '../src/lib/symbols.ts';
import { indiaStockLinks } from '../src/lib/indiaStockLinks.ts';
import { parseNavFile, searchFunds } from '../supabase/functions/_shared/amfi.ts';
import { mergeInstruments, pickInstruments, preferListedEtfs } from '../supabase/functions/_shared/instruments.ts';
import { namesByIsin, parseEtfList } from '../supabase/functions/_shared/etfs.ts';

const nav = `Scheme Code;ISIN Div Payout/ ISIN Growth;ISIN Div Reinvestment;Scheme Name;Plan;Option;Net Asset Value;Date

HDFC Mutual Fund
101762;INF179K01608;-;HDFC Flexi Cap Fund;Regular Plan;Growth Option;2218.696;21-Dec-2026\r
118954;INF179K01VL5;INF179K01VM3;HDFC Flexi Cap Fund;Direct Plan;IDCW Option;98.975;21-Dec-2026
118955;INF179K01UT0;-;HDFC Flexi Cap Fund;Direct Plan;Growth Option;2447.828;21-Dec-2026
999999;INF000000000;-;Closed Fund;Direct Plan;Growth Option;N.A.;21-Dec-2026
100001;INF000000001;-;Old Layout Fund - Growth;12.5;21-Dec-2026`;

test('fund prices are read from the AMFI file and unpriced funds are skipped', () => {
  const funds = parseNavFile(nav);
  assert.equal(funds.size, 4);
  assert.deepEqual(funds.get('118955'), { code: '118955', name: 'HDFC Flexi Cap Fund - Direct Plan - Growth Option', nav: 2447.828, date: '21-Dec-2026', isins: ['INF179K01UT0'] });
  assert.equal(funds.get('100001')?.nav, 12.5);
});

test('funds are found by plain words, direct growth first', () => {
  const funds = parseNavFile(nav);
  assert.deepEqual(searchFunds(funds.values(), 'hdfc flexi').map((fund) => fund.code), ['118955', '101762', '118954']);
  assert.equal(searchFunds(funds.values(), 'hdfc small').length, 0);
});

test('stock search lists an Indian company once, Indian matches first, and no futures or crypto', () => {
  const found = pickInstruments([
    { symbol: 'TCS.TO', longname: 'Tecsys Inc.', exchDisp: 'Toronto', quoteType: 'EQUITY' },
    { symbol: 'TCS.BO', longname: 'Tata Consultancy Services Limited', exchDisp: 'Bombay', quoteType: 'EQUITY' },
    { symbol: 'TCS.NS', longname: 'Tata Consultancy Services Limited', exchDisp: 'NSE', quoteType: 'EQUITY' },
    { symbol: 'ONLYBSE.BO', longname: 'Only On BSE', exchDisp: 'Bombay', quoteType: 'EQUITY' },
    { symbol: 'SAAPL=F', longname: 'Apple future', exchDisp: 'CME', quoteType: 'FUTURE' },
  ]);
  assert.deepEqual(found.map((item) => item.symbol), ['TCS.NS', 'ONLYBSE.BO', 'TCS.TO']);
  assert.equal(found[1].exchange, 'BSE');
});

test('people never see exchange endings or fund codes', () => {
  assert.equal(symbolLine('TCS.NS'), 'TCS · NSE');
  assert.equal(symbolLine('RELIANCE.BO'), 'RELIANCE · BSE');
  assert.equal(symbolLine('M&M.NS'), 'M&M · NSE');
  assert.equal(symbolLine('AAPL'), 'AAPL');
  assert.equal(symbolLine('TOM.HM'), 'TOM · Hamburg');
  assert.equal(symbolLine('ABC.XQ'), 'ABC');
  assert.deepEqual(describeSymbol('BRK.B'), { ticker: 'BRK.B', exchange: null });
  assert.equal(symbolLine('MF:118955'), 'Mutual fund');
  assert.equal(holdingLabel({ symbol: 'MF:118955', name: 'HDFC Flexi Cap Fund' }), 'HDFC Flexi Cap Fund');
  assert.equal(holdingLabel({ symbol: manualSymbol('My gold'), name: 'My gold' }), 'My gold');
  assert.equal(indiaStockLinks('0P0000XVU2.BO'), null);
  assert.ok(manualSymbol('A very long name for a fixed deposit').length <= 20);
});

test('no stock is singled out in the price job, and hand-added items are left alone', () => {
  const job = readFileSync(new URL('../supabase/functions/portfolio-price-refresh/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(job, /TCS|RELIANCE|INFY/);
  assert.match(job, /startsWith\('OWN:'\)/);
  assert.match(job, /startsWith\('MF:'\)/);
});

test('the database accepts every per-user rate limit the functions ask for', () => {
  const root = new URL('../supabase/', import.meta.url);
  const latest = readdirSync(new URL('migrations/', root)).sort()
    .map((file) => readFileSync(new URL(`migrations/${file}`, root), 'utf8'))
    .filter((sql) => sql.includes('FUNCTION public.check_rate_limit(')).at(-1)!;
  const limiter = readFileSync(new URL('functions/_shared/rateLimiter.ts', root), 'utf8');
  const endpoints = [...limiter.matchAll(/^ {2}'([a-z-]+)': \{ free/gm)].map((match) => match[1]);
  assert.ok(endpoints.includes('instrument-search'));
  for (const endpoint of endpoints) for (const period of ['per_minute', 'daily']) {
    assert.ok(latest.includes(`'${endpoint}_${period}'`), `${endpoint}_${period} is not allowed by the database`);
  }
});

test('Indian shares from our own list come first, and the same company is not shown twice', () => {
  const listed = [
    { quote_symbol: 'TCS.NS', company_name: 'Tata Consultancy Services Limited', exchange: 'NSE' },
  ];
  const yahoo = [
    { symbol: 'TCS.BO', name: 'TCS (BSE)', exchange: 'BSE', type: 'Stock' as const },
    { symbol: 'TCS.NS', name: 'TCS', exchange: 'NSE', type: 'Stock' as const },
    { symbol: 'TCS', name: 'The Container Store', exchange: 'NYSE', type: 'Stock' as const },
    { symbol: 'NIFTYBEES.NS', name: 'Nippon India ETF Nifty BeES', exchange: 'NSE', type: 'ETF' as const },
  ];
  const merged = mergeInstruments(listed, yahoo);
  assert.deepEqual(merged.map((item) => item.symbol), ['TCS.NS', 'TCS', 'NIFTYBEES.NS']);
  assert.equal(merged[0].name, 'Tata Consultancy Services Limited');
  assert.deepEqual(mergeInstruments(listed, []).map((item) => item.symbol), ['TCS.NS'], 'answers when Yahoo is down');
  const many = Array.from({ length: 6 }, (_, i) => ({ quote_symbol: `HDFC${i}.NS`, company_name: `HDFC ${i}`, exchange: 'NSE' }));
  const etf = { symbol: 'HDFCNIFTY.NS', name: 'HDFC Nifty 50 ETF', exchange: 'NSE', type: 'ETF' as const };
  assert.ok(mergeInstruments(many, [etf]).some((item) => item.type === 'ETF'), 'ETFs keep room');
});

test('NSE ETFs take their AMFI names by ISIN, and unknown ones still get a readable name', () => {
  const list = `Symbol,Underlying Asset,SecurityName,DateofListing,MarketLot,ISINNumber,FaceValue,ETF Underlying,Underlying Key
GOLDBEES,Gold,NIPINDETFGOLDBEES,19-Mar-07,1,INF204KB17I5,1,COMMODITY,GOLD
NIFTYBEES,Nifty 50,NIPINDETFNIFTYBEES,08-Jan-02,1,INF204KB14I2,1,EQUITY,Nifty 50
HDFCNIMEG,Nifty Midcap 150,HDFCAMC - HDFCNIMEG,01-Dec-26,1,INF179KC1XY9,1,EQUITY,Nifty Midcap 150
BAD SYMBOL,Gold,X,01-Jan-20,1,INF000000000,1,COMMODITY,GOLD`;
  const names = namesByIsin([
    { name: 'Nippon India ETF Gold BeES - Direct Plan', isins: ['INF204KB17I5'] },
    { name: 'Nippon India ETF Nifty 50 BeES - Growth Option', isins: ['INF204KB14I2', 'INF204KB14I3'] },
  ]);
  assert.deepEqual(parseEtfList(list, names), [
    { symbol: 'GOLDBEES', name: 'Nippon India ETF Gold BeES', isin: 'INF204KB17I5' },
    { symbol: 'NIFTYBEES', name: 'Nippon India ETF Nifty 50 BeES', isin: 'INF204KB14I2' },
    { symbol: 'HDFCNIMEG', name: 'Nifty Midcap 150 ETF (HDFCNIMEG)', isin: 'INF179KC1XY9' },
  ]);
  assert.throws(() => parseEtfList('Name,Code\nA,B', names), /Unexpected NSE ETF list format/);
});

test('an ETF from our own list is labelled ETF, and older rows without a kind are shares', () => {
  const merged = mergeInstruments([
    { quote_symbol: 'GOLDBEES.NS', company_name: 'Nippon India ETF Gold BeES', exchange: 'NSE', kind: 'ETF' },
    { quote_symbol: 'CUPID.NS', company_name: 'Cupid Limited', exchange: 'NSE' },
  ], [{ symbol: 'GOLDBEES.BO', name: 'Nippon India ETF Gold BeES', exchange: 'BSE', type: 'ETF' }]);
  assert.deepEqual(merged.map((item) => [item.symbol, item.type]), [['GOLDBEES.NS', 'ETF'], ['CUPID.NS', 'Stock']]);
});

test('an Indian ETF from Yahoo is shown as our NSE listing, once, with our name', () => {
  const shown = preferListedEtfs([
    { symbol: 'GOLDBEES.NS', name: 'Reliance ETF Gold BeES', exchange: 'NSE', type: 'Stock' },
    { symbol: 'GOLDBEES.BO', name: 'Nippon India ETF Gold BeES', exchange: 'BSE', type: 'Stock' },
    { symbol: 'BANK10BETF.BO', name: 'Bajaj Finserv Mutual Fund', exchange: 'BSE', type: 'Stock' },
    { symbol: 'RELIANCE.NS', name: 'Reliance Industries Limited', exchange: 'NSE', type: 'Stock' },
    { symbol: 'GLD', name: 'SPDR Gold Shares', exchange: 'NYSEArca', type: 'ETF' },
  ], new Map([['GOLDBEES', 'Nippon India ETF Gold BeES'], ['BANK10BETF', 'Bajaj Finserv BSE Top 10 Banks ETF']]));
  assert.deepEqual(shown, [
    { symbol: 'GOLDBEES.NS', name: 'Nippon India ETF Gold BeES', exchange: 'NSE', type: 'ETF' },
    { symbol: 'BANK10BETF.NS', name: 'Bajaj Finserv BSE Top 10 Banks ETF', exchange: 'NSE', type: 'ETF' },
    { symbol: 'RELIANCE.NS', name: 'Reliance Industries Limited', exchange: 'NSE', type: 'Stock' },
    { symbol: 'GLD', name: 'SPDR Gold Shares', exchange: 'NYSEArca', type: 'ETF' },
  ]);
  assert.equal(preferListedEtfs([{ symbol: 'TCS.NS', name: 'TCS', exchange: 'NSE', type: 'Stock' }], new Map()).length, 1, 'nothing changes without ETF names');
});
