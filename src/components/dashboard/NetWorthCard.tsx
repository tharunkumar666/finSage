import { motion, useMotionValue, useReducedMotion, useTransform, animate } from 'framer-motion';
import { useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import type { Investment, Debt } from '@/types';

interface NetWorthCardProps {
  investments: Investment[];
  debts: Debt[];
}

const formatINR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const AnimatedNumber = ({ value }: { value: number }) => {
  const prefersReducedMotion = useReducedMotion();
  const motionValue = useMotionValue(0);
  const display = useTransform(motionValue, (v) =>
    formatINR.format(Math.round(v))
  );

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: prefersReducedMotion ? 0 : 1.2,
      ease: 'easeOut',
    });
    return controls.stop;
  }, [value, motionValue, prefersReducedMotion]);

  return <motion.span>{display}</motion.span>;
};

const NetWorthCard = ({ investments, debts }: NetWorthCardProps) => {
  const totalPortfolio = investments.reduce(
    (sum, inv) => sum + Number(inv.shares) * Number(inv.current_price),
    0
  );
  const totalDebt = debts.reduce((sum, d) => sum + Number(d.balance), 0);
  const netWorth = totalPortfolio - totalDebt;
  return (
    <Card className="h-full overflow-hidden rounded-xl border-0 bg-primary text-primary-foreground shadow-[0_18px_48px_-30px_hsl(var(--foreground)/.5)]">
      <CardContent className="grid gap-6 p-5 sm:p-7 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="mb-1 text-sm font-medium text-primary-foreground/75">Tracked net position</p>
          <p className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            <AnimatedNumber value={netWorth} />
          </p>
          <p className="mt-2 text-xs text-primary-foreground/75 sm:text-sm">Investments minus debt recorded in FinSage</p>
        </div>
        <div className="grid grid-cols-2 divide-x divide-primary-foreground/20 border-t border-primary-foreground/20 pt-4 md:min-w-[300px] md:border-l md:border-t-0 md:pl-6 md:pt-0">
          <div className="pr-4">
            <p className="text-xs text-primary-foreground/75">Investments</p>
            <p className="mt-1 break-words text-base font-semibold tabular-nums sm:text-lg">₹{totalPortfolio.toLocaleString('en-IN')}</p>
          </div>
          <div className="pl-4">
            <p className="text-xs text-primary-foreground/75">Debt</p>
            <p className="mt-1 break-words text-base font-semibold tabular-nums sm:text-lg">₹{totalDebt.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default NetWorthCard;
