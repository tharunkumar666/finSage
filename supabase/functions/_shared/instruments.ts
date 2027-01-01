export interface Instrument { symbol: string; name: string; exchange: string; type: 'Stock' | 'ETF' | 'Mutual fund' }
interface YahooQuote { symbol?: string; longname?: string; shortname?: string; exchDisp?: string; quoteType?: string }

const TYPES: Record<string, Instrument['type']> = { EQUITY: 'Stock', ETF: 'ETF', MUTUALFUND: 'Mutual fund' };

/** Stocks, ETFs and funds only. A company on both Indian exchanges is listed once, on NSE. */
export function pickInstruments(quotes: YahooQuote[], limit = 7): Instrument[] {
  const found = quotes.flatMap((quote): Instrument[] => {
    const type = TYPES[quote.quoteType ?? ''];
    if (!type || !quote.symbol || quote.symbol.length > 20) return [];
    return [{
      symbol: quote.symbol,
      name: (quote.longname || quote.shortname || quote.symbol).slice(0, 100),
      exchange: quote.exchDisp === 'Bombay' ? 'BSE' : quote.exchDisp ?? '',
      type,
    }];
  });
  const onNse = new Set(found.filter((item) => item.symbol.endsWith('.NS')).map((item) => item.symbol.slice(0, -3)));
  const indian = (item: Instrument) => /\.(NS|BO)$/.test(item.symbol) ? 0 : 1;
  return found
    .filter((item) => !(item.symbol.endsWith('.BO') && onNse.has(item.symbol.slice(0, -3))))
    .sort((a, b) => indian(a) - indian(b))
    .slice(0, limit);
}

/** kind is 'ETF' for NSE's ETF list; rows saved before ETFs were added carry no kind and are shares. */
/** The NSE or BSE symbol without its .NS/.BO ending, or null for a foreign listing. */
export const indianBase = (symbol: string) => /\.(NS|BO)$/.test(symbol) ? symbol.slice(0, -3) : null;

/**
 * Yahoo calls some Indian ETFs shares and keeps old names ("Reliance ETF Gold BeES"). An ETF that is in
 * our own NSE list is shown as that listing instead: our name, NSE, ETF. Each one is listed once.
 */
export function preferListedEtfs(found: Instrument[], etfNames: Map<string, string>): Instrument[] {
  const seen = new Set<string>();
  return found.flatMap((item) => {
    const base = indianBase(item.symbol);
    const name = base === null ? undefined : etfNames.get(base);
    const shown: Instrument = name === undefined ? item : { symbol: `${base}.NS`, name, exchange: 'NSE', type: 'ETF' };
    if (seen.has(shown.symbol)) return [];
    seen.add(shown.symbol);
    return [shown];
  });
}

export interface ListedStock { quote_symbol: string; company_name: string; exchange: string; kind?: string | null }

/** Indian listings are matched without their .NS/.BO ending; foreign symbols as they are, so US "TCS" stays apart from Tata's. */
const key = (symbol: string) => /\.(NS|BO)$/.test(symbol) ? `IN:${symbol.slice(0, -3)}` : symbol;

/**
 * Indian shares and NSE ETFs from our own copy of the exchange lists come first (at most four, so ETFs and foreign
 * shares from Yahoo still have room). Yahoo results add what our list doesn't hold; the same company is
 * shown once whichever exchange suffix it carries. Either source alone is enough to answer.
 */
export function mergeInstruments(listed: ListedStock[], yahoo: Instrument[], limit = 7): Instrument[] {
  const local: Instrument[] = listed.slice(0, 4).map((stock) => ({
    symbol: stock.quote_symbol, name: stock.company_name.slice(0, 100), exchange: stock.exchange, type: stock.kind === 'ETF' ? 'ETF' : 'Stock',
  }));
  const seen = new Set(local.map((item) => key(item.symbol)));
  const extra = yahoo.filter((item) => {
    if (seen.has(key(item.symbol))) return false;
    seen.add(key(item.symbol));
    return true;
  });
  return [...local, ...extra].slice(0, limit);
}
