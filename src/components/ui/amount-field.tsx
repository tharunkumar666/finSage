import { useEffect, useState } from 'react';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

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

/** A number to type or slide. `value` is always usable: while the box holds something that is not, the last good value stays. */
export function AmountField({ id, label, value, onChange, from, to, step, min = from, max, problem, say, help }: AmountFieldProps) {
  const [text, setText] = useState(String(value));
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
          type="number"
          inputMode="decimal"
          className="w-32 shrink-0 text-right font-figure"
          value={text}
          aria-invalid={!usable}
          aria-describedby={!usable || help ? `${id}-message` : undefined}
          onChange={(event) => {
            setText(event.target.value);
            const next = Number(event.target.value);
            if (event.target.value.trim() !== '' && Number.isFinite(next) && next >= min && next <= max) onChange(next);
          }}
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
