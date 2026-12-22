// Outbound research links for Indian listed stocks. Neither site offers a public API,
// so FinSage links to them instead of pulling their data.

export type IndiaStockLinks = { moneycontrol: string; sensibull: string | null };

/** Returns links for NSE (.NS) or BSE (.BO) symbols, or null for anything else. */
export function indiaStockLinks(symbol: string, isin?: string | null): IndiaStockLinks | null {
  const match = /^([A-Z0-9&-]+)\.(NS|BO)$/i.exec(symbol.trim());
  // Yahoo lists some mutual funds as 0P….BO; those are not listed shares.
  if (!match || /^0P/i.test(match[1])) return null;
  const ticker = match[1].toUpperCase();
  const onNse = match[2].toUpperCase() === 'NS';
  // An ISIN search lands on the exact company page; a ticker search lists matches.
  const query = isin && /^IN[A-Z0-9]{10}$/i.test(isin) ? isin.toUpperCase() : ticker;
  return {
    moneycontrol: `https://www.moneycontrol.com/stocks/cptmarket/compsearchnew.php?search_data=&cid=&mbsearch_str=&topsearch_type=1&search_str=${encodeURIComponent(query)}`,
    // Sensibull covers NSE F&O option chains only.
    sensibull: onNse ? `https://web.sensibull.com/option-chain?tradingsymbol=${encodeURIComponent(ticker)}` : null,
  };
}
