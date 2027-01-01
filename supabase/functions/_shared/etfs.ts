// Exchange-traded funds listed on NSE, from NSE's official ETF list (eq_etfseclist.csv).
// NSE names them with codes such as NIPINDETFGOLDBEES, so each one takes its proper name
// from AMFI's list through the ISIN both files carry: GOLDBEES becomes "Nippon India ETF Gold BeES".

export const NSE_ETF_URL = 'https://nsearchives.nseindia.com/content/equities/eq_etfseclist.csv';

export interface ListedEtf { symbol: string; name: string; isin: string | null }

export function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"' && quoted) { cell += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { cells.push(cell.trim()); cell = ''; }
    else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

const PLAN_PART = /^(direct|regular)( plan)?$|^(growth|idcw|dividend)( option)?$/i;

/** An ETF has a single plan, so AMFI's "- Direct Plan - Growth Option" parts only get in the way. */
export const etfName = (fundName: string) =>
  fundName.split(' - ').filter((part) => !PLAN_PART.test(part.trim())).join(' - ').trim() || fundName;

/** AMFI's scheme name for each ISIN, without the plan and option parts an ETF does not have. */
export function namesByIsin(funds: Iterable<{ name: string; isins: string[] }>): Map<string, string> {
  const names = new Map<string, string>();
  for (const fund of funds) for (const isin of fund.isins) if (!names.has(isin)) names.set(isin, etfName(fund.name));
  return names;
}

export function parseEtfList(text: string, names: Map<string, string>): ListedEtf[] {
  const rows = text.split(/\r?\n/).filter((line) => line.trim()).map(parseCsvRow);
  const headers = rows.shift()?.map((header) => header.replace(/\s+/g, '').toUpperCase()) ?? [];
  const symbolCol = headers.indexOf('SYMBOL');
  const isinCol = headers.indexOf('ISINNUMBER');
  const underlyingCol = headers.indexOf('UNDERLYINGASSET');
  if (symbolCol < 0 || isinCol < 0) throw new Error('Unexpected NSE ETF list format');
  return rows.flatMap((values) => {
    const symbol = values[symbolCol]?.trim().toUpperCase();
    if (!symbol || symbol.length > 20 || !/^[A-Z0-9&-]+$/.test(symbol)) return [];
    const isin = values[isinCol]?.trim() || null;
    // The one or two ETFs AMFI does not list yet still get a readable name.
    const underlying = values[underlyingCol]?.trim();
    const name = (isin && names.get(isin)) || (underlying ? `${underlying} ETF (${symbol})` : `${symbol} ETF`);
    return [{ symbol, name: name.slice(0, 100), isin }];
  });
}
