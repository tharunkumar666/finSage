
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BarChart3, PieChart, TrendingUp, Download, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Signed figure with a true minus sign, so a loss never reads by colour alone. */
const signed = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value)}`;
const inr = (value: number) => `₹${value.toLocaleString('en-IN')}`;

interface Stat {
  label: string;
  value: string;
  loss?: boolean;
}

const StatRow = ({ items }: { items: Stat[] }) => (
  <dl className={`grid border-y border-border ${items.length >= 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-2'}`}>
    {items.map((item) => (
      <div
        key={item.label}
        className="border-t border-border py-5 first:border-t-0 sm:border-l sm:border-t-0 sm:px-6 sm:first:border-l-0 sm:first:pl-0"
      >
        <dt className="text-sm text-muted-foreground">{item.label}</dt>
        <dd
          className={`mt-1 font-display text-2xl font-semibold tracking-[-0.035em] tabular-nums ${
            item.loss ? 'text-destructive' : 'text-foreground'
          }`}
        >
          {item.value}
        </dd>
      </div>
    ))}
  </dl>
);

const SectionHead = ({ title, description }: { title: string; description: string }) => (
  <div className="mb-4">
    <h2 className="text-lg font-semibold text-foreground">{title}</h2>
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

  // Allocation swatches: the series the recommendations argue about (crypto) carries the signal.
  const allocationSwatch: Record<string, string> = {
    stocks: 'bg-[var(--color-ink-2)]',
    bonds: 'bg-[var(--color-muted)]',
    crypto: 'bg-accent',
    cash: 'bg-[color-mix(in_oklab,var(--color-muted)_45%,var(--color-paper))]'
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
    exit: { opacity: 0 },
    transition: { duration: prefersReducedMotion ? 0.15 : 0.22, ease: EASE_OUT }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">
              Financial reports
            </h1>
            <p className="mt-2 text-base text-muted-foreground">Comprehensive analysis of your financial performance</p>
            <p className="mt-1 text-sm text-muted-foreground">Sample figures for illustration, not drawn from your accounts.</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="h-10 w-36 rounded-lg" aria-label="Report period">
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

            <Button variant="outline" className="h-10 rounded-lg hover:bg-secondary hover:text-foreground active:translate-y-px">
              <Download className="h-4 w-4" aria-hidden="true" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Report Type Selector */}
        <div role="group" aria-label="Report type" className="mt-8 flex gap-1 overflow-x-auto border-b border-border">
          {reportTypes.map((report) => {
            const isActive = selectedReport === report.key;
            return (
              <button
                key={report.key}
                type="button"
                onClick={() => setSelectedReport(report.key)}
                aria-pressed={isActive}
                className={`-mb-px inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-t-lg border-b-2 px-3 text-sm font-medium transition-colors duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:translate-y-px ${
                  isActive
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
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
          <motion.div key="portfolio" {...panelMotion} className="mt-8">
            <SectionHead
              title="Portfolio performance summary"
              description="Overall performance metrics for the selected period"
            />
            <StatRow
              items={[
                { label: 'Total return', value: `${signed(portfolioPerformance.totalReturn)}%` },
                { label: 'Best month', value: '+3.2%' }
              ]}
            />

            <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
              <section aria-labelledby="monthly-returns-title">
                <h3 id="monthly-returns-title" className="text-lg font-semibold text-foreground">Monthly returns</h3>
                <p className="mt-1 text-sm text-muted-foreground">Month-by-month performance breakdown</p>
                <table className="mt-4 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className="w-14 whitespace-nowrap py-2.5 pr-3 font-normal">Month</th>
                      <th scope="col" className="py-2.5 font-normal"><span className="sr-only">Relative size</span></th>
                      <th scope="col" className="w-20 whitespace-nowrap py-2.5 pl-3 text-right font-normal">Return</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolioPerformance.months.map((month, index) => {
                      const value = portfolioPerformance.monthlyReturns[index];
                      const share = (Math.abs(value) / maxMonthlyMove) * 50;
                      return (
                        <tr key={month} className="border-b border-border">
                          <th scope="row" className="py-3 pr-3 text-left font-medium text-foreground">{month}</th>
                          <td className="py-3">
                            <div className="relative h-3" aria-hidden="true">
                              <span className="absolute inset-y-[-4px] left-1/2 w-px bg-[var(--color-muted)]" />
                              <span
                                className={`absolute inset-y-0 ${
                                  value >= 0
                                    ? 'left-1/2 rounded-r-sm border border-[var(--color-accent-ink)] bg-accent'
                                    : 'right-1/2 rounded-l-sm bg-destructive'
                                }`}
                                style={{ width: `${share}%` }}
                              />
                            </div>
                          </td>
                          <td
                            className={`py-3 pl-3 text-right font-medium tabular-nums ${
                              value >= 0 ? 'text-foreground' : 'text-destructive'
                            }`}
                          >
                            {signed(value)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <section aria-labelledby="performers-title">
                <h3 id="performers-title" className="text-lg font-semibold text-foreground">Best and worst performers</h3>
                <table className="mt-4 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className="whitespace-nowrap py-2.5 pr-3 font-normal">Holding</th>
                      <th scope="col" className="whitespace-nowrap py-2.5 pr-3 font-normal">Position</th>
                      <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right font-normal">Return</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border">
                      <th scope="row" className="py-3 pr-3 text-left font-medium text-foreground">{portfolioPerformance.bestPerformer.name}</th>
                      <td className="py-3 pr-3 text-muted-foreground">Best performer</td>
                      <td className="py-3 pl-3 text-right font-medium tabular-nums text-foreground">
                        {signed(portfolioPerformance.bestPerformer.return)}%
                      </td>
                    </tr>
                    <tr className="border-b border-border">
                      <th scope="row" className="py-3 pr-3 text-left font-medium text-foreground">{portfolioPerformance.worstPerformer.name}</th>
                      <td className="py-3 pr-3 text-muted-foreground">Worst performer</td>
                      <td className="py-3 pl-3 text-right font-medium tabular-nums text-destructive">
                        {signed(portfolioPerformance.worstPerformer.return)}%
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
          <motion.div key="allocation" {...panelMotion} className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
            <section aria-labelledby="allocation-title">
              <h2 id="allocation-title" className="text-lg font-semibold text-foreground">Current asset allocation</h2>
              <p className="mt-1 text-sm text-muted-foreground">Distribution of your investment portfolio</p>

              <div className="mt-5 flex h-6 gap-0.5 overflow-hidden rounded" aria-hidden="true">
                {Object.entries(assetAllocation).map(([asset, percentage]) => (
                  <span key={asset} className={`basis-0 ${allocationSwatch[asset]}`} style={{ flexGrow: percentage }} />
                ))}
              </div>

              <table className="mt-5 w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th scope="col" className="whitespace-nowrap py-2.5 pr-3 font-normal">Asset class</th>
                    <th scope="col" className="whitespace-nowrap py-2.5 pl-3 text-right font-normal">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(assetAllocation).map(([asset, percentage]) => (
                    <tr key={asset} className="border-b border-border">
                      <th scope="row" className="py-3 pr-3 text-left font-medium capitalize text-foreground">
                        <span className="inline-flex items-center gap-2.5">
                          <span className={`h-3 w-3 rounded-sm ${allocationSwatch[asset]}`} aria-hidden="true" />
                          {asset}
                        </span>
                      </th>
                      <td className="py-3 pl-3 text-right tabular-nums text-foreground">{percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section aria-labelledby="allocation-analysis-title">
              <h2 id="allocation-analysis-title" className="text-lg font-semibold text-foreground">Allocation analysis</h2>
              <p className="mt-1 text-sm text-muted-foreground">How your allocation compares to recommendations</p>

              <dl className="mt-5 border-y border-border py-5">
                <dt className="text-sm text-muted-foreground">Diversification score</dt>
                <dd className="mt-1 font-display text-2xl font-semibold tracking-[-0.035em] tabular-nums text-foreground">75/100</dd>
                <dd className="mt-1 text-sm text-muted-foreground">Good diversification across asset classes</dd>
              </dl>

              <h3 className="mt-6 text-base font-semibold text-foreground">Recommendations</h3>
              <ul className="mt-2 divide-y divide-border border-b border-border text-sm text-foreground">
                <li className="py-3">Consider reducing crypto allocation to 10%</li>
                <li className="py-3">Increase international exposure</li>
                <li className="py-3">Add REITs for better diversification</li>
              </ul>
            </section>
          </motion.div>
        )}

        {/* Risk Analysis Report */}
        {selectedReport === 'risk' && (
          <motion.div key="risk" {...panelMotion} className="mt-8">
            <SectionHead title="Risk metrics" description="Key risk indicators for your portfolio" />
            <StatRow
              items={[
                { label: 'Portfolio risk', value: `${riskMetrics.portfolioRisk}/10` },
                { label: 'Expected return', value: `${riskMetrics.expectedReturn}%` },
                { label: 'Max drawdown', value: `${signed(riskMetrics.maxDrawdown)}%`, loss: riskMetrics.maxDrawdown < 0 },
                { label: 'Sharpe ratio', value: `${riskMetrics.sharpeRatio}` }
              ]}
            />

            <section aria-labelledby="risk-assessment-title" className="mt-10 max-w-3xl">
              <h2 id="risk-assessment-title" className="text-lg font-semibold text-foreground">Risk assessment</h2>
              <p className="mt-1 text-sm text-muted-foreground">Analysis of your risk profile</p>

              <div className="mt-5 divide-y divide-border border-y border-border">
                <div className="py-5">
                  <h3 className="text-base font-semibold text-foreground">Risk level: Moderate</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Your portfolio risk level aligns well with a moderate risk tolerance.
                    The current allocation provides a good balance between growth potential and stability.
                  </p>
                </div>
                <div className="py-5">
                  <h3 className="text-base font-semibold text-foreground">Volatility analysis</h3>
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
          <motion.div key="debt" {...panelMotion} className="mt-8">
            <SectionHead title="Debt summary" description="Overview of your current debt situation" />
            <StatRow
              items={[
                { label: 'Total debt', value: inr(debtAnalysis.totalDebt) },
                { label: 'Monthly payments', value: inr(debtAnalysis.monthlyPayments) },
                { label: 'Avg interest rate', value: `${debtAnalysis.averageRate}%` },
                { label: 'Payoff time', value: `${debtAnalysis.payoffTime} years` }
              ]}
            />

            <section aria-labelledby="debt-optimization-title" className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
              <div>
                <h2 id="debt-optimization-title" className="text-lg font-semibold text-foreground">Debt optimization</h2>
                <p className="mt-1 text-sm text-muted-foreground">Strategies to reduce your debt burden</p>

                <dl className="mt-5 border-y border-border py-5">
                  <dt className="text-sm text-muted-foreground">Potential savings</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold tracking-[-0.035em] tabular-nums text-foreground">
                    {inr(debtAnalysis.interestSavings)}
                  </dd>
                  <dd className="mt-1 text-sm text-muted-foreground">
                    By following the debt avalanche method, you could save this much in interest payments.
                  </dd>
                </dl>
              </div>

              <div>
                <h3 className="text-base font-semibold text-foreground lg:mt-12">Recommendations</h3>
                <ul className="mt-2 divide-y divide-border border-b border-border text-sm text-foreground">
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
