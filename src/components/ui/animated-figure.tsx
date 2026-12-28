import { useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

// What each remembered figure last showed, so coming back to a page never replays it from zero.
const lastShown = new Map<string, number>();

interface AnimatedFigureProps {
  value: number;
  format: (value: number) => string;
  /** Counts up once per visit, then only from the last value to a new one. Include the person's id for their own money. */
  remember?: string;
  /** Milliseconds. Short for a figure that answers something the person just changed. */
  duration?: number;
  /** Appear at the value, and move only when it changes. */
  still?: boolean;
}

/** A figure that counts to its value. It always ends on exactly `format(value)`. Idea from Magic UI's number ticker. */
export function AnimatedFigure({ value, format, remember, duration = 700, still = false }: AnimatedFigureProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();
  const formatRef = useRef(format);
  formatRef.current = format;

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const from = shown.current ?? (remember ? lastShown.get(remember) : undefined) ?? (still ? value : 0);
    const finish = () => {
      element.textContent = formatRef.current(value);
      shown.current = value;
      if (remember) lastShown.set(remember, value);
    };
    if (reduceMotion || from === value || document.hidden || !Number.isFinite(value)) {
      finish();
      return;
    }
    let frame = 0;
    const started = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - started) / duration);
      if (progress === 1) {
        finish();
        return;
      }
      const current = from + (value - from) * (1 - (1 - progress) ** 4);
      shown.current = current;
      element.textContent = formatRef.current(current);
      frame = requestAnimationFrame(step);
    };
    element.textContent = formatRef.current(from);
    frame = requestAnimationFrame(step);
    // Animation frames stop in a hidden tab, so a timer makes sure the real figure is what remains.
    const settle = window.setTimeout(() => { cancelAnimationFrame(frame); finish(); }, duration + 100);
    return () => { cancelAnimationFrame(frame); window.clearTimeout(settle); };
  }, [value, remember, duration, still, reduceMotion]);

  return <span ref={ref}>{format(value)}</span>;
}
