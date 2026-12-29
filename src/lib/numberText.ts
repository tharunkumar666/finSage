/**
 * What a calculator box may hold while someone types: digits, and one decimal point where the field
 * takes fractions. No minus sign, no "e", no leading zeros ("000" becomes "0", "07" becomes "7").
 */
export function cleanNumberText(raw: string, allowDecimal: boolean, maxLength = 12, maxDecimals = Infinity): string {
  let text = raw.replace(allowDecimal ? /[^\d.]/g : /\D/g, '');
  if (allowDecimal) {
    const dot = text.indexOf('.');
    if (dot !== -1) text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, maxDecimals);
    if (text.startsWith('.')) text = `0${text}`;
  }
  text = text.replace(/^0+(?=\d)/, '');
  return text.slice(0, maxLength);
}

/**
 * The number a box settles on when someone leaves it: an empty or unreadable box goes back to the last
 * good value, and a number outside the range moves to the nearest end of it.
 */
export function settleNumber(text: string, lastGood: number, min: number, max: number, whole: boolean): number {
  const typed = Number(text);
  if (text.trim() === '' || !Number.isFinite(typed)) return lastGood;
  const clamped = Math.min(max, Math.max(min, typed));
  return whole ? Math.round(clamped) : clamped;
}
