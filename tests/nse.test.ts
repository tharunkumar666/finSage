import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  adjust, applyActions, applyHistory, applyQuote, askNse, describeAction, marketView, nextTask, NIFTY, NseRefusal, nseSymbol,
  readMood, readSectors, stockInsights, type Day, type StockState,
} from '../supabase/functions/_shared/nse.ts';

// All figures here are made up; only the shape matches NSE's answers.
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const evening = Date.parse('2026-12-24T14:30:00Z'); // Thursday, 20:00 IST
const reply = (payload: unknown, init: ResponseInit = {}) =>
  (async () => new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: JSON.stringify(payload) }], isError: false } }), init)) as typeof fetch;

/** Weekday closes ending on `end`, rising by one rupee a day from `start`. */
function run(count: number, end = '2026-12-24', start = 100): Day[] {
  const dates: string[] = [];
  for (let at = Date.parse(end); dates.length < count; at -= 86_400_000) {
    if (![0, 6].includes(new Date(at).getUTCDay())) dates.unshift(new Date(at).toISOString().slice(0, 10));
  }
  return dates.map((date, i) => [date, start + i + 1, start + i - 1, start + i, 1000]);
}
const ready = (days: Day[], more: Partial<StockState> = {}): StockState =>
  ({ status: 'ready', lastDate: days.at(-1)![0], actions: [], actionsAt: '2026-12-23T15:00:00Z', ...more });

test('any refusal from NSE stops the run: blocked, busy, down, hung or a web page instead of data', async () => {
  const refused = (fetcher: typeof fetch) => askNse('x', {}, fetcher).then(() => null, (error) => error);
  for (const status of [403, 429, 502, 504]) {
    const error = await refused(async () => new Response('no', { status }));
    assert.ok(error instanceof NseRefusal);
    assert.equal(error.message, `HTTP ${status}`);
  }
  assert.equal((await refused(async () => new Response('', { status: 429, headers: { 'Retry-After': '9000' } }))).retryAfter, 9000);
  assert.ok(await refused(async () => { throw new DOMException('slow', 'TimeoutError'); }) instanceof NseRefusal);
  assert.ok(await refused(async () => new Response('<html>Access denied</html>')) instanceof NseRefusal);
});

test('one ask is one request, and both reply styles are read', async () => {
  let sent = 0;
  const once = (async (...input: Parameters<typeof fetch>) => { sent += 1; return reply({ ok: 1 })(...input); }) as typeof fetch;
  assert.deepEqual(await askNse('x', {}, once), { ok: 1 });
  assert.equal(sent, 1);
  const stream = (async () => new Response(`event: message\ndata: ${await (await reply({ ok: 2 })('')).text()}\n\n`)) as typeof fetch;
  assert.deepEqual(await askNse('x', {}, stream), { ok: 2 });
});

test('only plain NSE codes are ever sent', () => {
  assert.equal(nseSymbol('m&m.ns'), 'M&M');
  assert.equal(nseSymbol('BAJAJ-AUTO.NS'), 'BAJAJ-AUTO');
  for (const other of ['TCS.BO', 'AAPL', 'MF:118955', 'OWN:GOLD', 'A B.NS', '.NS', `${'X'.repeat(40)}.NS`, '"}.NS']) assert.equal(nseSymbol(other), null);
});

test('one request covers 50 stocks, and nothing is asked once everything is up to date', () => {
  const held = Array.from({ length: 120 }, (_, i) => `S${i}`);
  const old = new Map<string, StockState>(held.map((symbol) => [symbol, { status: 'ready', lastDate: '2026-12-23', actionsAt: '2026-12-23T15:00:00Z' }]));
  old.set(NIFTY, { lastDate: '2026-12-24' });
  const task = nextTask(evening, held, old, {});
  assert.equal(task?.kind === 'quotes' && task.symbols.length, 50);

  const done = new Map<string, StockState>(held.map((symbol) => [symbol, { status: 'ready', lastDate: '2026-12-24', actionsAt: '2026-12-23T15:00:00Z' }]));
  done.set(NIFTY, { lastDate: '2026-12-24' });
  const market = { mood: { date: '2026-12-24' }, sectors: { date: '2026-12-24' } };
  assert.equal(nextTask(evening, held, done, market), null);
});

test('on a holiday each check repeats at most every 90 minutes', () => {
  const at = new Date(evening - 60 * 60_000).toISOString();
  const states = new Map<string, StockState>([
    ['ABC', { status: 'ready', lastDate: '2026-12-23', checkedAt: at, actionsAt: at }], [NIFTY, { lastDate: '2026-12-23', checkedAt: at }],
  ]);
  const market = { mood: { date: '2026-12-23' }, moodCheckedAt: at, sectors: { date: '2026-12-23' }, sectorsCheckedAt: at };
  assert.equal(nextTask(evening, ['ABC'], states, market), null);
  assert.deepEqual(nextTask(evening + 31 * 60_000, ['ABC'], states, market), { kind: 'nifty' });
});

test('a new stock takes four history requests and one for corporate actions', () => {
  const states = new Map<string, StockState>([[NIFTY, { lastDate: '2026-12-24' }]]);
  const market = { mood: { date: '2026-12-24' }, sectors: { date: '2026-12-24' } };
  const kinds: string[] = [];
  let days: Day[] = [];
  for (let task = nextTask(evening, ['ABC'], states, market); task; task = nextTask(evening, ['ABC'], states, market)) {
    kinds.push(task.kind);
    const state = states.get('ABC') ?? {};
    if (task.kind === 'history') {
      const chunk = run(60, days[0] ? new Date(Date.parse(days[0][0]) - 86_400_000).toISOString().slice(0, 10) : undefined);
      const next = applyHistory(state, days, { data: chunk.map(([date, high, low, close, volume]) => ({ series: 'EQ', date, high, low, close, volume })), next_end_date: chunk[0][0] }, evening);
      states.set('ABC', next.state);
      days = next.days;
    } else states.set('ABC', applyActions(state, { actions: [] }, evening));
    assert.ok(kinds.length < 10);
  }
  assert.deepEqual(kinds, ['history', 'history', 'history', 'history', 'actions']);
  assert.equal(days.length, 240);
});

test('a block-deal price is never saved as the day’s close', () => {
  const days = run(5);
  const before = days.slice(0, 4);
  const state = ready(before);
  const quote = { symbol: 'ABC', date: '2026-12-24', open: 104, high: 104, low: 104, close: 104, prev_close: 49.4, volume: 9 };
  const first = applyQuote(state, before, quote, evening);
  assert.deepEqual([first.days.length, first.state.reload], [4, true]);
  // The full history holds only the block-deal row for that day, so the day stays missing…
  const history = applyHistory(first.state, before, { data: [{ series: 'BL', date: '2026-12-24', high: 104, low: 104, close: 104, volume: 9 }] }, evening);
  assert.equal(history.state.lastDate, '2026-12-23');
  // …and it is not looked up again the same day.
  assert.ok(!applyQuote(history.state, history.days, quote, evening).state.reload);
});

test('an ordinary day is added from the shared request', () => {
  const days = run(5);
  const next = applyQuote(ready(days.slice(0, 4)), days.slice(0, 4), { date: '2026-12-24', high: 105, low: 103, close: 104, prev_close: 103, volume: 1000 }, evening);
  assert.deepEqual(next.days, days);
  assert.equal(next.state.lastDate, '2026-12-24');
});

test('an unknown stock is set aside, and a passing fault is not mistaken for one', () => {
  assert.equal(applyHistory({}, [], { error: 'Symbol not found: ZZZ' }, evening).state.status, 'unsupported');
  assert.equal(applyHistory({}, [], { error: 'NSE could not answer' }, evening).state.status, 'loading');
});

test('a 1:1 bonus does not look like a loss', () => {
  const flat: Day[] = run(262).map(([date], i) => (i < 200 ? [date, 202, 198, 200, 500] : [date, 101, 99, 100, 1000]));
  const bonus = { date: flat[200][0], type: 'BONUS', text: 'Bonus 1:1', factor: 0.5 };
  assert.deepEqual(new Set(adjust(flat, [bonus]).map((day) => day.slice(1).join())), new Set(['101,99,100,1000']));
  const nifty: Day[] = flat.map(([date]) => [date, 1, 1, 1, 0]);
  const seen = stockInsights(ready(flat, { actions: [bonus] }), flat, nifty);
  assert.deepEqual([seen.average50, seen.average200, seen.range.high, seen.range.low, seen.year.stock, seen.volume.usual], [100, 100, 101, 99, 0, 1000]);
  assert.deepEqual(seen.events, [{ date: bonus.date, text: 'Bonus 1:1' }]);
  // Without the bonus on record, nothing is shown instead of a false 50% fall.
  assert.deepEqual(stockInsights(ready(flat), flat, nifty), { unavailable: 'price-jump' });
});

test('figures wait for corporate actions, and short histories leave figures out', () => {
  const days = run(60);
  assert.equal(stockInsights(ready(days, { actionsAt: undefined }), days, []), null);
  const failed = applyActions(ready(days, { actionsAt: undefined }), { warning: 'incomplete', actions: [] }, evening);
  assert.equal(stockInsights(failed, days, []), null);
  const seen = stockInsights(ready(days), days, []);
  assert.ok(seen.average50);
  assert.deepEqual([seen.average200, seen.range, seen.year], [undefined, undefined, undefined]);
});

test('corporate actions read as plain words', () => {
  assert.equal(describeAction({ date: '', type: 'DIVIDEND', factor: 1, text: 'Interim Dividend Rs 11 Per Share/ Special Dividend Rs 46 Per Share' }), 'Dividend ₹57 a share');
  assert.equal(describeAction({ date: '', type: 'DIVIDEND', factor: 1, text: 'Dividend - Re 0.50 Per Share' }), 'Dividend ₹0.5 a share');
  assert.equal(describeAction({ date: '', type: 'SPLIT', factor: 0.2, text: 'Face Value Split From Rs 10 To Rs 2' }), 'Split: 1 share became 5');
});

test('the market view never mixes days', () => {
  const mood = readMood({ date: '2026-12-24', benchmarks: { 'Nifty 50': { close: 10, change_pct: 1 } }, stock_breadth: { up: 3, down: 2 }, india_vix: { level: 12, change_1d_pct: -1 } });
  const sectors = readSectors({ date: '2026-12-23', indices: [{ indexName: 'Nifty IT', pctChange: 2 }, { indexName: 'Nifty50 TR 2x Leverage', pctChange: 9 }] });
  assert.deepEqual(sectors.list, [{ name: 'IT', change: 2 }]);
  assert.equal(marketView({ mood, sectors }, []).sectors, undefined);
  assert.ok(marketView({ mood, sectors: { ...sectors, date: '2026-12-24' } }, []).sectors);
});

test('NSE is asked from one place only, starts switched off, and never reaches an AI prompt', () => {
  const job = read('supabase/functions/nse-refresh/index.ts');
  assert.equal(job.match(/askNse\(/g)?.length, 1);
  assert.ok(job.indexOf("rpc('claim_nse_request')") < job.indexOf('askNse('));
  const sql = read('supabase/migrations/20261225090000_nse_end_of_day.sql');
  assert.match(sql, /enabled boolean NOT NULL DEFAULT false/);
  for (const name of readdirSync(new URL('../supabase/functions', import.meta.url))) {
    if (['nse-refresh', '_shared'].includes(name)) continue;
    assert.doesNotMatch(read(`supabase/functions/${name}/index.ts`), /nse_snapshots|nse_stocks|_shared\/nse/);
  }
});
