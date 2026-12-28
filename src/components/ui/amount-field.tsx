import { useEffect, useState } from 'react';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { cleanNumberText, settleNumber } from '@/lib/numberText';

interface AmountFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  /** The slider's range. */
  from: number;
  to: number;
  step: number;
  /** The widest range that can be typed. */
  min?: number;
  max: number;
  /** Shown when what is typed cannot be used. */
  problem: string;
  /** How a screen reader hears the slider, such as "₹5,000" or "5 years". */
  say: (value: number) => string;
  help?: string;
}

/**
 * A number to type or slide. `value` is always usable: while the box holds something that is not, the last good value stays.
 * Only digits (and a decimal point where the step has fractions) can be typed. Leaving the box settles it: empty goes
 * back to the last good value, and a number out of range moves to the nearest end, so no error is left behind.
 */
export function AmountField({ id, label, value, onChange, from, to, step, min = from, max, problem, say, help }: AmountFieldProps) {
  const [text, setText] = useState(String(value));
  const whole = Number.isInteger(step);
  const typed = Number(text);
  const usable = text.trim() !== '' && Number.isFinite(typed) && typed >= min && typed <= max;

  // Follow a change made elsewhere (the slider), without touching what is being typed.
  useEffect(() => {
    setText((current) => (Number(current) === value && current.trim() !== '' ? current : String(value)));
  }, [value]);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor={id} className="leading-snug text-foreground">{label}</Label>
        <Input
          id={id}
          type="text"
          inputMode={whole ? 'numeric' : 'decimal'}
          autoComplete="off"
          className="w-32 shrink-0 text-right font-figure"
          value={text}
          aria-invalid={!usable}
          aria-describedby={!usable || help ? `${id}-message` : undefined}
          onChange={(event) => {
            const cleaned = cleanNumberText(event.target.value, !whole);
            setText(cleaned);
            const next = Number(cleaned);
            if (cleaned !== '' && Number.isFinite(next) && next >= min && next <= max) onChange(next);
          }}
          onBlur={() => {
            const settled = settleNumber(text, value, min, max, whole);
            setText(String(settled));
            if (settled !== value) onChange(settled);
          }}
          onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
        />
      </div>
      <Slider
        aria-label={label}
        aria-valuetext={say(value)}
        min={from}
        max={to}
        step={step}
        value={[Math.min(to, Math.max(from, value))]}
        onValueChange={([next]) => { setText(String(next)); onChange(next); }}
      />
      {!usable
        ? <FieldError id={`${id}-message`} className="mb-2">{problem}</FieldError>
        : help && <p id={`${id}-message`} className="mb-2 text-sm leading-5 text-muted-foreground">{help}</p>}
    </div>
  );
}
