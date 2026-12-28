import { useMemo, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AmountField } from '@/components/ui/amount-field';
import { AnimatedFigure } from '@/components/ui/animated-figure';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import { projectGrowth } from '@/lib/growth';
import { calculatePayoffPlan } from '@/lib/payoffPlan';

type Calculator = 'sip' | 'stepup' | 'debt';

const calculatorTabs = [
  { id: 'sip', label: 'SIP' },
  { id: 'stepup', label: 'Step-up SIP' },
  { id: 'debt', label: 'Debt payoff' },
] as const;

const copy: Record<Calculator, { title: string; about: string; chart: string }> = {
  sip: { title: 'SIP calculator', about: 'What a fixed amount every month could grow to', chart: 'How it grows' },
  stepup: { title: 'Step-up SIP calculator', about: 'What happens when you raise the amount every year', chart: 'How it grows' },
  debt: { title: 'Debt payoff calculator', about: 'How long one debt takes to clear', chart: 'How the balance falls' },
};

const formatRupees = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const compactRupees = (value: number) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`;
const formatDuration = (months: number) => `${Math.floor(Math.round(months) / 12)}y ${Math.round(months) % 12}m`;
const years = (value: number) => `${value} ${value === 1 ? 'year' : 'years'}`;
const percent = (value: number) => `${value}%`;

const tooltipStyle = { background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius-card)', color: 'hsl(var(--popover-foreground))', fontFamily: 'var(--font-figure)', fontVariantNumeric: 'tabular-nums' as const };
const axisTick = { fill: 'hsl(var(--muted-foreground))', fontSize: 12 };
/** A figure that answers a slider moves quickly, so it keeps up with the hand. */
const QUICK = 260;

const Calculators = () => {
  const [active, setActive] = useState<Calculator>('sip');
  const [sip, setSip] = useState({ monthly: 5000, rate: 12, years: 5 });
  const [step, setStep] = useState({ monthly: 5000, stepUp: 10, rate: 12, years: 5 });
  const [debt, setDebt] = useState({ balance: 100000, rate: 15, payment: 5000 });
  const reduceMotion = useReducedMotion();

  const growth = useMemo(() => (active === 'stepup' ? projectGrowth(step) : projectGrowth(sip)), [active, sip, step]);
  const payoff = useMemo(() => calculatePayoffPlan([{
    id: 'calculator-debt', name: 'Debt payoff', balance: debt.balance, interestRate: debt.rate, minimumPayment: debt.payment,
  }], 0, 'avalanche'), [debt]);
  const isDebt = active === 'debt';

  const headline = isDebt
    ? payoff.paidOff ? 'Debt-free in' : 'This payment does not clear the debt'
    : `In ${years(active === 'sip' ? sip.years : step.years)}, this could be`;
  const total: ReactNode = isDebt
    ? payoff.paidOff && <AnimatedFigure key="debt" value={payoff.totalMonths} format={formatDuration} duration={QUICK} still />
    : <AnimatedFigure key={active} value={growth.futureValue} format={formatRupees} duration={QUICK} still />;

  return (
    <div className="min-h-dvh bg-background">
      <Header />

      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
        <div className="mb-8 flex flex-col gap-5 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl text-foreground sm:text-4xl">Financial calculators</h1>
            <p className="mt-3 text-base text-muted-foreground">Move a slider and watch the answer change.</p>
          </div>

          {/* Calculator choice: Dose segmented keys, 44px each, the current one in mint */}
          <div role="group" aria-label="Calculator" className="grid grid-cols-3 gap-1 rounded-[calc(var(--radius-input)+4px)] bg-muted p-1 sm:inline-grid">
            {calculatorTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active === tab.id}
                onClick={() => setActive(tab.id)}
                className={`h-11 min-w-11 whitespace-nowrap rounded-control px-3 text-sm transition-[background-color,color,transform] duration-short ease-dose active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-5 ${active === tab.id ? 'bg-signal-soft font-medium text-signal-on-soft' : 'text-muted-foreground hover:bg-background hover:text-foreground'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* On a phone the answer stays in view while the sliders below it move. The full results repeat it for everyone. */}
        <div aria-hidden="true" className="sticky top-16 z-20 -mx-4 mb-5 flex items-baseline justify-between gap-3 border-b border-border bg-background px-4 py-3 sm:-mx-6 sm:px-6 lg:hidden">
          <span className="text-sm text-muted-foreground">{headline}</span>
          <span className="shrink-0 font-figure text-xl font-medium text-foreground">{total}</span>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-14">
          <section aria-labelledby="calculator-title" className="rounded-card border border-border bg-card p-5 sm:p-6">
            <h2 id="calculator-title" className="text-xl text-foreground">{copy[active].title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{copy[active].about}</p>
            <div className="mt-5 space-y-3">
              {active === 'sip' && (
                <>
                  <AmountField id="sipAmount" label="Monthly investment (₹)" value={sip.monthly} onChange={(monthly) => setSip({ ...sip, monthly })} from={500} to={50000} step={500} min={1} max={10000000} problem="Enter ₹1 to ₹1 crore." say={formatRupees} />
                  <AmountField id="sipRate" label="Expected annual return (%)" value={sip.rate} onChange={(rate) => setSip({ ...sip, rate })} from={1} to={30} step={0.5} min={0} max={50} problem="Enter 0% to 50%." say={percent} />
                  <AmountField id="sipYears" label="Investment period (years)" value={sip.years} onChange={(value) => setSip({ ...sip, years: Math.round(value) })} from={1} to={30} step={1} max={50} problem="Enter 1 to 50 years." say={years} />
                </>
              )}
              {active === 'stepup' && (
                <>
                  <AmountField id="initialAmount" label="First monthly amount (₹)" value={step.monthly} onChange={(monthly) => setStep({ ...step, monthly })} from={500} to={50000} step={500} min={1} max={10000000} problem="Enter ₹1 to ₹1 crore." say={formatRupees} />
                  <AmountField id="stepUpRate" label="Raise it each year by (%)" value={step.stepUp} onChange={(stepUp) => setStep({ ...step, stepUp })} from={0} to={25} step={1} max={100} problem="Enter 0% to 100%." say={percent} />
                  <AmountField id="expectedReturn" label="Expected annual return (%)" value={step.rate} onChange={(rate) => setStep({ ...step, rate })} from={1} to={30} step={0.5} min={0} max={50} problem="Enter 0% to 50%." say={percent} />
                  <AmountField id="investmentYears" label="Investment period (years)" value={step.years} onChange={(value) => setStep({ ...step, years: Math.round(value) })} from={1} to={30} step={1} max={50} problem="Enter 1 to 50 years." say={years} />
                </>
              )}
              {isDebt && (
                <>
                  <AmountField id="principal" label="Amount you owe (₹)" value={debt.balance} onChange={(balance) => setDebt({ ...debt, balance })} from={5000} to={1000000} step={5000} min={1} max={1000000000} problem="Enter ₹1 or more." say={formatRupees} />
                  <AmountField id="interestRate" label="Interest rate (% a year)" value={debt.rate} onChange={(rate) => setDebt({ ...debt, rate })} from={0} to={48} step={0.5} max={100} problem="Enter 0% to 100%." say={percent} />
                  <AmountField id="monthlyPayment" label="Monthly payment (₹)" value={debt.payment} onChange={(payment) => setDebt({ ...debt, payment })} from={500} to={100000} step={500} min={1} max={1000000000} problem="Enter ₹1 or more." say={formatRupees} />
                </>
              )}
            </div>
          </section>

          <section aria-labelledby="results-title" className="min-w-0">
            <h2 id="results-title" className="font-body text-sm font-normal tracking-normal text-muted-foreground">{headline}</h2>
            {total && <p className="mt-2 whitespace-nowrap font-figure text-4xl font-medium leading-none text-foreground sm:text-5xl">{total}</p>}
            {isDebt && !payoff.paidOff && (
              <p role="status" className="mt-3 flex max-w-md items-start gap-2 rounded-control bg-secondary px-4 py-3 text-sm leading-6 text-foreground">
                <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>Increase the monthly payment to cover interest and reduce the balance.</span>
              </p>
            )}

            <dl className="mt-6 grid grid-cols-2 divide-x divide-border border-y border-border">
              {(isDebt
                ? [
                  { label: payoff.paidOff ? 'Total paid' : 'Paid so far', value: Math.round(payoff.totalPaid), swatch: 'border-t-2 border-dashed border-muted-foreground' },
                  { label: 'Interest you pay', value: Math.round(payoff.totalInterest) },
                ]
                : [
                  { label: 'You put in', value: growth.totalInvested, swatch: 'h-3 rounded-sm bg-[color-mix(in_oklab,var(--d-investments)_45%,var(--color-surface))]' },
                  { label: 'Growth', value: growth.growth, swatch: 'h-3 rounded-sm bg-data-investments' },
                ]
              ).map((stat, index) => (payoff.paidOff || !isDebt) && (
                <div key={stat.label} className={`min-w-0 py-4 ${index === 0 ? 'pr-4' : 'pl-4'}`}>
                  <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                    {stat.swatch && <span className={`w-3 shrink-0 ${stat.swatch}`} aria-hidden="true" />}
                    {stat.label}
                  </dt>
                  <dd className="mt-1 whitespace-nowrap font-figure text-lg font-medium text-foreground sm:text-xl"><AnimatedFigure value={stat.value} format={formatRupees} duration={QUICK} still /></dd>
                </div>
              ))}
            </dl>

            {(!isDebt || payoff.paidOff) && (
              <>
                <h3 id="chart-title" className="mt-8 text-lg text-foreground">{copy[active].chart}</h3>
                <div className="mt-4 h-72 sm:h-80" role="group" aria-label={isDebt
                  ? `Debt payoff chart. The balance starts at ${formatRupees(debt.balance)} and reaches ₹0 after ${payoff.totalMonths} months.`
                  : `Growth chart. After ${years(active === 'sip' ? sip.years : step.years)}, ${formatRupees(growth.totalInvested)} put in could be worth ${formatRupees(growth.futureValue)}.`}>
                  <ResponsiveContainer width="100%" height="100%">
                    {isDebt ? (
                      <ComposedChart data={payoff.schedule} accessibilityLayer margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                        <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tickFormatter={(month) => month === 0 ? 'Now' : month % 12 === 0 ? `${month / 12}y` : ''} interval={0} stroke="hsl(var(--border))" tick={axisTick} tickLine={false} />
                        <YAxis width={64} tickFormatter={compactRupees} axisLine={false} tickLine={false} tick={axisTick} />
                        <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(month) => month === 0 ? 'Today' : `Month ${month}`} contentStyle={tooltipStyle} />
                        <Area type="monotone" dataKey="remainingBalance" stroke="var(--d-debt)" fill="var(--d-debt)" fillOpacity={0.28} strokeWidth={2.5} name="Still owed" isAnimationActive={!reduceMotion} animationDuration={QUICK} />
                        <Line type="monotone" dataKey="totalPaid" stroke="hsl(var(--muted-foreground))" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Total paid" isAnimationActive={!reduceMotion} animationDuration={QUICK} />
                      </ComposedChart>
                    ) : (
                      <ComposedChart data={growth.points} accessibilityLayer margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                        <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="year" tickFormatter={(year) => year === 0 ? 'Now' : `${year}y`} minTickGap={16} stroke="hsl(var(--border))" tick={axisTick} tickLine={false} />
                        <YAxis width={64} tickFormatter={compactRupees} axisLine={false} tickLine={false} tick={axisTick} />
                        <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(year) => year === 0 ? 'Today' : `After ${years(Number(year))}`} contentStyle={tooltipStyle} />
                        <Area type="monotone" dataKey="invested" stackId="money" stroke="none" fill="var(--d-investments)" fillOpacity={0.45} name="You put in" isAnimationActive={!reduceMotion} animationDuration={QUICK} />
                        <Area type="monotone" dataKey="growth" stackId="money" stroke="none" fill="var(--d-investments)" fillOpacity={1} name="Growth" isAnimationActive={!reduceMotion} animationDuration={QUICK} />
                      </ComposedChart>
                    )}
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{isDebt
                  ? 'Interest accrued is compounded monthly for this estimate. Actual lender schedules may differ.'
                  : 'Investment returns are estimates and are not guaranteed.'}</p>
              </>
            )}
          </section>
        </div>
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default Calculators;
