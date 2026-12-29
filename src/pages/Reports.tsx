import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { PieChart, TrendingUp, Calendar, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DeltaPill } from '@/components/ui/delta-pill';
import { Skeleton } from '@/components/ui/skeleton';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useInvestments } from '@/hooks/useInvestments';
import { useDebts } from '@/hooks/useDebts';
import { symbolLine } from '@/lib/symbols';
import { buildDebtReport, buildPortfolioReport } from '@/lib/reportStats';

/* Hallmark · dropped onValueChange={setSelectedPeriod} · FinSage stores no price history, so a period filter would show invented figures */

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const inrFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inr = (value: number) => inrFormat.format(value);
const pct = (value: number) => `${value.toLocaleString('en-IN', { maximumFractionDigits: 1 })}%`;
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

/** A return that moved: arrow, sign and words, never colour alone. */
const Return = ({ value }: { value: number }) => <DeltaPill value={value} format="percent" fractionDigits={1} />;

interface Stat {
  label: string;
  /** A plain figure, set in mono. */
  value?: string;
  /** A movement, shown as a DeltaPill instead. */
  delta?: number;
  /** A rupee movement. */
  rupees?: number;
}

const StatRow = ({ items }: { items: Stat[] }) => (
  <dl
    className={`grid gap-px border-y border-border bg-border ${
      items.length >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-3'
    }`}
  >
    {items.map((item) => (
      <div key={item.label} className="bg-background py-5 sm:px-6">
        <dt className="text-sm text-muted-foreground">{item.label}</dt>
        <dd className="mt-2 min-h-8">
          {item.delta !== undefined ? (
            <DeltaPill value={item.delta} format="percent" fractionDigits={1} className="text-base" />
          ) : item.rupees !== undefined ? (
            <DeltaPill value={item.rupees} format="currency" fractionDigits={0} className="text-base" />
          ) : (
            <span className="font-figure text-2xl font-medium text-foreground">{item.value}</span>
          )}
        </dd>
      </div>
    ))}
  </dl>
);

const SectionHead = ({ title, description }: { title: string; description: string }) => (
  <div className="mb-5">
    <h2 className="font-display text-xl tracking-[-0.03em] text-foreground">{title}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{description}</p>
  </div>
);

const EmptyState = ({ title, body, to, action, tone }: { title: string; body: string; to: string; action: string; tone: 'investments' | 'debt' }) => (
  <section className={`dose-plastic dose-plastic--${tone} mt-10 grid justify-items-start gap-2 p-4 sm:p-6`}>
    <h2 className="font-display text-xl text-foreground">{title}</h2>
    <p className="max-w-prose text-sm text-foreground">{body}</p>
    <Button asChild className="mt-2">
      <Link to={to} state={{ add: true }}>{action}</Link>
    </Button>
  </section>
);

const Reports = () => {
  const [selectedReport, setSelectedReport] = useState('portfolio');
  const prefersReducedMotion = useReducedMotion();
  const investmentsQuery = useInvestments();
  const debtsQuery = useDebts();

  const portfolio = useMemo(() => buildPortfolioReport(investmentsQuery.data ?? []), [investmentsQuery.data]);
  const debt = useMemo(() => buildDebtReport(debtsQuery.data ?? []), [debtsQuery.data]);

  // Allocation swatches: five steps of the investments shade, strongest for the largest holding, then one neutral for the rest.
  const swatches = [
    'bg-[color-mix(in_oklab,var(--d-investments)_78%,var(--color-ink))]',
    'bg-data-investments',
    'bg-[color-mix(in_oklab,var(--d-investments)_72%,var(--color-surface))]',
    'bg-[color-mix(in_oklab,var(--d-investments)_48%,var(--color-surface))]',
    'bg-[color-mix(in_oklab,var(--d-investments)_28%,var(--color-surface))]',
    // Solid warm grey, not an outline: an outline reads as a box at the bar's rounded end.
    'bg-[color-mix(in_oklab,var(--color-ink)_16%,var(--color-surface))]',
  ];
  const swatch = (index: number) => swatches[Math.min(index, swatches.length - 1)];

  const reportTypes = [
    { key: 'portfolio', label: 'Portfolio performance', short: 'Performance', icon: TrendingUp },
    { key: 'allocation', label: 'Allocation', short: 'Allocation', icon: PieChart },
    { key: 'debt', label: 'Debt analysis', short: 'Debt', icon: Calendar }
  ];

  const panelMotion = {
    initial: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: prefersReducedMotion ? 0.1 : 0.15 } },
    transition: { duration: prefersReducedMotion ? 0.15 : 0.22, ease: EASE_OUT }
  };

  const th = 'whitespace-nowrap py-3 font-normal';
  const cell = 'py-3';
  const hasHoldings = portfolio.holdings.length > 0;
  const loadingPortfolio = investmentsQuery.isLoading;
  const loadingDebt = debtsQuery.isLoading;

  const loadError = (what: string, retry: () => void) => (
    <div role="alert" className="mt-10 grid justify-items-start gap-3 rounded-card border border-border bg-card p-4 sm:p-6">
      <p className="text-sm text-foreground">Couldn’t load your {what}. Your data is safe; try again.</p>
      <Button variant="outline" onClick={retry}>Try again</Button>
    </div>
  );
  // Grey shapes in the report's own layout (figures row, then table rows) while the numbers load.
  const loading = (
    <div className="mt-10" role="status">
      <span className="sr-only">Loading your figures…</span>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-hidden="true">
        {[0, 1, 2, 3].map((n) => <Skeleton key={n} className="h-16" />)}
      </div>
      <div className="mt-8 grid gap-3" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-9" />)}
      </div>
    </div>
  );

  const holdingsSection = () => {
    if (loadingPortfolio) return loading;
    if (investmentsQuery.isError && !investmentsQuery.data) return loadError('investments', () => void investmentsQuery.refetch());
    if (!hasHoldings) {
      return (
        <EmptyState
          tone="investments"
          title="No investments yet"
          body="Reports are built only from holdings you add. Add your first one and this page fills in with your real numbers."
          to="/investments"
          action="Add an investment"
        />
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">
              Financial reports
            </h1>
            <p className="mt-3 text-base text-muted-foreground">Built from the holdings and debts in your account.</p>
            {portfolio.lastUpdated && (
              <p className="mt-1 text-sm text-muted-foreground">
                Prices as of {dateFormat.format(new Date(portfolio.lastUpdated))}
              </p>
            )}
          </div>

          <Button variant="outline" onClick={() => window.print()} className="print:hidden">
            <Printer aria-hidden="true" />
            Print or save as PDF
          </Button>
        </div>

        {/* Report Type Selector */}
        <div
          role="group"
          aria-label="Report type"
          className="mt-8 grid grid-cols-3 gap-1 rounded-[calc(var(--radius-input)+4px)] bg-muted p-1 sm:inline-flex print:hidden"
        >
          {reportTypes.map((report) => {
            const isActive = selectedReport === report.key;
            return (
              <button
                key={report.key}
                type="button"
                onClick={() => setSelectedReport(report.key)}
                aria-pressed={isActive}
                aria-label={report.label}
                className={`inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-control px-2 sm:shrink-0 sm:px-4 text-sm font-medium transition-[background-color,color,transform] duration-micro ease-dose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px ${
                  isActive
                    ? 'bg-signal-soft text-signal-on-soft'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                <report.icon className="hidden h-4 w-4 sm:block" aria-hidden="true" />
                <span className="sm:hidden">{report.short}</span>
                <span className="hidden sm:inline">{report.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence initial={false} mode="wait">
        {/* Portfolio Performance Report */}
        {selectedReport === 'portfolio' && (
          <motion.div key="portfolio" {...panelMotion}>
            {holdingsSection() ?? (
              <div className="mt-10">
                <SectionHead
                  title="Portfolio performance summary"
                  description="What you paid against what your holdings are worth at their latest price"
                />
                <StatRow
                  items={[
                    { label: 'Amount invested', value: inr(portfolio.invested) },
                    { label: 'Current value', value: inr(portfolio.value) },
                    portfolio.returnPct === null
                      ? { label: 'Gain or loss', rupees: portfolio.gain }
                      : { label: 'Total return', delta: portfolio.returnPct },
                  ]}
                />

                <section aria-labelledby="holding-returns-title" className="mt-12">
                  <h3 id="holding-returns-title" className="font-display text-lg tracking-[-0.02em] text-foreground">Return by holding</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Gain or loss since you bought each holding, not yet sold</p>
                  <div className="relative mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead className="max-sm:sr-only">
                        <tr className="border-b border-border text-left text-muted-foreground">
                          <th scope="col" className={`${th} pr-3`}>Holding</th>
                          <th scope="col" className={`${th} px-3 text-right`}>Invested</th>
                          <th scope="col" className={`${th} px-3 text-right`}>Value now</th>
                          <th scope="col" className={`${th} pl-3 text-right`}>Return</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.holdings.map((holding) => (
                          <tr key={holding.id} className="border-b border-border max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:py-3 print:table-row">
                            <th scope="row" className={`${cell} pr-3 text-left font-medium text-foreground max-sm:py-0 max-sm:pr-0`}>
                              {holding.name}
                              {holding.symbol !== holding.name && (
                                <span className="ml-2 font-figure text-xs font-normal text-muted-foreground">{symbolLine(holding.symbol)}</span>
                              )}
                              {holding.id === portfolio.best?.id && (
                                <span className="ml-2 text-xs font-normal text-muted-foreground">Best</span>
                              )}
                              {holding.id === portfolio.worst?.id && (
                                <span className="ml-2 text-xs font-normal text-muted-foreground">Weakest</span>
                              )}
                            </th>
                            <td className={`${cell} px-3 text-right font-figure text-foreground max-sm:col-span-2 max-sm:row-start-2 max-sm:px-0 max-sm:pb-0 max-sm:pt-1 max-sm:text-left max-sm:text-muted-foreground`}>{inr(holding.invested)}<span className="sm:hidden print:hidden"> put in, now {inr(holding.value)}</span></td>
                            <td className={`${cell} px-3 text-right font-figure text-foreground max-sm:hidden print:table-cell`}>{inr(holding.value)}</td>
                            <td className={`${cell} pl-3 text-right max-sm:col-start-2 max-sm:row-start-1 max-sm:p-0`}>
                              {holding.returnPct === null ? <span className="text-muted-foreground">No cost entered</span> : <Return value={holding.returnPct} />}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground">
                    Month-by-month history isn’t shown because FinSage keeps only each holding’s latest price, not past prices.
                  </p>
                </section>
              </div>
            )}
          </motion.div>
        )}

        {/* Allocation Report */}
        {selectedReport === 'allocation' && (
          <motion.div key="allocation" {...panelMotion}>
            {holdingsSection() ?? (
              <div className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-16">
                <section aria-labelledby="allocation-title">
                  <div className="mb-5">
                    <h2 id="allocation-title" className="font-display text-xl tracking-[-0.03em] text-foreground">Allocation by holding</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Each holding’s share of your current portfolio value</p>
                  </div>

                  {/* Each piece is rounded itself (ends fully, joins slightly), so the outline on the pale tail follows the curve instead of being cut by a clipping box. */}
                  <div className="flex h-7 gap-0.5" aria-hidden="true">
                    {portfolio.holdings.map((holding, index) => (
                      <span key={holding.id} className={`min-w-1.5 basis-0 rounded-[3px] first:rounded-l-control last:rounded-r-control ${swatch(index)}`} style={{ flexGrow: Math.max(holding.share, 0.5) }} />
                    ))}
                  </div>

                  <table className="mt-5 w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th scope="col" className={`${th} pr-3`}>Holding</th>
                        <th scope="col" className={`${th} px-3 text-right`}>Value</th>
                        <th scope="col" className={`${th} pl-3 text-right`}>Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {portfolio.holdings.map((holding, index) => (
                        <tr key={holding.id} className="border-b border-border">
                          <th scope="row" className={`${cell} pr-3 text-left font-medium text-foreground`}>
                            <span className="inline-flex items-center gap-2.5">
                              <span className={`h-3 w-3 shrink-0 rounded-sm ${swatch(index)}`} aria-hidden="true" />
                              {holding.name}
                            </span>
                          </th>
                          <td className={`${cell} px-3 text-right font-figure text-foreground`}>{inr(holding.value)}</td>
                          <td className={`${cell} pl-3 text-right font-figure text-foreground`}>{pct(holding.share)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section aria-labelledby="concentration-title">
                  <div className="mb-5">
                    <h2 id="concentration-title" className="font-display text-xl tracking-[-0.03em] text-foreground">Concentration</h2>
                    <p className="mt-1 text-sm text-muted-foreground">How much rides on a few holdings</p>
                  </div>
                  <StatRow
                    items={[
                      { label: 'Holdings', value: String(portfolio.holdings.length) },
                      { label: 'Largest holding', value: pct(portfolio.largestShare) },
                      ...(portfolio.holdings.length > 3 ? [{ label: 'Top three', value: pct(portfolio.topThreeShare) }] : []),
                    ]}
                  />
                  <p className="mt-4 max-w-prose text-sm text-muted-foreground">
                    {portfolio.holdings.length === 1
                      ? 'All of your portfolio is in one holding, so its price moves are your whole result.'
                      : `${portfolio.holdings[0].name} makes up ${pct(portfolio.largestShare)} of your portfolio.`}
                  </p>
                </section>
              </div>
            )}
          </motion.div>
        )}

        {/* Debt Analysis Report */}
        {selectedReport === 'debt' && (
          <motion.div key="debt" {...panelMotion}>
            {loadingDebt ? loading : debtsQuery.isError && !debtsQuery.data ? loadError('debts', () => void debtsQuery.refetch()) : debt.count === 0 ? (
              <EmptyState
                tone="debt"
                title="No debts recorded"
                body="If you have loans or card balances, add them in Debt advisor and this report will show your real totals and payoff time."
                to="/debt"
                action="Add a debt"
              />
            ) : (
              <div className="mt-10">
                <SectionHead title="Debt summary" description={`Across the ${debt.count === 1 ? 'one debt' : `${debt.count} debts`} you’ve recorded`} />
                <StatRow
                  items={[
                    { label: 'Total debt', value: inr(debt.totalDebt) },
                    { label: 'Minimum payments a month', value: inr(debt.monthlyMinimum) },
                    { label: 'Average interest rate', value: pct(debt.averageRate) },
                    {
                      label: 'Payoff time at minimums',
                      value: debt.payoffMonths === null
                        ? 'Not reached'
                        : debt.payoffMonths < 12
                          ? `${debt.payoffMonths} months`
                          : `${(debt.payoffMonths / 12).toLocaleString('en-IN', { maximumFractionDigits: 1 })} years`,
                    },
                  ]}
                />

                <section aria-labelledby="debt-notes-title" className="mt-12 max-w-3xl">
                  <h2 id="debt-notes-title" className="font-display text-xl tracking-[-0.03em] text-foreground">What the numbers say</h2>
                  <ul className="mt-4 divide-y divide-border border-y border-border text-sm text-foreground">
                    {debt.payoffMonths === null ? (
                      <li className="py-3">Your minimum payments don’t cover the interest, so the balance never reaches zero. Paying more each month is the only way out.</li>
                    ) : (
                      <li className="py-3">Paying only the minimums, you’d pay about <span className="font-figure">{inr(debt.totalInterest ?? 0)}</span> in interest.</li>
                    )}
                    {debt.highestRate && debt.count > 1 && (
                      <li className="py-3">{debt.highestRate.name} has your highest rate at <span className="font-figure">{pct(Number(debt.highestRate.interest_rate))}</span>. Extra money there saves the most interest.</li>
                    )}
                    {debt.avalancheSaving >= 1 && (
                      <li className="py-3">Clearing the highest rate first saves about <span className="font-figure">{inr(debt.avalancheSaving)}</span> compared with clearing the smallest balance first.</li>
                    )}
                  </ul>
                  <Button asChild variant="outline" className="mt-6 print:hidden">
                    <Link to="/debt">Plan extra payments</Link>
                  </Button>
                </section>
              </div>
            )}
          </motion.div>
        )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
};

export default Reports;
