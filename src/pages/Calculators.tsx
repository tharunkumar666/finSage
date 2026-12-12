import { useState } from 'react';
import { Calculator, TrendingUp, PiggyBank, CreditCard } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />
      
      <PageTransition>
      <main id="main-content" role="main" className="max-w-6xl mx-auto px-6 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">Financial Calculators</h1>
          <p className="text-muted-foreground">Plan your investments and debt repayment strategies</p>
        </div>

        {/* Calculator Tabs */}
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          <Button
            onClick={() => setActiveCalculator('sip')}
            variant={activeCalculator === 'sip' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <PiggyBank className="h-4 w-4" />
            SIP Calculator
          </Button>
          
          <Button
            onClick={() => setActiveCalculator('stepup')}
            variant={activeCalculator === 'stepup' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <TrendingUp className="h-4 w-4" />
            Step-up SIP
          </Button>
          
          <Button
            onClick={() => setActiveCalculator('debt')}
            variant={activeCalculator === 'debt' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <CreditCard className="h-4 w-4" />
            Debt Payoff
          </Button>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-foreground">
                <Calculator className="h-5 w-5 text-primary" />
                {activeCalculator === 'sip' && 'SIP Calculator'}
                {activeCalculator === 'stepup' && 'Step-up SIP Calculator'}
                {activeCalculator === 'debt' && 'Debt Payoff Calculator'}
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {activeCalculator === 'sip' && 'Calculate returns from systematic investment plans'}
                {activeCalculator === 'stepup' && 'Plan increasing SIP amounts over time'}
                {activeCalculator === 'debt' && 'Calculate time to pay off your debts'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeCalculator === 'sip' && (
                <>
                  <div>
                    <Label htmlFor="sipAmount" className="text-foreground">Monthly Investment (₹)</Label>
                    <Input
                      id="sipAmount"
                      type="number"
                      value={sipData.monthlyAmount}
                      onChange={(e) => { setSipData({...sipData, monthlyAmount: parseInt(e.target.value) || 0}); setSipCalculated(false); }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="sipRate" className="text-foreground">Expected Annual Return (%)</Label>
                    <Input
                      id="sipRate"
                      type="number"
                      value={sipData.rate}
                      onChange={(e) => { setSipData({...sipData, rate: parseFloat(e.target.value) || 0}); setSipCalculated(false); }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="sipYears" className="text-foreground">Investment Period (Years)</Label>
                    <Input
                      id="sipYears"
                      type="number"
                      value={sipData.years}
                      onChange={(e) => { setSipData({...sipData, years: parseInt(e.target.value) || 0}); setSipCalculated(false); }}
                    />
                  </div>
                </>
              )}

              {activeCalculator === 'stepup' && (
                <>
                  <div>
                    <Label htmlFor="initialAmount" className="text-foreground">Initial Monthly Amount (₹)</Label>
                    <Input
                      id="initialAmount"
                      type="number"
                      value={stepUpData.initialAmount}
                      onChange={(e) => { setStepUpData({...stepUpData, initialAmount: parseInt(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="stepUpRate" className="text-foreground">Annual Step-up Rate (%)</Label>
                    <Input
                      id="stepUpRate"
                      type="number"
                      value={stepUpData.stepUpRate}
                      onChange={(e) => { setStepUpData({...stepUpData, stepUpRate: parseFloat(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="expectedReturn" className="text-foreground">Expected Annual Return (%)</Label>
                    <Input
                      id="expectedReturn"
                      type="number"
                      value={stepUpData.rate}
                      onChange={(e) => { setStepUpData({...stepUpData, rate: parseFloat(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="investmentYears" className="text-foreground">Investment Period (Years)</Label>
                    <Input
                      id="investmentYears"
                      type="number"
                      value={stepUpData.years}
                      onChange={(e) => { setStepUpData({...stepUpData, years: parseInt(e.target.value) || 0}); setStepUpCalculated(false); }}
                    />
                  </div>
                </>
              )}

              {activeCalculator === 'debt' && (
                <>
                  <div>
                    <Label htmlFor="principal" className="text-foreground">Outstanding Amount (₹)</Label>
                    <Input
                      id="principal"
                      type="number"
                      min="1"
                      value={debtData.principal}
                      onChange={(e) => updateDebtData({ principal: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="interestRate" className="text-foreground">Interest Rate (% per annum)</Label>
                    <Input
                      id="interestRate"
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={debtData.rate}
                      onChange={(e) => updateDebtData({ rate: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="monthlyPayment" className="text-foreground">Monthly Payment (₹)</Label>
                    <Input
                      id="monthlyPayment"
                      type="number"
                      min="1"
                      value={debtData.monthlyPayment}
                      onChange={(e) => updateDebtData({ monthlyPayment: parseInt(e.target.value) || 0 })}
                    />
                  </div>
                </>
              )}
              
              <Button onClick={handleCalculate} className="w-full mt-4 gradient-bg text-primary-foreground">
                Calculate
              </Button>
              {activeCalculator === 'debt' && debtInputError && <p role="alert" className="text-sm text-destructive">{debtInputError}</p>}
            </CardContent>
          </Card>

          {/* Results Section */}
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="font-display text-foreground">Results</CardTitle>
              <CardDescription className="text-muted-foreground">Your calculation results</CardDescription>
            </CardHeader>
            <CardContent>
              {activeCalculator === 'sip' && (sipCalculated ? (
                <div className="space-y-4">
                  <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg">
                    <h3 className="font-semibold text-green-800 dark:text-green-300 mb-2">Maturity Amount</h3>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-300">₹{sipResult.futureValue.toLocaleString()}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded-lg">
                      <p className="text-sm text-blue-600 dark:text-blue-300">Total Invested</p>
                      <p className="font-semibold text-foreground">₹{sipResult.totalInvested.toLocaleString()}</p>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-900/30 p-3 rounded-lg">
                      <p className="text-sm text-purple-600 dark:text-purple-300">Total Returns</p>
                      <p className="font-semibold text-foreground">₹{sipResult.returns.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ) : <p className="text-sm text-muted-foreground">Enter your monthly amount, expected return, and time horizon, then calculate an estimate.</p>)}

              {activeCalculator === 'stepup' && (stepUpCalculated ? (
                <div className="space-y-4">
                  <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg">
                    <h3 className="font-semibold text-green-800 dark:text-green-300 mb-2">Maturity Amount</h3>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-300">₹{stepUpResult.futureValue.toLocaleString()}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded-lg">
                      <p className="text-sm text-blue-600 dark:text-blue-300">Total Invested</p>
                      <p className="font-semibold text-foreground">₹{stepUpResult.totalInvested.toLocaleString()}</p>
                    </div>
                    <div className="bg-purple-50 dark:bg-purple-900/30 p-3 rounded-lg">
                      <p className="text-sm text-purple-600 dark:text-purple-300">Total Returns</p>
                      <p className="font-semibold text-foreground">₹{stepUpResult.returns.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ) : <p className="text-sm text-muted-foreground">Set an initial contribution, annual increase, return estimate, and time horizon.</p>)}

              {activeCalculator === 'debt' && (
                debtCalculated ? (
                  <div className="space-y-4">
                    <div className="bg-red-50 dark:bg-red-900/30 p-4 rounded-lg">
                      <h3 className="font-semibold text-red-800 dark:text-red-300 mb-2">{debtResult.paidOff ? 'Debt-free in' : debtResult.projectionLimitReached ? 'Not paid off within the projection' : 'Payment does not reduce the balance'}</h3>
                      {debtResult.paidOff && <p className="text-2xl font-bold text-red-600 dark:text-red-300">{debtResult.years}y {debtResult.months}m</p>}
                      {!debtResult.paidOff && <p className="mt-1 text-sm text-red-700 dark:text-red-200">{debtResult.projectionLimitReached ? 'Amounts below are partial estimates across the projection period.' : 'Increase the monthly payment to cover interest and reduce the balance.'}</p>}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-orange-50 dark:bg-orange-900/30 p-3 rounded-lg">
                        <p className="text-sm text-orange-600 dark:text-orange-300">{debtResult.paidOff ? 'Total paid' : 'Paid so far'}</p>
                        <p className="font-semibold text-foreground">₹{debtResult.totalPayment.toLocaleString()}</p>
                      </div>
                      <div className="bg-yellow-50 dark:bg-yellow-900/30 p-3 rounded-lg">
                        <p className="text-sm text-yellow-600 dark:text-yellow-300">Interest accrued</p>
                        <p className="font-semibold text-foreground">₹{debtResult.totalInterest.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ) : <p className="text-sm text-muted-foreground">Enter your balance, interest rate, and monthly payment, then calculate to see your payoff estimate.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Chart Section */}
        {resultCalculated && !(activeCalculator === 'debt' && debtInputError) && (
          <Card className="mt-8 rounded-2xl">
            <CardHeader>
              <CardTitle className="font-display text-foreground">
                {activeCalculator === 'sip' && 'SIP Growth Projection'}
                {activeCalculator === 'stepup' && 'Step-up SIP Growth Projection'}
                {activeCalculator === 'debt' && 'Debt Payoff Timeline'}
              </CardTitle>
              <CardDescription className="text-muted-foreground">{activeCalculator === 'debt' ? 'Monthly remaining balance and cumulative payments using your entered rate and payment.' : 'Compare contributions with projected value by year. Investment returns are estimates and are not guaranteed.'}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80" role="group" aria-label={`${activeCalculator === 'debt' ? 'Debt payoff' : 'Investment growth'} chart. ${activeCalculator === 'debt' ? `Projected debt balance after ${debtResult.totalMonths} months is ${formatRupees(debtResult.schedule[debtResult.schedule.length - 1]?.remainingBalance ?? 0)}.` : 'Compare amount invested with projected value by year.'}`}>
                <ResponsiveContainer width="100%" height="100%">
                  {(activeCalculator === 'sip' || activeCalculator === 'stepup') ? (
                    <LineChart data={generateSIPChartData()} accessibilityLayer>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" tickFormatter={(year) => `Y${year}`} />
                      <YAxis width={72} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} />
                      <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(year) => `Year ${year}`} />
                      <Line type="monotone" dataKey="invested" stroke="#8884d8" name="Invested" />
                      <Line type="monotone" dataKey="value" stroke="#82ca9d" name="Total Value" />
                    </LineChart>
                  ) : (
                    <ComposedChart data={debtResult.schedule} accessibilityLayer>
                      <defs>
                        <linearGradient id="debtBalanceFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f18b76" stopOpacity={0.34} />
                          <stop offset="95%" stopColor="#f18b76" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" tickFormatter={(month) => month === 0 ? 'Now' : month % 12 === 0 ? `${month / 12}y` : ''} interval={0} />
                      <YAxis width={72} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} />
                      <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(month) => month === 0 ? 'Today' : `Month ${month}`} />
                      <Area type="monotone" dataKey="remainingBalance" stroke="#e66a58" fill="url(#debtBalanceFill)" strokeWidth={2.5} name="Remaining balance" />
                      <Line type="monotone" dataKey="totalPaid" stroke="#5ca9cc" strokeWidth={2} dot={false} name="Total paid" />
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>
              {activeCalculator === 'debt' && <p className="mt-2 text-xs text-muted-foreground">Interest accrued is compounded monthly for this estimate. Actual lender schedules may differ.</p>}
            </CardContent>
          </Card>
        )}
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default Calculators;
