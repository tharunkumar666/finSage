
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BarChart3, PieChart, TrendingUp, Download, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DeltaPill } from '@/components/ui/delta-pill';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const inrFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inr = (value: number) => inrFormat.format(value);

/** A return that moved: arrow, sign and words, never colour alone. */
const Return = ({ value }: { value: number }) => <DeltaPill value={value} format="percent" fractionDigits={1} />;

interface Stat {
  label: string;
  /** A plain figure, set in mono. */
  value?: string;
  /** A movement, shown as a DeltaPill instead. */
  delta?: number;
}

const StatRow = ({ items }: { items: Stat[] }) => (
  <dl
    className={`grid gap-px border-y border-border bg-border ${
      items.length >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2'
    }`}
  >
    {items.map((item) => (
      <div key={item.label} className="bg-background py-5 sm:px-6">
        <dt className="text-sm text-muted-foreground">{item.label}</dt>
        <dd className="mt-2 min-h-8">
          {item.delta !== undefined ? (
            <DeltaPill value={item.delta} format="percent" fractionDigits={1} className="text-base" />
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

const Reports = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('1M');
  const [selectedReport, setSelectedReport] = useState('portfolio');
  const prefersReducedMotion = useReducedMotion();

  // Mock data for reports
  const portfolioPerformance = {
    totalReturn: 8.5,
    monthlyReturns: [2.1, -0.5, 3.2, 1.8, 0.9, 2.4],
    months: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'],
    bestPerformer: { name: 'Tech ETF', return: 15.2 },
    worstPerformer: { name: 'Bond Fund', return: -2.1 }
  };

  const assetAllocation = {
    stocks: 45,
    bonds: 25,
    crypto: 15,
    cash: 15
  };

  const riskMetrics = {
    portfolioRisk: 6.5,
    expectedReturn: 12.3,
    maxDrawdown: -8.2,
    sharpeRatio: 1.45
  };

  const debtAnalysis = {
    totalDebt: 26200,
    monthlyPayments: 530,
    averageRate: 8.9,
    payoffTime: 4.2,
    interestSavings: 2340
  };

  // Chart scale: the largest monthly move fills half the track either side of zero.
  const maxMonthlyMove = Math.max(...portfolioPerformance.monthlyReturns.map((value) => Math.abs(value)));

  // Allocation swatches: one ink ramp, darkest for the largest share. Neutral on purpose:
  // compartment tints name parts of the plan, and signal green is never a chart series.
  const allocationSwatch: Record<string, string> = {
    stocks: 'bg-foreground',
    bonds: 'bg-[color-mix(in_oklab,var(--color-ink)_62%,var(--color-paper))]',
    crypto: 'bg-[color-mix(in_oklab,var(--color-ink)_36%,var(--color-paper))]',
    cash: 'bg-muted ring-1 ring-inset ring-[var(--color-field-edge)]'
  };

  const reportTypes = [
    { key: 'portfolio', label: 'Portfolio performance', icon: TrendingUp },
    { key: 'allocation', label: 'Asset allocation', icon: PieChart },
    { key: 'risk', label: 'Risk analysis', icon: BarChart3 },
    { key: 'debt', label: 'Debt analysis', icon: Calendar }
  ];

  const panelMotion = {
    initial: prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: prefersReducedMotion ? 0.1 : 0.15 } },
    transition: { duration: prefersReducedMotion ? 0.15 : 0.22, ease: EASE_OUT }
  };

  const th = 'whitespace-nowrap py-3 font-normal';
  const cell = 'py-3';

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-16">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">
              Financial reports
            </h1>
            <p className="mt-3 text-base text-muted-foreground">Comprehensive analysis of your financial performance</p>
            <p className="mt-1 text-sm text-muted-foreground">Sample figures for illustration, not drawn from your accounts.</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-40" aria-label="Report period">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1M">1 month</SelectItem>
                <SelectItem value="3M">3 months</SelectItem>
                <SelectItem value="6M">6 months</SelectItem>
                <SelectItem value="1Y">1 year</SelectItem>
                <SelectItem value="ALL">All time</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline">
              <Download aria-hidden="true" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Report Type Selector */}
        <div
          role="group"
          aria-label="Report type"
          className="mt-10 flex gap-1 overflow-x-auto rounded-card border border-border bg-secondary p-1"
        >
          {reportTypes.map((report) => {
            const isActive = selectedReport === report.key;
            return (
              <button
                key={report.key}
                type="button"
                onClick={() => setSelectedReport(report.key)}
                aria-pressed={isActive}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-control px-4 text-sm font-medium transition-[background-color,color,transform] duration-micro ease-dose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px ${
                  isActive
                    ? 'bg-signal-soft text-signal-on-soft'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                <report.icon className="h-4 w-4" aria-hidden="true" />
                {report.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence initial={false} mode="wait">
        {/* Portfolio Performance Report */}
        {selectedReport === 'portfolio' && (
          <motion.div key="portfolio" {...panelMotion} className="mt-10">
            <SectionHead
              title="Portfolio performance summary"
              description="Overall performance metrics for the selected period"
            />
            <StatRow
              items={[
                { label: 'Total return', delta: portfolioPerformance.totalReturn },
                { label: 'Best month', delta: 3.2 }
              ]}
            />

            <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
              <section aria-labelledby="monthly-returns-title">
                <h3 id="monthly-returns-title" className="font-display text-lg tracking-[-0.02em] text-foreground">Monthly returns</h3>
                <p className="mt-1 text-sm text-muted-foreground">Month-by-month performance breakdown</p>
                <table className="mt-4 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className={`${th} w-14 pr-3`}>Month</th>
                      <th scope="col" className={th}><span className="sr-only">Relative size</span></th>
                      <th scope="col" className={`${th} w-28 pl-3 text-right`}>Return</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolioPerformance.months.map((month, index) => {
                      const value = portfolioPerformance.monthlyReturns[index];
                      const share = (Math.abs(value) / maxMonthlyMove) * 50;
                      return (
                        <tr key={month} className="border-b border-border">
                          <th scope="row" className={`${cell} pr-3 text-left font-figure font-medium text-foreground`}>{month}</th>
                          <td className={cell}>
                            <div className="relative h-3" aria-hidden="true">
                              <span className="absolute inset-y-[-4px] left-1/2 w-px bg-[var(--color-field-edge)]" />
                              <span
                                className={`absolute inset-y-0 ${
                                  value >= 0 ? 'left-1/2 rounded-r-sm bg-gain' : 'right-1/2 rounded-l-sm bg-loss'
                                }`}
                                style={{ width: `${share}%` }}
                              />
                            </div>
                          </td>
                          <td className={`${cell} pl-3 text-right`}>
                            <Return value={value} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <section aria-labelledby="performers-title">
                <h3 id="performers-title" className="font-display text-lg tracking-[-0.02em] text-foreground">Best and worst performers</h3>
                <table className="mt-4 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className={`${th} pr-3`}>Holding</th>
                      <th scope="col" className={`${th} pr-3`}>Position</th>
                      <th scope="col" className={`${th} pl-3 text-right`}>Return</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border">
                      <th scope="row" className={`${cell} pr-3 text-left font-medium text-foreground`}>{portfolioPerformance.bestPerformer.name}</th>
                      <td className={`${cell} pr-3 text-muted-foreground`}>Best performer</td>
                      <td className={`${cell} pl-3 text-right`}>
                        <Return value={portfolioPerformance.bestPerformer.return} />
                      </td>
                    </tr>
                    <tr className="border-b border-border">
                      <th scope="row" className={`${cell} pr-3 text-left font-medium text-foreground`}>{portfolioPerformance.worstPerformer.name}</th>
                      <td className={`${cell} pr-3 text-muted-foreground`}>Worst performer</td>
                      <td className={`${cell} pl-3 text-right`}>
                        <Return value={portfolioPerformance.worstPerformer.return} />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </section>
            </div>
          </motion.div>
        )}

        {/* Asset Allocation Report */}
        {selectedReport === 'allocation' && (
          <motion.div key="allocation" {...panelMotion} className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-16">
            <section aria-labelledby="allocation-title">
              <div className="mb-5">
                <h2 id="allocation-title" className="font-display text-xl tracking-[-0.03em] text-foreground">Current asset allocation</h2>
                <p className="mt-1 text-sm text-muted-foreground">Distribution of your investment portfolio</p>
              </div>

              <div className="flex h-7 gap-0.5 overflow-hidden rounded-control" aria-hidden="true">
                {Object.entries(assetAllocation).map(([asset, percentage]) => (
                  <span key={asset} className={`basis-0 ${allocationSwatch[asset]}`} style={{ flexGrow: percentage }} />
                ))}
              </div>

              <table className="mt-5 w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th scope="col" className={`${th} pr-3`}>Asset class</th>
                    <th scope="col" className={`${th} pl-3 text-right`}>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(assetAllocation).map(([asset, percentage]) => (
                    <tr key={asset} className="border-b border-border">
                      <th scope="row" className={`${cell} pr-3 text-left font-medium capitalize text-foreground`}>
                        <span className="inline-flex items-center gap-2.5">
                          <span className={`h-3 w-3 rounded-sm ${allocationSwatch[asset]}`} aria-hidden="true" />
                          {asset}
                        </span>
                      </th>
                      <td className={`${cell} pl-3 text-right font-figure text-foreground`}>{percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section aria-labelledby="allocation-analysis-title">
              <div className="mb-5">
                <h2 id="allocation-analysis-title" className="font-display text-xl tracking-[-0.03em] text-foreground">Allocation analysis</h2>
                <p className="mt-1 text-sm text-muted-foreground">How your allocation compares to recommendations</p>
              </div>

              <dl className="rounded-card border border-border bg-card px-5 py-5">
                <dt className="text-sm text-muted-foreground">Diversification score</dt>
                <dd className="mt-2 font-figure text-2xl font-medium text-foreground">75/100</dd>
                <dd className="mt-1 text-sm text-muted-foreground">Good diversification across asset classes</dd>
              </dl>

              <h3 className="mt-8 font-display text-lg tracking-[-0.02em] text-foreground">Recommendations</h3>
              <ul className="mt-2 divide-y divide-border border-y border-border text-sm text-foreground">
                <li className="py-3">Consider reducing crypto allocation to 10%</li>
                <li className="py-3">Increase international exposure</li>
                <li className="py-3">Add REITs for better diversification</li>
              </ul>
            </section>
          </motion.div>
        )}

        {/* Risk Analysis Report */}
        {selectedReport === 'risk' && (
          <motion.div key="risk" {...panelMotion} className="mt-10">
            <SectionHead title="Risk metrics" description="Key risk indicators for your portfolio" />
            <StatRow
              items={[
                { label: 'Portfolio risk', value: `${riskMetrics.portfolioRisk}/10` },
                { label: 'Expected return', value: `${riskMetrics.expectedReturn}%` },
                { label: 'Max drawdown', delta: riskMetrics.maxDrawdown },
                { label: 'Sharpe ratio', value: `${riskMetrics.sharpeRatio}` }
              ]}
            />

            <section aria-labelledby="risk-assessment-title" className="mt-12 max-w-3xl">
              <div className="mb-5">
                <h2 id="risk-assessment-title" className="font-display text-xl tracking-[-0.03em] text-foreground">Risk assessment</h2>
                <p className="mt-1 text-sm text-muted-foreground">Analysis of your risk profile</p>
              </div>

              <div className="divide-y divide-border border-y border-border">
                <div className="py-5">
                  <h3 className="text-base font-medium text-foreground">Risk level: Moderate</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Your portfolio risk level aligns well with a moderate risk tolerance.
                    The current allocation provides a good balance between growth potential and stability.
                  </p>
                </div>
                <div className="py-5">
                  <h3 className="text-base font-medium text-foreground">Volatility analysis</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Expected monthly volatility is around 4-6%, which is typical for a diversified portfolio
                    with your risk profile.
                  </p>
                </div>
              </div>
            </section>
          </motion.div>
        )}

        {/* Debt Analysis Report */}
        {selectedReport === 'debt' && (
          <motion.div key="debt" {...panelMotion} className="mt-10">
            <SectionHead title="Debt summary" description="Overview of your current debt situation" />
            <StatRow
              items={[
                { label: 'Total debt', value: inr(debtAnalysis.totalDebt) },
                { label: 'Monthly payments', value: inr(debtAnalysis.monthlyPayments) },
                { label: 'Avg interest rate', value: `${debtAnalysis.averageRate}%` },
                { label: 'Payoff time', value: `${debtAnalysis.payoffTime} years` }
              ]}
            />

            <section aria-labelledby="debt-optimization-title" className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
              <div>
                <div className="mb-5">
                  <h2 id="debt-optimization-title" className="font-display text-xl tracking-[-0.03em] text-foreground">Debt optimization</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Strategies to reduce your debt burden</p>
                </div>

                <dl className="rounded-card border border-border bg-card px-5 py-5">
                  <dt className="text-sm text-muted-foreground">Potential savings</dt>
                  <dd className="mt-2 font-figure text-2xl font-medium text-foreground">
                    {inr(debtAnalysis.interestSavings)}
                  </dd>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    By following the debt avalanche method, you could save this much in interest payments.
                  </dd>
                </dl>
              </div>

              <div>
                <h3 className="font-display text-lg tracking-[-0.02em] text-foreground lg:mt-14">Recommendations</h3>
                <ul className="mt-2 divide-y divide-border border-y border-border text-sm text-foreground">
                  <li className="py-3">Focus on high-interest debt first</li>
                  <li className="py-3">Consider debt consolidation options</li>
                  <li className="py-3">Increase monthly payments by ₹100</li>
                  <li className="py-3">Use windfalls for debt reduction</li>
                </ul>
              </div>
            </section>
          </motion.div>
        )}
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
};

export default Reports;
