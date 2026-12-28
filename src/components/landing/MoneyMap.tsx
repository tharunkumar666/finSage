import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Check, CreditCard, Target, Wallet } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { AnimatedFigure } from '@/components/ui/animated-figure';

// Made-up but consistent figures, the same for everyone. The debt is ₹42,000 at 36% with ₹4,000 a month:
// calculatePayoffPlan clears it in 13 months, or 10 with ₹1,000 extra. The goal is ₹40,000 of ₹1,00,000.
const months = (value: number) => { const all = Math.round(value); return all >= 12 ? `${Math.floor(all / 12)}y ${all % 12}m` : `${all}m`; };
const percent = (value: number) => `${Math.round(value)}%`;
const DEBT_STEP = '₹1,000 extra on your card clears it 3 months sooner.';
const parts = [
  { id: 'investments', icon: Wallet, title: 'Investments', detail: 'worth today', next: 'Your largest holding is 26% of the total.' },
  { id: 'goals', icon: Target, title: 'Goals', detail: 'emergency fund', next: '₹10,000 a month gets you there in 6 months.' },
  { id: 'debt', icon: CreditCard, title: 'Debt', detail: 'until it’s clear', next: DEBT_STEP },
] as const;
const holdings = [1, 0.78, 0.75, 0.48, 0.35, 0.24, 0.2];
/** What the label prints at each step of the pinned run. */
const printed: Record<number, { small: string; text: string }> = {
  2: { small: 'Pay the highest rate first', text: DEBT_STEP },
  3: { small: 'One month later', text: '₹10,000 saved. You’re halfway to your emergency fund.' },
};
const lines = ['M300 0 C300 34 100 30 100 64', 'M300 0 V64', 'M300 0 C300 34 500 30 500 64'];
const TOUR_START = 1100;
const TOUR_STEP = 1300;

interface MoneyMapProps {
  /** The pinned run: 1 the parts, 2 joined to one label, 3 the label in hand. */
  step?: number;
  /** Turns the tray three-quarter on the paper and lets it follow the pointer (first screen, capable devices only). */
  tilted?: boolean;
  /** The first screen: assembles once, shows each part in turn, then answers to the reader. */
  interactive?: boolean;
}

// The signature: three plastic compartments (investments, goals, debt) joined by dashed lines to one pharmacy label naming the next step.
const MoneyMap = ({ step, tilted = false, interactive = false }: MoneyMapProps) => {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const [touring, setTouring] = useState(false);
  const mapRef = useRef<HTMLElement>(null);
  const met = useRef(false);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const linesRef = useRef<SVGSVGElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const rotateX = useSpring(useMotionValue(20), { stiffness: 120, damping: 20 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 120, damping: 20 });

  // Starts when most of the map is on screen: on a phone it sits below the first view.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !interactive || reduceMotion) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!met.current) setTouring(true);
    }, { threshold: 0.7 });
    observer.observe(map);
    return () => observer.disconnect();
  }, [interactive, reduceMotion]);

  // One pass through the three parts, about four seconds, then it rests. Any choice by the reader ends it.
  useEffect(() => {
    if (!touring) return;
    const timers = [0, 1, 2, null].map((part, index) =>
      window.setTimeout(() => { setActive(part); if (part === null) setTouring(false); }, TOUR_START + index * TOUR_STEP));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [touring]);

  // A dot runs up the dashed line from the chosen part to the label. The drawing stretches, so the path is measured on screen.
  useEffect(() => {
    const path = active === null ? null : pathRefs.current[active];
    const box = linesRef.current;
    const dot = dotRef.current;
    if (!path || !box || !dot || reduceMotion || typeof dot.animate !== 'function') return;
    const { width, height } = box.getBoundingClientRect();
    const length = path.getTotalLength();
    const frames = Array.from({ length: 13 }, (_, index) => {
      const point = path.getPointAtLength(length * (1 - index / 12));
      return {
        transform: `translate(${(point.x / 600) * width}px, ${(point.y / 64) * height}px)`,
        opacity: index === 0 || index === 12 ? 0 : 1,
      };
    });
    const run = dot.animate(frames, { duration: 520, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });
    return () => run.cancel();
  }, [active, reduceMotion]);

  const choose = (part: number | null) => { met.current = true; setTouring(false); setActive(part); };
  const follow = (event: PointerEvent<HTMLElement>) => {
    if (!tilted || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    rotateY.set(((event.clientX - box.left) / box.width - 0.5) * 10);
    rotateX.set(20 - ((event.clientY - box.top) / box.height - 0.5) * 8);
  };
  const settle = () => { rotateX.set(20); rotateY.set(0); };

  const chosen = active === null ? null : parts[active];
  const label = chosen ? { small: chosen.title, text: chosen.next } : (step && printed[step]) || { small: 'One next step', text: DEBT_STEP };
  const saved = step === 3 ? 50 : 40;
  const left = step && step >= 2 ? 10 : 13;
  const figures = {
    investments: <><strong className="lp-cell__figure">₹1.87L</strong><span className="lp-cell__bars" aria-hidden="true">{holdings.map((height, index) => <i key={index} style={{ transform: `scaleY(${height})` }} />)}</span></>,
    goals: <><strong className="lp-cell__figure"><AnimatedFigure value={saved} format={percent} duration={420} still /></strong><span className="lp-cell__track" aria-hidden="true"><i style={{ transform: `scaleX(${saved / 100})` }} /></span></>,
    debt: <><strong className="lp-cell__figure"><AnimatedFigure value={left} format={months} duration={420} still /></strong><span className="lp-cell__track" aria-hidden="true"><i style={{ transform: `scaleX(${left / 13})` }} /></span></>,
  };

  return (
    <figure
      ref={mapRef}
      aria-label="Example money map"
      className="lp-map"
      data-step={step}
      data-tilted={tilted ? 'true' : undefined}
      data-assemble={interactive ? 'true' : undefined}
      onPointerMove={interactive ? follow : undefined}
      onPointerLeave={interactive ? settle : undefined}
    >
      <div className="lp-label dose-label">
        <div className="lp-label__head">
          <span><strong>Your money map</strong>Three parts of one plan</span>
        </div>
        <div className="lp-label__next" aria-live={chosen && !touring ? 'polite' : undefined}>
          <div key={label.small} className="lp-label__swap">
            <small>{label.small}</small>
            <p>{label.text}</p>
          </div>
        </div>
        <div className="lp-label__stub dose-label__stub">
          <em><Check className="h-4 w-4" aria-hidden="true" /> Your plan, your pace</em>
        </div>
      </div>
      <div className="lp-map__join" aria-hidden="true">
        <svg ref={linesRef} className="lp-map__lines" viewBox="0 0 600 64" preserveAspectRatio="none">
          {lines.map((line, index) => (
            <path key={line} d={line} ref={(element) => { pathRefs.current[index] = element; }} data-active={active === index || undefined} />
          ))}
        </svg>
        {interactive && <span ref={dotRef} className="lp-map__dot" />}
      </div>
      <motion.ul className="lp-map__tray" style={tilted ? { rotateX, rotateY } : undefined}>
        {parts.map(({ id, icon: Icon, title, detail }, index) => {
          const content = (
            <>
              <span className="lp-cell__name"><Icon className="h-5 w-5" aria-hidden="true" />{title}</span>
              <span className="lp-cell__data">{figures[id]}<span className="lp-cell__detail">{detail}</span></span>
            </>
          );
          const className = `lp-cell dose-plastic dose-plastic--${id}`;
          return (
            <li key={id} className="lp-map__part">
              {interactive ? (
                <button
                  type="button"
                  className={className}
                  aria-pressed={active === index && !touring}
                  data-active={active === index || undefined}
                  onClick={() => choose(active === index && !touring ? null : index)}
                >
                  {content}
                </button>
              ) : <div className={className}>{content}</div>}
            </li>
          );
        })}
      </motion.ul>
      <figcaption className="lp-map__caption">
        <span>Built for real-life decisions</span>
        <span>India + world market context</span>
      </figcaption>
    </figure>
  );
};

export default MoneyMap;
