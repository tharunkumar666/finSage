/**
 * Buy and sell records for one holding, and the figures that come from them.
 *
 * Units leave in the order they came in (first in, first out). The database
 * keeps the holding's units and buy price in step with the same rules
 * (public.sync_holding_from_trades); tests/ledger.test.ts holds the shared cases.
 */

export type TradeSide = 'buy' | 'sell';

export interface Trade {
  id: string;
  investment_id: string;
  side: TradeSide;
  /** yyyy-mm-dd, the day the trade happened. */
  trade_date: string;
  units: number;
  price: number;
  /** Brokerage, taxes and other charges on this trade, in rupees. */
  charges: number;
  note?: string | null;
  /** When it was written down in FinSage. */
  created_at: string;
}

export interface Sale {
  tradeId: string;
  date: string;
  units: number;
  /** Money received after charges. */
  proceeds: number;
  /** What the sold units cost, charges on their buys included. */
  cost: number;
  profit: number;
  /** Profit on units held more than 12 months. */
  longTermProfit: number;
  /** Profit on units held 12 months or less. */
  shortTermProfit: number;
  /** How many of the sold units were held more than 12 months. */
  longTermUnits: number;
}

export interface LotLeft {
  date: string;
  units: number;
  /** Cost of one unit, charges included. */
  unitCost: number;
}

export interface Replay {
  units: number;
  /** What the units still held cost. */
  cost: number;
  /** Cost of one held unit, or null when nothing is held. */
  averagePrice: number | null;
  lots: LotLeft[];
  sales: Sale[];
  realisedProfit: number;
}

export class OversellError extends Error {
  readonly date: string;
  readonly held: number;
  readonly selling: number;
  constructor(date: string, held: number, selling: number) {
    super(`On ${date} you held ${trimUnits(held)} units, so you cannot sell ${trimUnits(selling)}.`);
    this.date = date;
    this.held = held;
    this.selling = selling;
  }
}

const EPS = 1e-7;

export function trimUnits(units: number): string {
  return Number(units.toFixed(6)).toString();
}

/** Trades in the order they count: by date, buys before sells on the same day, then as entered. */
export function tradeOrder(a: Trade, b: Trade): number {
  if (a.trade_date !== b.trade_date) return a.trade_date < b.trade_date ? -1 : 1;
  if (a.side !== b.side) return a.side === 'buy' ? -1 : 1;
  if (a.created_at !== b.created_at) return a.created_at < b.created_at ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** More than 12 calendar months between buying and selling. */
export function heldOverAYear(bought: string, sold: string): boolean {
  const [y, m, d] = bought.split('-').map(Number);
  // A year after 29 Feb is 28 Feb (or 1 Mar): take the last real day of that month.
  const lastDay = new Date(Date.UTC(y + 1, m, 0)).getUTCDate();
  const yearOn = `${y + 1}-${String(m).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
  return sold > yearOn;
}

/** Plays the trades through first in, first out. Throws OversellError if a sale is bigger than what was held. */
export function replayTrades(trades: Trade[]): Replay {
  const lots: LotLeft[] = [];
  const sales: Sale[] = [];
  let held = 0;

  for (const trade of [...trades].sort(tradeOrder)) {
    if (trade.side === 'buy') {
      lots.push({ date: trade.trade_date, units: trade.units, unitCost: (trade.units * trade.price + trade.charges) / trade.units });
      held += trade.units;
      continue;
    }
    if (trade.units > held + EPS) throw new OversellError(trade.trade_date, held, trade.units);

    let need = trade.units;
    let cost = 0;
    let longCost = 0;
    let longUnits = 0;
    while (need > EPS) {
      const lot = lots[0];
      const take = Math.min(need, lot.units);
      cost += take * lot.unitCost;
      if (heldOverAYear(lot.date, trade.trade_date)) { longCost += take * lot.unitCost; longUnits += take; }
      lot.units -= take;
      need -= take;
      if (lot.units <= EPS) lots.shift();
    }
    held -= trade.units;

    const proceeds = trade.units * trade.price - trade.charges;
    const unitProceeds = proceeds / trade.units;
    const longTermProfit = longUnits * unitProceeds - longCost;
    const profit = proceeds - cost;
    sales.push({ tradeId: trade.id, date: trade.trade_date, units: trade.units, proceeds, cost, profit, longTermProfit, shortTermProfit: profit - longTermProfit, longTermUnits: longUnits });
  }

  const units = lots.reduce((sum, lot) => sum + lot.units, 0);
  const cost = lots.reduce((sum, lot) => sum + lot.units * lot.unitCost, 0);
  return {
    units,
    cost,
    averagePrice: units > EPS ? cost / units : null,
    lots,
    sales,
    realisedProfit: sales.reduce((sum, sale) => sum + sale.profit, 0),
  };
}

export interface CashFlow {
  date: string;
  /** Money out is negative, money in is positive. */
  amount: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const yearsBetween = (from: string, to: string) => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS / 365;

/** Yearly rate that makes the flows add up to nothing (XIRR), or null if there is none. */
export function xirr(flows: CashFlow[]): number | null {
  if (flows.length < 2 || !flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) return null;
  const start = flows.reduce((min, f) => (f.date < min ? f.date : min), flows[0].date);
  const timed = flows.map((f) => ({ t: yearsBetween(start, f.date), amount: f.amount }));
  const value = (rate: number) => timed.reduce((sum, f) => sum + f.amount / Math.pow(1 + rate, f.t), 0);

  // The value falls as the rate rises, so halving the gap always finds the root once it is bracketed.
  let low = -0.9999;
  let high = 1;
  while (value(high) > 0 && high < 1e6) high *= 2;
  if (value(low) * value(high) > 0) return null;
  for (let i = 0; i < 200; i += 1) {
    const mid = (low + high) / 2;
    if (value(mid) > 0) low = mid; else high = mid;
    if (high - low < 1e-10) break;
  }
  return (low + high) / 2;
}

/** Money in and out for these trades, ending with what is held now, worth `currentValue` on `today`. */
export function tradeFlows(trades: Trade[], currentValue: number, today: string): CashFlow[] {
  const flows = trades.map((t) => ({
    date: t.trade_date,
    amount: t.side === 'buy' ? -(t.units * t.price + t.charges) : t.units * t.price - t.charges,
  }));
  if (currentValue > 0) flows.push({ date: today, amount: currentValue });
  return flows;
}

export interface Returns {
  /** Yearly return, only once the first trade is a year before the end (today, or the last trade if nothing is held). */
  yearly: number | null;
  /** Everything gained (held and sold) against everything put in. */
  overall: number | null;
  firstDate: string | null;
}

/** Returns across any set of trades, valued at `currentValue` today. */
export function returnsFor(trades: Trade[], currentValue: number, today: string): Returns {
  if (trades.length === 0) return { yearly: null, overall: null, firstDate: null };
  const flows = tradeFlows(trades, currentValue, today);
  const putIn = flows.filter((f) => f.amount < 0).reduce((sum, f) => sum - f.amount, 0);
  const back = flows.filter((f) => f.amount > 0).reduce((sum, f) => sum + f.amount, 0);
  const ordered = [...trades].sort(tradeOrder);
  const firstDate = ordered[0].trade_date;
  // Nothing held: the money stopped working at the last sale, so the clock stops there too.
  const end = currentValue > 0 ? today : ordered[ordered.length - 1].trade_date;
  return {
    yearly: yearsBetween(firstDate, end) >= 1 ? xirr(flows) : null,
    overall: putIn > 0 ? (back - putIn) / putIn : null,
    firstDate,
  };
}

/** India date a trade was written down, yyyy-mm-dd. */
export function enteredDay(trade: Pick<Trade, 'created_at'>): string {
  return new Date(Date.parse(trade.created_at) + (5 * 60 + 30) * 60 * 1000).toISOString().slice(0, 10);
}
