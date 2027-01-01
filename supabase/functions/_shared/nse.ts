// NSE's official MCP servers, end-of-day data only. Rules this file keeps:
// one request per run, stop on any refusal, trust no price that does not follow from the one before it.
// NSE bars training AI on its data, so nothing here may be passed to an AI prompt.

export const NSE_URL = 'https://mcp.nseindia.in/bhavcopy/cm/mcp';
export const NIFTY = 'NIFTY 50';
export const MARKET = 'MARKET';
const TIMEOUT_MS = 25_000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const KEEP_DAYS = 300;
const BULK_SIZE = 50;
/** A one-day move this big without a split or bonus to explain it is treated as bad data. */
const MAX_MOVE = 0.3;
// Ordinary trading. Block deals (BL) and other special windows carry prices that are not the day's close.
const NORMAL_SERIES = new Set(['EQ', 'BE', 'BZ', 'SM', 'ST', 'SZ']);

// NSE's answers have no published types; every field read from one is checked before use.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any;
/** [date, high, low, close, volume, P/E for an index] */
export type Day = [string, number, number, number, number, number?];
export interface Action { date: string; type: string; text: string; factor: number }
export interface StockState {
  status?: 'loading' | 'ready' | 'unsupported';
  chunksLeft?: number;
  nextEnd?: string;
  lastDate?: string;
  checkedAt?: string;
  triedAt?: string;
  reload?: boolean;
  reloadedFor?: string;
  actions?: Action[];
  actionsAt?: string;
  actionsTriedAt?: string;
}
export interface MarketState { mood?: Json; sectors?: Json; moodCheckedAt?: string; sectorsCheckedAt?: string }
export type Task =
  | { kind: 'quotes'; symbols: string[] }
  | { kind: 'nifty' | 'mood' | 'sectors' }
  | { kind: 'history' | 'actions'; symbol: string };

// ---------- Asking NSE ----------

/** NSE refused, hung or answered with something that is not data. The caller must stop. */
export class NseRefusal extends Error {
  retryAfter: number;
  constructor(message: string, retryAfter = 0) { super(message); this.retryAfter = retryAfter; }
}

export async function askNse(tool: string, args: Record<string, unknown>, fetcher: typeof fetch = fetch): Promise<Json> {
  let response: Response;
  let body: string;
  try {
    response = await fetcher(NSE_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'User-Agent': 'FinSage/1.0' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } }),
    });
    body = await response.text();
  } catch (caught) {
    throw new NseRefusal(`No answer: ${caught instanceof Error ? caught.name : 'network error'}`);
  }
  if (!response.ok) {
    const header = response.headers.get('Retry-After') ?? '';
    const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - Date.now()) / 1000);
    throw new NseRefusal(`HTTP ${response.status}`, Number.isFinite(seconds) && seconds > 0 ? seconds : 0);
  }
  try {
    // The server may answer as an event stream, where the message sits on a "data:" line.
    const text = body.trimStart().startsWith('{') ? body : /^data:\s*(.+)$/m.exec(body)?.[1] ?? '';
    const result = JSON.parse(text).result;
    const payload = JSON.parse(result.content[0].text);
    if (result.isError && !payload.error) return { error: 'NSE could not answer' };
    return payload;
  } catch {
    throw new NseRefusal('The answer was not data');
  }
}

// ---------- Choosing the next request ----------

/** The NSE code in a saved holding, or null for other markets, funds and odd input. */
export function nseSymbol(saved: string): string | null {
  return /^([A-Z0-9][A-Z0-9&-]{0,19})\.NS$/.exec(saved.trim().toUpperCase())?.[1] ?? null;
}

export const indiaDate = (now: number): string => new Date(now + 5.5 * HOUR).toISOString().slice(0, 10);
const age = (now: number, at?: string) => (at ? now - Date.parse(at) : Infinity);

export function nextTask(now: number, held: string[], stocks: Map<string, StockState>, market: MarketState): Task | null {
  const today = indiaDate(now);
  // On a holiday the date never becomes today, so each check repeats at most every 90 minutes.
  const due = (date?: string, checkedAt?: string) => (date ?? '') < today && age(now, checkedAt) > 1.5 * HOUR;
  const nifty = stocks.get(NIFTY);
  const known = held.map((symbol) => [symbol, stocks.get(symbol) ?? {}] as const);

  // The index comes first, so each stock can be compared with it on the same day.
  if (due(nifty?.lastDate, nifty?.checkedAt)) return { kind: 'nifty' };
  const stale = known.filter(([, s]) => s.status === 'ready' && due(s.lastDate, s.checkedAt)).map(([symbol]) => symbol);
  if (stale.length) return { kind: 'quotes', symbols: stale.slice(0, BULK_SIZE) };
  if (due(market.mood?.date, market.moodCheckedAt)) return { kind: 'mood' };
  if (due(market.sectors?.date, market.sectorsCheckedAt)) return { kind: 'sectors' };

  const wanting = (test: (state: StockState) => boolean) => known.find(([, state]) => test(state))?.[0];
  const reload = wanting((s) => s.status === 'ready' && Boolean(s.reload));
  if (reload) return { kind: 'history', symbol: reload };
  const actions = wanting((s) => s.status === 'ready' && age(now, s.actionsAt) > 7 * DAY && age(now, s.actionsTriedAt) > 20 * HOUR);
  if (actions) return { kind: 'actions', symbol: actions };
  const loading = wanting((s) => s.status === 'loading' && age(now, s.triedAt) > 20 * HOUR)
    ?? wanting((s) => !s.status || (s.status === 'unsupported' && age(now, s.triedAt) > 30 * DAY));
  return loading ? { kind: 'history', symbol: loading } : null;
}

export function requestFor(task: Task, state: StockState, now: number): { tool: string; args: Record<string, unknown> } {
  const shift = (days: number) => indiaDate(now + days * DAY);
  switch (task.kind) {
    case 'quotes': return { tool: 'get_bulk_quote', args: { symbols: task.symbols } };
    case 'nifty': return { tool: 'get_index_history', args: { indexName: 'Nifty 50', months: 12, endDate: 'today' } };
    case 'mood': return { tool: 'get_market_mood', args: { date: 'today' } };
    case 'sectors': return { tool: 'get_index_snapshot', args: { date: 'today', filter: '' } };
    case 'actions': return { tool: 'get_corporate_actions', args: { symbol: task.symbol, fromDate: shift(-400), toDate: shift(60) } };
    case 'history': return { tool: 'get_stock_history', args: { symbol: task.symbol, months: 3, endDate: (state.status === 'loading' && state.nextEnd) || 'today' } };
  }
}

// ---------- Saving answers ----------

const isDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const price = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null);

const toDay = (row: Json): Day | null => {
  const high = price(row?.high), low = price(row?.low), close = price(row?.close);
  if (!isDate(row?.date) || high === null || low === null || close === null || low > close || close > high) return null;
  const day: Day = [row.date, high, low, close, Number(row.volume) || 0];
  if (price(row.pe) !== null) day.push(row.pe);
  return day;
};

const merge = (days: Day[], more: Day[]): Day[] =>
  [...new Map([...days, ...more].map((day) => [day[0], day])).values()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-KEEP_DAYS);

export function applyQuote(state: StockState, days: Day[], quote: Json, now: number): { state: StockState; days: Day[] } {
  const next: StockState = { ...state, checkedAt: new Date(now).toISOString() };
  const day = toDay(quote);
  const last = days.at(-1);
  if (!day || !last || day[0] <= last[0]) return { state: next, days };
  const before = price(quote.prev_close);
  // Follows on from our last close: a normal day. Anything else (a missed day, a split, a block deal) is looked up in full.
  if (before !== null && Math.abs(before / last[3] - 1) < 0.001 && Math.abs(day[3] / before - 1) < MAX_MOVE) {
    return { state: { ...next, lastDate: day[0] }, days: merge(days, [day]) };
  }
  // Once per trading day, because the normal row may simply be missing.
  if (state.reloadedFor !== day[0]) return { state: { ...next, reload: true, reloadedFor: day[0] }, days };
  return { state: next, days };
}

const CHUNKS = 4;

export function applyHistory(state: StockState, days: Day[], payload: Json, now: number): { state: StockState; days: Day[] } {
  const at = new Date(now).toISOString();
  const rows: Json[] = Array.isArray(payload?.data) ? payload.data : [];
  const found = rows.filter((row) => NORMAL_SERIES.has(row?.series)).map(toDay).filter((day): day is Day => day !== null);
  const merged = merge(days, found);
  const lastDate = merged.at(-1)?.[0];

  // A passing fault for this one stock: keep what we have and try again another day.
  if (payload?.error && !/not found/i.test(String(payload.error))) {
    return { state: state.status === 'ready' ? { ...state, reload: false } : { ...state, status: 'loading', triedAt: at }, days };
  }
  // Look the corporate actions up again: a split is the usual reason for a reload.
  if (state.status === 'ready') return { state: { ...state, reload: false, lastDate, actionsAt: undefined, actionsTriedAt: undefined }, days: merged };

  if (!found.length) {
    if (!merged.length) return { state: { status: 'unsupported', triedAt: at }, days: [] };
    // Nothing older: a recent listing.
    return { state: { status: 'ready', lastDate, checkedAt: at }, days: merged };
  }
  const chunksLeft = (state.status === 'loading' ? state.chunksLeft ?? CHUNKS : CHUNKS) - 1;
  if (chunksLeft > 0 && isDate(payload.next_end_date)) {
    return { state: { status: 'loading', chunksLeft, nextEnd: payload.next_end_date, lastDate }, days: merged };
  }
  return { state: { status: 'ready', lastDate, checkedAt: at }, days: merged };
}

export function applyActions(state: StockState, payload: Json, now: number): StockState {
  const at = new Date(now).toISOString();
  if (payload?.error || payload?.warning || !Array.isArray(payload?.actions)) return { ...state, actionsTriedAt: at };
  const actions: Action[] = payload.actions.filter((item: Json) => isDate(item?.exDate)).map((item: Json) => ({
    date: item.exDate,
    type: String(item.actionType ?? 'OTHER'),
    text: String(item.purpose ?? '').slice(0, 200),
    factor: price(item.adjustmentFactor) ?? 1,
  }));
  return { ...state, actions, actionsAt: at, actionsTriedAt: at };
}

export function niftyDays(payload: Json): Day[] {
  return merge([], (Array.isArray(payload?.data) ? payload.data : []).map(toDay).filter((day: Day | null): day is Day => day !== null));
}

// ---------- Figures people see ----------

const round = (value: number, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const yearBefore = (date: string) => `${Number(date.slice(0, 4)) - 1}${date.slice(4)}`.replace('-02-29', '-02-28');

/** Restates old prices as if past splits and bonuses had already happened. */
export function adjust(days: Day[], actions: Action[]): Day[] {
  return days.map(([date, high, low, close, volume]) => {
    const factor = actions.filter((action) => action.factor !== 1 && date < action.date && action.date <= days.at(-1)![0])
      .reduce((product, action) => product * action.factor, 1);
    return [date, high * factor, low * factor, close * factor, volume / factor];
  });
}

/** "Dividend ₹57 a share", "Bonus 1:1", "Split: 1 share became 5". */
export function describeAction({ type, text, factor }: Action): string {
  if (type === 'DIVIDEND') {
    const total = [...text.matchAll(/\bR[se]\.?\s*(\d+(?:\.\d+)?)/gi)].reduce((sum, match) => sum + Number(match[1]), 0);
    return total > 0 ? `Dividend ₹${round(total)} a share` : 'Dividend';
  }
  if (type === 'BONUS') return `Bonus ${/\d+\s*:\s*\d+/.exec(text)?.[0].replace(/\s/g, '') ?? ''}`.trim();
  const became = 1 / factor;
  if (type === 'SPLIT') return became > 1 && Math.abs(became - Math.round(became)) < 0.01 ? `Split: 1 share became ${Math.round(became)}` : 'Split';
  return text;
}

const RESHAPES = /demerger|de-merger|rights|scheme of arrangement|spin.?off|capital reduction|consolidation/i;

/** Null until enough is known; `unavailable` when the prices cannot be trusted. */
export function stockInsights(state: StockState, days: Day[], nifty: Day[]): Json | null {
  if (state.status === 'unsupported') return { unavailable: 'not-listed' };
  if (state.status !== 'ready' || !state.actionsAt || !days.length) return null;
  const lastDate = days.at(-1)![0];
  const yearAgo = yearBefore(lastDate);
  const actions = state.actions ?? [];
  const all = adjust(days, actions);
  const from = Math.max(0, all.findLastIndex((day) => day[0] <= yearAgo));
  const year = all.slice(from);
  for (let i = 1; i < year.length; i += 1) {
    if (Math.abs(year[i][3] / year[i - 1][3] - 1) > MAX_MOVE) return { unavailable: 'price-jump' };
  }

  const last = year.at(-1)!;
  const previous = year.at(-2);
  const average = (count: number) => (all.length >= count ? round(mean(all.slice(-count).map((day) => day[3]))) : undefined);
  const events = actions.filter((action) => action.type !== 'OTHER' && action.date >= yearAgo)
    .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8)
    .map((action) => ({ date: action.date, text: describeAction(action) }));
  const data: Json = {
    close: last[3],
    changePercent: previous && round((last[3] / previous[3] - 1) * 100),
    average50: average(50),
    average200: average(200),
    events,
    reshaped: actions.some((action) => action.type === 'OTHER' && RESHAPES.test(action.text) && action.date >= yearAgo && action.date <= lastDate) || undefined,
  };
  // Usual volume leaves out the latest day, which is the one being compared.
  const usual = all.slice(-31, -1).map((day) => day[4]);
  if (usual.length === 30 && mean(usual) > 0) data.volume = { latest: Math.round(last[4]), usual: Math.round(mean(usual)) };

  // A full year is needed (a holiday or two short is fine) before calling anything a 52-week figure.
  if (Date.parse(lastDate) - Date.parse(year[0][0]) >= 355 * DAY) {
    const inYear = year.filter((day) => day[0] >= yearAgo);
    const high = inYear.reduce((best, day) => (day[1] > best[1] ? day : best), inYear[0]);
    const low = inYear.reduce((best, day) => (day[2] < best[2] ? day : best), inYear[0]);
    data.range = { high: round(high[1]), highDate: high[0], low: round(low[2]), lowDate: low[0] };
    const niftyOn = (date: string) => nifty.find((day) => day[0] === date)?.[3];
    const start = year.find((day) => niftyOn(day[0]) !== undefined);
    const end = year.findLast((day) => niftyOn(day[0]) !== undefined);
    if (start && end && Date.parse(start[0]) - Date.parse(year[0][0]) <= 10 * DAY && Date.parse(lastDate) - Date.parse(end[0]) <= 5 * DAY) {
      const change = (now: number, then: number) => round((now / then - 1) * 100, 1);
      data.year = { from: start[0], to: end[0], stock: change(end[3], start[3]), nifty: change(niftyOn(end[0])!, niftyOn(start[0])!) };
    }
  }
  return data;
}

const SECTORS: Record<string, string> = {
  'nifty bank': 'Banks', 'nifty it': 'IT', 'nifty auto': 'Auto', 'nifty pharma': 'Pharma', 'nifty fmcg': 'Everyday goods',
  'nifty metal': 'Metals', 'nifty realty': 'Property', 'nifty energy': 'Energy', 'nifty media': 'Media', 'nifty infrastructure': 'Infrastructure',
};
const BENCHMARKS: Record<string, string> = { 'nifty 50': 'Nifty 50', 'nifty midcap 100': 'Midcap 100', 'nifty smallcap 100': 'Smallcap 100' };

export function readMood(payload: Json): Json | null {
  if (!isDate(payload?.date)) return null;
  const indices = Object.entries<Json>(payload.benchmarks ?? {}).flatMap(([name, value]) => {
    const label = BENCHMARKS[name.toLowerCase()];
    return label && price(value?.close) !== null && Number.isFinite(value.change_pct) ? [{ name: label, close: value.close, change: value.change_pct }] : [];
  });
  if (!indices.length) return null;
  const { up, down } = payload.stock_breadth ?? {};
  const vix = payload.india_vix;
  return {
    date: payload.date,
    indices,
    ...(Number.isInteger(up) && Number.isInteger(down) && { stocks: { up, down } }),
    ...(price(vix?.level) !== null && { vix: { level: vix.level, change: Number.isFinite(vix.change_1d_pct) ? vix.change_1d_pct : undefined } }),
  };
}

export function readSectors(payload: Json): Json | null {
  if (!isDate(payload?.date) || !Array.isArray(payload.indices)) return null;
  const list = payload.indices.flatMap((row: Json) => {
    const name = SECTORS[String(row?.indexName).toLowerCase()];
    return name && Number.isFinite(row.pctChange) ? [{ name, change: row.pctChange }] : [];
  }).sort((a: Json, b: Json) => b.change - a.change);
  return list.length ? { date: payload.date, list } : null;
}

/** Everything in the market view is for one day; parts from another day are left out. */
export function marketView(market: MarketState, nifty: Day[]): Json | null {
  if (!market.mood) return null;
  const { date } = market.mood;
  const ratios = nifty.filter((day) => day[5] && day[0] <= date && day[0] >= yearBefore(date));
  const pe = ratios.at(-1);
  return {
    ...market.mood,
    ...(market.sectors?.date === date && { sectors: market.sectors.list }),
    ...(pe?.[0] === date && ratios.length >= 200 && { pe: { now: pe[5], low: Math.min(...ratios.map((day) => day[5]!)), high: Math.max(...ratios.map((day) => day[5]!)) } }),
  };
}
