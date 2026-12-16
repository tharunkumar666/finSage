// Shared figure formatting for the investment screens: INR in en-IN grouping,
// and signed deltas with a real minus sign so gains and losses never rely on colour alone.
// Gains and losses on screen go through <DeltaPill />; these helpers are for plain text.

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

/** A loss reads in the loss role, a gain stays in ink: the sign carries the meaning. Prefer <DeltaPill />. */
export function deltaTone(value: number) {
  return value < 0 ? 'text-loss' : 'text-foreground';
}

/** "14:32", for the saved stamp. */
export function clockTime(date: Date) {
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
}
