// Holdings keep the code their price source needs (TCS.NS, MF:122639). People see a plain name instead.

const EXCHANGES: Record<string, string> = {
  NS: 'NSE', BO: 'BSE', L: 'London', T: 'Tokyo', DE: 'Germany', F: 'Frankfurt', PA: 'Paris', AS: 'Amsterdam',
  MI: 'Milan', MC: 'Madrid', SW: 'Switzerland', ST: 'Stockholm', HK: 'Hong Kong', SS: 'Shanghai', SZ: 'Shenzhen',
  KS: 'Korea', TW: 'Taiwan', SI: 'Singapore', AX: 'Australia', TO: 'Toronto', SA: 'São Paulo', MX: 'Mexico',
  JO: 'Johannesburg', SR: 'Saudi Arabia', HM: 'Hamburg', SG: 'Stuttgart', MU: 'Munich', DU: 'Düsseldorf', BE: 'Berlin',
  VI: 'Vienna', BR: 'Brussels', LS: 'Lisbon', CO: 'Copenhagen', OL: 'Oslo', HE: 'Helsinki', IR: 'Ireland', KQ: 'Korea',
  TWO: 'Taiwan', NZ: 'New Zealand', V: 'Toronto', BK: 'Bangkok', JK: 'Jakarta', KL: 'Kuala Lumpur', TA: 'Tel Aviv', BA: 'Buenos Aires',
};
const MANUAL_PREFIX = 'OWN:';

export interface SymbolLabel { ticker: string; exchange: string | null }

/** "TCS.NS" is TCS on NSE; a fund or hand-added holding has no ticker worth showing. */
export function describeSymbol(symbol: string): SymbolLabel {
  if (/^MF:/i.test(symbol) || /^0P[0-9A-Z]+\.BO$/i.test(symbol)) return { ticker: '', exchange: 'Mutual fund' };
  if (symbol.startsWith(MANUAL_PREFIX)) return { ticker: '', exchange: 'Price kept by you' };
  const match = /^(.+)\.([A-Z]+)$/i.exec(symbol.trim());
  const exchange = match && EXCHANGES[match[2].toUpperCase()];
  if (match && exchange) return { ticker: match[1], exchange };
  // An exchange not named above still loses its code; a single letter is a share class (BRK.B).
  return { ticker: match && match[2].length > 1 ? match[1] : symbol, exchange: null };
}

/** One line for under a holding's name, such as "TCS · NSE". */
export const symbolLine = (symbol: string): string => {
  const { ticker, exchange } = describeSymbol(symbol);
  return [ticker, exchange].filter(Boolean).join(' · ');
};

/** Short label for charts: the ticker, or the name when there is no ticker. */
export const holdingLabel = (holding: { symbol: string; name: string }): string =>
  describeSymbol(holding.symbol).ticker || holding.name;

/** A code for something with no public price, which the price job leaves alone. */
export const manualSymbol = (name: string): string =>
  MANUAL_PREFIX + (name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 16) || 'ITEM');
