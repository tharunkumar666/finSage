// Indian mutual fund prices (NAV) from AMFI's official daily file. A fund is saved in FinSage
// as MF:<scheme code>; people pick it by name and never see the code.

const NAV_URL = 'https://portal.amfiindia.com/spages/NAVAll.txt';
const CACHE_MS = 60 * 60 * 1000;

/** isins: the plan's ISIN codes, which is how an exchange-traded fund on NSE is matched to its AMFI name. */
export interface Fund { code: string; name: string; nav: number; date: string; isins: string[] }

export function parseNavFile(text: string): Map<string, Fund> {
  const funds = new Map<string, Fund>();
  for (const line of text.split('\n')) {
    // code;isin;isin;scheme;plan;option;nav;date (older files put plan and option in the scheme name)
    const cells = line.trim().split(';').map((cell) => cell.trim());
    if (cells.length < 6 || !/^\d+$/.test(cells[0])) continue;
    const nav = Number(cells[cells.length - 2]);
    if (!Number.isFinite(nav) || nav <= 0) continue;
    const name = cells.slice(3, -2).filter((part) => part && part !== '-').join(' - ').replace(/\s+/g, ' ').slice(0, 100);
    const isins = [cells[1], cells[2]].filter((isin) => /^IN[A-Z0-9]{10}$/.test(isin ?? ''));
    funds.set(cells[0], { code: cells[0], name, nav, date: cells[cells.length - 1], isins });
  }
  return funds;
}

/** Every word must appear in the name. Direct and growth plans, the usual choice, come first. */
export function searchFunds(funds: Iterable<Fund>, query: string, limit = 8): Fund[] {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (words.join('').length < 3) return [];
  const rank = (name: string) => (/growth/.test(name) ? 0 : 2) + (/direct/.test(name) ? 0 : 1);
  return [...funds]
    .map((fund) => ({ fund, name: fund.name.toLowerCase() }))
    .filter(({ name }) => words.every((word) => name.includes(word)))
    .sort((a, b) => rank(a.name) - rank(b.name) || a.name.length - b.name.length || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(({ fund }) => fund);
}

let cached: { at: number; funds: Promise<Map<string, Fund>> } | null = null;

export function loadFunds(): Promise<Map<string, Fund>> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.funds;
  const funds = fetch(NAV_URL, { signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'Mozilla/5.0' } })
    .then(async (response) => {
      if (!response.ok) throw new Error(`AMFI returned ${response.status}`);
      const parsed = parseNavFile(await response.text());
      if (parsed.size < 1000) throw new Error('AMFI returned an incomplete file');
      return parsed;
    });
  const entry = { at: Date.now(), funds };
  cached = entry;
  // A failed download must not be remembered.
  funds.catch(() => { if (cached === entry) cached = null; });
  return funds;
}
