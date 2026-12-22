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
