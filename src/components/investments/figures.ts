// Shared figure formatting for the investment screens: INR in en-IN grouping,
// and signed deltas with a real minus sign so gains and losses never rely on colour alone.

const MINUS = '−';

export function inr(value: number, fractionDigits = 2) {
  return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}`;
}

export function signedInr(value: number) {
  return `${value < 0 ? MINUS : '+'}${inr(Math.abs(value))}`;
}

export function signedPercent(value: number) {
  return `${value < 0 ? MINUS : '+'}${Math.abs(value).toFixed(2)}%`;
}

/** Loss reads in coral, a gain stays in ink: the sign carries the meaning. */
export function deltaTone(value: number) {
  return value < 0 ? 'text-destructive' : 'text-foreground';
}
