import { useState } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Area, CartesianGrid, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import { calculatePayoffPlan, type PayoffPoint } from '@/lib/payoffPlan';

interface SIPData {
  monthlyAmount: number;
  rate: number;
  years: number;
}

interface StepUpSIPData {
  initialAmount: number;
  stepUpRate: number;
  rate: number;
  years: number;
}

interface DebtData {
  principal: number;
  rate: number;
  monthlyPayment: number;
}

interface SIPResult {
  futureValue: number;
  totalInvested: number;
  returns: number;
}

interface StepUpSIPResult {
  futureValue: number;
  totalInvested: number;
  returns: number;
}

interface DebtResult {
  years: number;
  months: number;
  totalMonths: number;
  totalPayment: number;
  totalInterest: number;
  paidOff: boolean;
  projectionLimitReached: boolean;
  schedule: PayoffPoint[];
}

const Calculators = () => {
  const [activeCalculator, setActiveCalculator] = useState<'sip' | 'stepup' | 'debt'>('sip');
  const [sipData, setSipData] = useState<SIPData>({ monthlyAmount: 5000, rate: 12, years: 5 });
  const [stepUpData, setStepUpData] = useState<StepUpSIPData>({ initialAmount: 5000, stepUpRate: 10, rate: 12, years: 5 });
  const [debtData, setDebtData] = useState<DebtData>({ principal: 100000, rate: 15, monthlyPayment: 5000 });
  const [sipResult, setSipResult] = useState<SIPResult>({ futureValue: 0, totalInvested: 0, returns: 0 });
  const [stepUpResult, setStepUpResult] = useState<StepUpSIPResult>({ futureValue: 0, totalInvested: 0, returns: 0 });
  const [debtResult, setDebtResult] = useState<DebtResult>({ years: 0, months: 0, totalMonths: 0, totalPayment: 0, totalInterest: 0, paidOff: false, projectionLimitReached: false, schedule: [] });
  const [debtInputError, setDebtInputError] = useState<string | null>(null);
  const [sipCalculated, setSipCalculated] = useState(false);
  const [stepUpCalculated, setStepUpCalculated] = useState(false);
  const [debtCalculated, setDebtCalculated] = useState(false);

  const calculateSIP = () => {
    const monthlyRate = sipData.rate / 12 / 100;
    const months = sipData.years * 12;
    const futureValue = monthlyRate === 0
      ? sipData.monthlyAmount * months
      : sipData.monthlyAmount * (((1 + monthlyRate) ** months - 1) / monthlyRate);
    const totalInvested = sipData.monthlyAmount * months;
    const returns = futureValue - totalInvested;

    setSipResult({
      futureValue: parseFloat(futureValue.toFixed(0)),
      totalInvested: parseFloat(totalInvested.toFixed(0)),
      returns: parseFloat(returns.toFixed(0)),
    });
  };

  const calculateStepUpSIP = () => {
    let futureValue = 0;
    let totalInvested = 0;
    let monthlyInvestment = stepUpData.initialAmount;
    const monthlyRate = stepUpData.rate / 12 / 100;

    for (let year = 1; year <= stepUpData.years; year++) {
      for (let month = 1; month <= 12; month++) {
        futureValue += monthlyInvestment;
        totalInvested += monthlyInvestment;
        futureValue *= (1 + monthlyRate);
      }
      monthlyInvestment *= (1 + stepUpData.stepUpRate / 100);
    }

    const returns = futureValue - totalInvested;

    setStepUpResult({
      futureValue: parseFloat(futureValue.toFixed(0)),
      totalInvested: parseFloat(totalInvested.toFixed(0)),
      returns: parseFloat(returns.toFixed(0)),
    });
  };

  const updateDebtData = (updates: Partial<DebtData>) => {
    setDebtData((current) => ({ ...current, ...updates }));
    setDebtCalculated(false);
    setDebtInputError(null);
  };

  const calculateDebtPayoff = () => {
    if (debtData.principal <= 0 || debtData.monthlyPayment <= 0 || debtData.rate < 0 || debtData.rate > 100) {
      setDebtCalculated(false);
      setDebtInputError('Enter a positive balance and payment, with an annual rate from 0% to 100%.');
      return;
    }
    setDebtInputError(null);
    const result = calculatePayoffPlan([{
      id: 'calculator-debt',
      name: 'Debt payoff',
      balance: debtData.principal,
      interestRate: debtData.rate,
      minimumPayment: debtData.monthlyPayment,
    }], 0, 'avalanche');
    setDebtResult({
      years: Math.floor(result.totalMonths / 12),
      months: result.totalMonths % 12,
      totalMonths: result.totalMonths,
      totalPayment: Math.round(result.totalPaid),
      totalInterest: Math.round(result.totalInterest),
      paidOff: result.paidOff,
      projectionLimitReached: result.projectionLimitReached,
      schedule: result.schedule,
    });
    setDebtCalculated(true);
  };

  const handleCalculate = () => {
    if (activeCalculator === 'sip') {
      calculateSIP();
      setSipCalculated(true);
    } else if (activeCalculator === 'stepup') {
      calculateStepUpSIP();
      setStepUpCalculated(true);
    } else {
      calculateDebtPayoff();
    }
  };

  const resultCalculated = activeCalculator === 'sip'
    ? sipCalculated
    : activeCalculator === 'stepup'
      ? stepUpCalculated
      : debtCalculated;

  const generateSIPChartData = () => {
    const chartData = [];
    let invested = 0;
    let value = 0;
    const monthlyRate = sipData.rate / 12 / 100;

    for (let year = 1; year <= sipData.years; year++) {
      for (let month = 1; month <= 12; month++) {
        invested += sipData.monthlyAmount;
        value += sipData.monthlyAmount;
        value *= (1 + monthlyRate);
      }
      chartData.push({
        year: year,
        invested: parseFloat(invested.toFixed(0)),
        value: parseFloat(value.toFixed(0)),
      });
    }
    return chartData;
  };

  const formatRupees = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const reduceMotion = useReducedMotion();
  const formShake = useAnimationControls();
  /* Display-only mirror of the check in calculateDebtPayoff, used to mark the failing fields and shake once. */
  const debtFieldInvalid = {
    principal: debtData.principal <= 0,
    rate: debtData.rate < 0 || debtData.rate > 100,
    monthlyPayment: debtData.monthlyPayment <= 0,
  };
  const debtHasInvalid = debtFieldInvalid.principal || debtFieldInvalid.rate || debtFieldInvalid.monthlyPayment;
  const onCalculate = () => {
    if (activeCalculator === 'debt' && debtHasInvalid && !reduceMotion) {
      void formShake.start({ x: [0, -6, 6, -3, 0], transition: { duration: 0.12, ease: 'linear' } });
    }
    handleCalculate();
  };

  const calculatorTabs = [
    { id: 'sip', label: 'SIP' },
    { id: 'stepup', label: 'Step-up SIP' },
    { id: 'debt', label: 'Debt payoff' },
  ] as const;

  const fieldClass = 'h-10 tabular-nums focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-[0.55] aria-[invalid=true]:border-destructive';
  const chartTooltipStyle = { background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, color: 'hsl(var(--popover-foreground))', fontVariantNumeric: 'tabular-nums' as const };
  const axisTick = { fill: 'hsl(var(--muted-foreground))', fontSize: 12 };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-16">
        <div className="mb-7 flex flex-col gap-5 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">Financial calculators</h1>
            <p className="mt-2 text-sm text-muted-foreground">Plan your investments and debt repayment strategies</p>
          </div>

          {/* Calculator choice */}
          <div role="group" aria-label="Calculator" className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1 sm:inline-grid">
            {calculatorTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={activeCalculator === tab.id}
                onClick={() => setActiveCalculator(tab.id)}
                className={`h-10 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-[color,background-color,transform] duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55] ${activeCalculator === tab.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-12">
          {/* Input Section */}
          <section aria-labelledby="calculator-title" className="rounded-xl border border-border p-5">
            <h2 id="calculator-title" className="text-lg font-semibold text-foreground">
              {activeCalculator === 'sip' && 'SIP calculator'}
              {activeCalculator === 'stepup' && 'Step-up SIP calculator'}
              {activeCalculator === 'debt' && 'Debt payoff calculator'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {activeCalculator === 'sip' && 'Calculate returns from systematic investment plans'}
              {activeCalculator === 'stepup' && 'Plan increasing SIP amounts over time'}
              {activeCalculator === 'debt' && 'Calculate time to pay off your debts'}
            </p>
            <motion.div animate={formShake} className="mt-5 space-y-4">
              {activeCalculator === 'sip' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="sipAmount" className="text-foreground">Monthly investment (₹)</Label>
                    <Input
                      id="sipAmount"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      value={sipData.monthlyAmount}
                      onChange={(e) => { setSipData({...sipData, monthlyAmount: parseInt(e.target.value) || 0}); setSipCalculated(false); }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sipRate" className="text-foreground">Expected annual return (%)</Label>
                    <Input
                      id="sipRate"
                      type="number"
                      inputMode="decimal"
                      className={fieldClass}
                      value={sipData.rate}
                      onChange={(e) => { setSipData({...sipData, rate: parseFloat(e.target.value) || 0}); setSipCalculated(false); }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sipYears" className="text-foreground">Investment period (years)</Label>
                    <Input
                      id="sipYears"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      value={sipData.years}
                      onChange={(e) => { setSipData({...sipData, years: parseInt(e.target.value) || 0}); setSipCalculated(false); }}
                    />
                  </div>
                </>
              )}

              {activeCalculator === 'stepup' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="initialAmount" className="text-foreground">Initial monthly amount (₹)</Label>
                    <Input
                      id="initialAmount"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      value={stepUpData.initialAmount}
                      onChange={(e) => { setStepUpData({...stepUpData, initialAmount: parseInt(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stepUpRate" className="text-foreground">Annual step-up rate (%)</Label>
                    <Input
                      id="stepUpRate"
                      type="number"
                      inputMode="decimal"
                      className={fieldClass}
                      value={stepUpData.stepUpRate}
                      onChange={(e) => { setStepUpData({...stepUpData, stepUpRate: parseFloat(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="expectedReturn" className="text-foreground">Expected annual return (%)</Label>
                    <Input
                      id="expectedReturn"
                      type="number"
                      inputMode="decimal"
                      className={fieldClass}
                      value={stepUpData.rate}
                      onChange={(e) => { setStepUpData({...stepUpData, rate: parseFloat(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="investmentYears" className="text-foreground">Investment period (years)</Label>
                    <Input
                      id="investmentYears"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      value={stepUpData.years}
                      onChange={(e) => { setStepUpData({...stepUpData, years: parseInt(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                </>
              )}

              {activeCalculator === 'debt' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="principal" className="text-foreground">Outstanding amount (₹)</Label>
                    <Input
                      id="principal"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      className={fieldClass}
                      aria-invalid={Boolean(debtInputError) && debtFieldInvalid.principal}
                      aria-describedby="debt-input-error"
                      value={debtData.principal}
                      onChange={(e) => updateDebtData({ principal: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="interestRate" className="text-foreground">Interest rate (% per annum)</Label>
                    <Input
                      id="interestRate"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="100"
                      step="0.1"
                      className={fieldClass}
                      aria-invalid={Boolean(debtInputError) && debtFieldInvalid.rate}
                      aria-describedby="debt-input-error"
                      value={debtData.rate}
                      onChange={(e) => updateDebtData({ rate: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="monthlyPayment" className="text-foreground">Monthly payment (₹)</Label>
                    <Input
                      id="monthlyPayment"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      className={fieldClass}
                      aria-invalid={Boolean(debtInputError) && debtFieldInvalid.monthlyPayment}
                      aria-describedby="debt-input-error"
                      value={debtData.monthlyPayment}
                      onChange={(e) => updateDebtData({ monthlyPayment: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </>
              )}

              <Button type="button" onClick={onCalculate} className="mt-2 w-full transition-[color,background-color,transform] duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]">
                Calculate
              </Button>
              {activeCalculator === 'debt' && (
                <div id="debt-input-error" className="min-h-5 text-sm leading-5">
                  {debtInputError && <p role="alert" className="text-destructive">{debtInputError}</p>}
                </div>
              )}
            </motion.div>
          </section>

          {/* Results Section */}
          <section aria-labelledby="results-title">
            <h2 id="results-title" className="text-lg font-semibold text-foreground">Results</h2>
            <p className="mt-1 text-sm text-muted-foreground">Your calculation results</p>
            <div className="mt-5">
              {activeCalculator === 'sip' && (sipCalculated ? (
                <ResultFigures
                  headline="Maturity amount"
                  value={formatRupees(sipResult.futureValue)}
                  stats={[
                    { label: 'Total invested', value: formatRupees(sipResult.totalInvested) },
                    { label: 'Total returns', value: formatRupees(sipResult.returns) },
                  ]}
                />
              ) : <p className="max-w-md text-sm leading-6 text-muted-foreground">Enter your monthly amount, expected return, and time horizon, then calculate an estimate.</p>)}

              {activeCalculator === 'stepup' && (stepUpCalculated ? (
                <ResultFigures
                  headline="Maturity amount"
                  value={formatRupees(stepUpResult.futureValue)}
                  stats={[
                    { label: 'Total invested', value: formatRupees(stepUpResult.totalInvested) },
                    { label: 'Total returns', value: formatRupees(stepUpResult.returns) },
                  ]}
                />
              ) : <p className="max-w-md text-sm leading-6 text-muted-foreground">Set an initial contribution, annual increase, return estimate, and time horizon.</p>)}

              {activeCalculator === 'debt' && (
                debtCalculated ? (
                  <div>
                    <p className="text-sm text-muted-foreground">{debtResult.paidOff ? 'Debt-free in' : debtResult.projectionLimitReached ? 'Not paid off within the projection' : 'Payment does not reduce the balance'}</p>
                    {debtResult.paidOff && <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] tabular-nums text-foreground">{debtResult.years}y {debtResult.months}m</p>}
                    {!debtResult.paidOff && <p className="mt-2 max-w-md border-l-2 border-destructive pl-4 text-sm leading-6 text-foreground">{debtResult.projectionLimitReached ? 'Amounts below are partial estimates across the projection period.' : 'Increase the monthly payment to cover interest and reduce the balance.'}</p>}
                    <dl className="mt-5 grid grid-cols-2 divide-x divide-border border-y border-border">
                      <div className="py-4 pr-4">
                        <dt className="text-sm text-muted-foreground">{debtResult.paidOff ? 'Total paid' : 'Paid so far'}</dt>
                        <dd className="mt-1 font-display text-xl font-semibold tabular-nums text-foreground">{formatRupees(debtResult.totalPayment)}</dd>
                      </div>
                      <div className="py-4 pl-4">
                        <dt className="text-sm text-muted-foreground">Interest accrued</dt>
                        <dd className="mt-1 font-display text-xl font-semibold tabular-nums text-foreground">{formatRupees(debtResult.totalInterest)}</dd>
                      </div>
                    </dl>
                  </div>
                ) : <p className="max-w-md text-sm leading-6 text-muted-foreground">Enter your balance, interest rate, and monthly payment, then calculate to see your payoff estimate.</p>
              )}
            </div>
          </section>
        </div>

        {/* Chart Section */}
        {resultCalculated && !(activeCalculator === 'debt' && debtInputError) && (
          <section aria-labelledby="chart-title" className="mt-10 border-t border-border pt-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="chart-title" className="text-lg font-semibold text-foreground">
                  {activeCalculator === 'sip' && 'SIP growth projection'}
                  {activeCalculator === 'stepup' && 'Step-up SIP growth projection'}
                  {activeCalculator === 'debt' && 'Debt payoff timeline'}
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{activeCalculator === 'debt' ? 'Monthly remaining balance and cumulative payments using your entered rate and payment.' : 'Compare contributions with projected value by year. Investment returns are estimates and are not guaranteed.'}</p>
              </div>
              <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-2"><span className="h-0.5 w-4 bg-primary" aria-hidden="true" />{activeCalculator === 'debt' ? 'Remaining balance' : 'Total value'}</span>
                <span className="flex items-center gap-2"><span className="h-0.5 w-4 bg-muted-foreground" aria-hidden="true" />{activeCalculator === 'debt' ? 'Total paid' : 'Invested'}</span>
              </div>
            </div>
            <div className="mt-5 h-80" role="group" aria-label={`${activeCalculator === 'debt' ? 'Debt payoff' : 'Investment growth'} chart. ${activeCalculator === 'debt' ? `Projected debt balance after ${debtResult.totalMonths} months is ${formatRupees(debtResult.schedule[debtResult.schedule.length - 1]?.remainingBalance ?? 0)}.` : 'Compare amount invested with projected value by year.'}`}>
              <ResponsiveContainer width="100%" height="100%">
                {(activeCalculator === 'sip' || activeCalculator === 'stepup') ? (
                  <LineChart data={generateSIPChartData()} accessibilityLayer>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="year" tickFormatter={(year) => `Y${year}`} stroke="hsl(var(--border))" tick={axisTick} />
                    <YAxis width={72} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} stroke="hsl(var(--border))" tick={axisTick} />
                    <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(year) => `Year ${year}`} contentStyle={chartTooltipStyle} />
                    <Line type="monotone" dataKey="invested" stroke="hsl(var(--muted-foreground))" strokeWidth={2} dot={false} name="Invested" isAnimationActive={!reduceMotion} />
                    <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Total value" isAnimationActive={!reduceMotion} />
                  </LineChart>
                ) : (
                  <ComposedChart data={debtResult.schedule} accessibilityLayer>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" tickFormatter={(month) => month === 0 ? 'Now' : month % 12 === 0 ? `${month / 12}y` : ''} interval={0} stroke="hsl(var(--border))" tick={axisTick} />
                    <YAxis width={72} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} stroke="hsl(var(--border))" tick={axisTick} />
                    <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(month) => month === 0 ? 'Today' : `Month ${month}`} contentStyle={chartTooltipStyle} />
                    <Area type="monotone" dataKey="remainingBalance" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.08} strokeWidth={2} name="Remaining balance" isAnimationActive={!reduceMotion} />
                    <Line type="monotone" dataKey="totalPaid" stroke="hsl(var(--muted-foreground))" strokeWidth={2} dot={false} name="Total paid" isAnimationActive={!reduceMotion} />
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            </div>
            {activeCalculator === 'debt' && <p className="mt-2 text-xs text-muted-foreground">Interest accrued is compounded monthly for this estimate. Actual lender schedules may differ.</p>}
          </section>
        )}
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

function ResultFigures({ headline, value, stats }: { headline: string; value: string; stats: { label: string; value: string }[] }) {
  return (
    <div>
      <h3 className="text-sm font-normal text-muted-foreground">{headline}</h3>
      <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.035em] tabular-nums text-foreground">{value}</p>
      <dl className="mt-5 grid grid-cols-2 divide-x divide-border border-y border-border">
        {stats.map((stat, index) => (
          <div key={stat.label} className={index === 0 ? 'py-4 pr-4' : 'py-4 pl-4'}>
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="mt-1 font-display text-xl font-semibold tabular-nums text-foreground">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default Calculators;
