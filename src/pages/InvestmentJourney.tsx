import { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, Check } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { clockTime } from '@/components/investments/figures';
import { cn } from '@/lib/utils';
import { revealResult } from '@/lib/revealResult';
import type { Json } from '@/integrations/supabase/types';

interface InvestmentSuggestion {
  category: string;
  allocation: number;
  options: Array<{
    name: string;
    type: string;
    risk: string;
    description: string;
  }>;
}

interface SavedOption {
  category: string;
  name: string;
  type: string;
  risk: string;
  categoryAllocation: number;
}

function getSavedOptions(value: Json): SavedOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const option = item as Record<string, Json>;
    if (typeof option.category !== 'string' || typeof option.name !== 'string' || typeof option.type !== 'string' || typeof option.risk !== 'string' || typeof option.categoryAllocation !== 'number') return [];
    return [{ category: option.category, name: option.name, type: option.type, risk: option.risk, categoryAllocation: option.categoryAllocation }];
  });
}

const InvestmentJourney = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('');
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<InvestmentSuggestion[]>([]);
  const [isExisting, setIsExisting] = useState(false);
  const [riskProfile, setRiskProfile] = useState('Moderate');
  const [selectedInvestments, setSelectedInvestments] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [generatedRiskProfile, setGeneratedRiskProfile] = useState<string | null>(null);
  // Set only after the insert resolves without an error, so the stamp never claims an unsaved plan.
  const [savedPlan, setSavedPlan] = useState<{ at: Date; count: number } | null>(null);
  const reduceMotion = useReducedMotion();

  const { data: savedPlans = [], isError: savedPlansFailed, refetch: refetchSavedPlans, isFetching: savedPlansFetching, isLoading: savedPlansLoading } = useQuery({
    queryKey: ['investment-plans', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.from('investment_plans').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    checkExistingInvestments();
    loadUserProfile();
  }, []);

  useEffect(() => {
    if (generatedRiskProfile && generatedRiskProfile !== riskProfile) {
      setSuggestions([]);
      setSelectedInvestments(new Set());
      setGeneratedRiskProfile(null);
    }
  }, [generatedRiskProfile, riskProfile]);

  const checkExistingInvestments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('investments')
        .select('id')
        .eq('user_id', user.id)
        .limit(1);

      if (error) throw error;
      setIsExisting(data && data.length > 0);
    } catch (error) {
      console.error('Error checking investments:', error);
    }
  };

  const loadUserProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('profiles')
        .select('risk_profile')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      if (data?.risk_profile && data.risk_profile !== 'Not Assessed') {
        setRiskProfile(data.risk_profile);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setIsProfileLoading(false);
    }
  };

  const generateSuggestions = () => {
    if (!amount || !frequency) {
      toast({
        title: "Missing information",
        description: "Please enter investment amount and frequency",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    setSavedPlan(null);

    // Show asset classes to research; never present specific products or return forecasts.
    let investmentPlan: InvestmentSuggestion[] = [];

    if (riskProfile === 'Conservative') {
      investmentPlan = [
        {
          category: 'Stability & liquidity',
          allocation: 40,
          options: [
            { name: 'High-quality short-duration bonds', type: 'Fixed income', risk: 'Low to medium', description: 'Research credit quality, duration, fees, and how interest-rate changes affect value.' },
            { name: 'Insured bank deposits', type: 'Cash & deposits', risk: 'Low', description: 'Compare current rates, access terms, and deposit-insurance limits.' },
          ]
        },
        {
          category: 'Capital preservation',
          allocation: 30,
          options: [
            { name: 'Government securities', type: 'Fixed income', risk: 'Low to medium', description: 'Understand maturity dates, interest-rate risk, and how you would access funds.' },
            { name: 'Recurring or fixed deposits', type: 'Cash & deposits', risk: 'Low', description: 'Check rate terms, early-withdrawal rules, and applicable protections.' },
          ]
        },
        {
          category: 'Diversified growth',
          allocation: 20,
          options: [
            { name: 'Broad-market equity funds', type: 'Diversified equities', risk: 'Medium', description: 'Compare diversification, tracking error, fees, and the possibility of losses.' },
            { name: 'Large-company shares', type: 'Equities', risk: 'Medium to high', description: 'Research concentration risk and whether your time horizon can absorb volatility.' },
          ]
        },
        {
          category: 'Diversifiers',
          allocation: 10,
          options: [
            { name: 'Gold funds or exchange-traded products', type: 'Commodities', risk: 'Medium to high', description: 'Gold prices can fall and may not provide income; check costs and structure.' },
            { name: 'Cash reserve', type: 'Cash & deposits', risk: 'Low', description: 'Consider how much near-term spending should stay readily accessible.' },
          ]
        }
      ];
    } else if (riskProfile === 'Moderate') {
      investmentPlan = [
        {
          category: 'Core diversified equities',
          allocation: 40,
          options: [
            { name: 'Broad-market equity funds', type: 'Diversified equities', risk: 'Medium to high', description: 'Compare market coverage, fees, and how long you can stay invested through downturns.' },
            { name: 'Multi-asset funds', type: 'Multi-asset', risk: 'Medium', description: 'Review the fund’s asset mix, rebalancing rules, fees, and downside risk.' },
          ]
        },
        {
          category: 'Market exposure',
          allocation: 25,
          options: [
            { name: 'Broad-market index funds', type: 'Index funds', risk: 'Medium to high', description: 'Check the index, concentration, tracking difference, and ongoing charges.' },
            { name: 'International equity funds', type: 'Diversified equities', risk: 'Medium to high', description: 'Consider currency movement, geography, fees, and tax treatment.' },
          ]
        },
        {
          category: 'Stability & liquidity',
          allocation: 20,
          options: [
            { name: 'High-quality bond funds', type: 'Fixed income', risk: 'Low to medium', description: 'Review credit quality, duration, liquidity, and fees.' },
            { name: 'Cash and short-term deposits', type: 'Cash & deposits', risk: 'Low', description: 'Compare access, deposit protections, and inflation impact.' },
          ]
        },
        {
          category: 'Additional diversifiers',
          allocation: 15,
          options: [
            { name: 'Gold funds or exchange-traded products', type: 'Commodities', risk: 'Medium to high', description: 'Prices can be volatile and provide no guaranteed income.' },
            { name: 'Real-estate investment trusts', type: 'Listed property', risk: 'Medium to high', description: 'Research property concentration, interest-rate sensitivity, and liquidity.' },
          ]
        }
      ];
    } else { // Aggressive
      investmentPlan = [
        {
          category: 'Higher-volatility equities',
          allocation: 50,
          options: [
            { name: 'Mid-cap equity funds', type: 'Diversified equities', risk: 'High', description: 'Smaller companies can have sharper price swings and limited liquidity.' },
            { name: 'Small-cap equity funds', type: 'Diversified equities', risk: 'Very high', description: 'Study drawdowns, liquidity, diversification, and a long holding horizon.' },
            { name: 'Emerging-market equity funds', type: 'Diversified equities', risk: 'High', description: 'Consider political, currency, market, and concentration risks.' },
          ]
        },
        {
          category: 'Focused equity exposure',
          allocation: 25,
          options: [
            { name: 'Sector funds', type: 'Focused equities', risk: 'High', description: 'A single sector can underperform the broader market for long periods.' },
            { name: 'Individual company shares', type: 'Equities', risk: 'High to very high', description: 'Research the business, valuation, and concentration risk before investing.' },
          ]
        },
        {
          category: 'Alternative assets',
          allocation: 15,
          options: [
            { name: 'Listed property funds', type: 'Real estate', risk: 'High', description: 'Prices can be volatile; review leverage, property exposure, and liquidity.' },
            { name: 'Commodities', type: 'Commodities', risk: 'High', description: 'Understand price swings, product structure, and lack of guaranteed returns.' },
          ]
        },
        {
          category: 'Core market exposure',
          allocation: 10,
          options: [
            { name: 'Broad-market index funds', type: 'Index funds', risk: 'Medium to high', description: 'Compare index coverage, costs, tracking, and portfolio concentration.' },
            { name: 'International equity funds', type: 'Diversified equities', risk: 'Medium to high', description: 'Account for currency, geography, taxation, and fees.' },
          ]
        }
      ];
    }

    setSuggestions(investmentPlan);
    setGeneratedRiskProfile(riskProfile);
    setIsLoading(false);
  };

  const reopenSavedPlan = (plan: typeof savedPlans[number]) => {
    const options = getSavedOptions(plan.selected_options);
    const grouped = new Map<string, InvestmentSuggestion>();
    for (const option of options) {
      const suggestion = grouped.get(option.category) ?? { category: option.category, allocation: option.categoryAllocation, options: [] };
      suggestion.options.push({ name: option.name, type: option.type, risk: option.risk, description: 'Saved topic from your research plan.' });
      grouped.set(option.category, suggestion);
    }
    setSavedPlan(null);
    setAmount(String(plan.amount));
    setFrequency(plan.frequency);
    setRiskProfile(plan.risk_profile);
    setGeneratedRiskProfile(plan.risk_profile);
    setSuggestions([...grouped.values()]);
    setSelectedInvestments(new Set(options.map((option) => `${option.category}-${option.name}`)));
  };

  useEffect(() => {
    if (suggestions.length > 0) revealResult('options-title');
  }, [suggestions]);

  const toggleInvestmentSelection = (investmentKey: string) => {
    setSavedPlan(null);
    setSelectedInvestments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(investmentKey)) {
        newSet.delete(investmentKey);
      } else {
        newSet.add(investmentKey);
      }
      return newSet;
    });
  };

  const handleProceed = async () => {
    if (isProfileLoading || generatedRiskProfile !== riskProfile) {
      toast({ title: 'Refresh your research options', description: 'Your risk profile changed. Generate options again before saving.', variant: 'destructive' });
      return;
    }
    if (!Number.isFinite(investmentAmount) || investmentAmount <= 0) {
      toast({ title: 'Enter a valid amount', description: 'The amount must be greater than zero.', variant: 'destructive' });
      return;
    }
    if (selectedInvestments.size === 0) {
      toast({
        title: "No investments selected",
        description: "Please select at least one investment option to proceed",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    setSavedPlan(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const selectedOptions = suggestions.flatMap((suggestion) =>
        suggestion.options
          .filter((option) => selectedInvestments.has(`${suggestion.category}-${option.name}`))
          .map(({ name, type, risk }) => ({ category: suggestion.category, name, type, risk, categoryAllocation: suggestion.allocation }))
      );

      const { error } = await supabase
        .from('investment_plans')
        .insert({ user_id: user.id, amount: investmentAmount, frequency, risk_profile: riskProfile, selected_options: selectedOptions });

      if (error) throw error;

      setSavedPlan({ at: new Date(), count: selectedOptions.length });
      void queryClient.invalidateQueries({ queryKey: ['investment-plans', user.id] });
      toast({ title: 'Research plan saved', description: `Saved ${selectedOptions.length} options. Your portfolio holdings were not changed.` });
    } catch (error) {
      console.error('Error saving investment plan:', error);
      toast({
        title: "Error",
        description: "Failed to save your investments. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const investmentAmount = parseFloat(amount) || 0;

  const steps = ['Set amount and schedule', 'Choose research topics', 'Save plan'];
  const currentStep = suggestions.length === 0 ? 1 : selectedInvestments.size === 0 ? 2 : 3;
  // Dose track: muted track, fill grows with scaleX (transform only).
  const trackClass = 'mt-2 h-2 overflow-hidden rounded-pill bg-muted';
  const barClass = 'h-full w-full origin-left rounded-pill motion-safe:transition-transform motion-safe:duration-long motion-safe:ease-dose';

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <main id="main-content" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-16">
        <div className="mb-6 max-w-3xl">
          <h1 className="text-3xl text-foreground sm:text-4xl">
            {isExisting ? 'Explore your next investment areas' : 'Build a risk-aware research plan'}
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Based on your {riskProfile.toLowerCase()} risk profile, explore these asset classes and risks. Your profile alone does not account for goals, time horizon, liquidity needs, or your full financial situation.
          </p>
        </div>

        <section aria-label="Plan progress" className="mb-10 max-w-md">
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <p className="font-medium text-foreground">Step {currentStep} of {steps.length}</p>
            <p className="text-muted-foreground">{steps[currentStep - 1]}</p>
          </div>
          <div
            role="progressbar"
            aria-label="Plan progress"
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={currentStep}
            aria-valuetext={`Step ${currentStep} of ${steps.length}: ${steps[currentStep - 1]}`}
            className={trackClass}
          >
            <div className={`${barClass} bg-signal`} style={{ transform: `scaleX(${currentStep / steps.length})` }} />
          </div>
          <ol className="mt-3 grid grid-cols-3 gap-3 text-sm">
            {steps.map((step, index) => {
              const stepNumber = index + 1;
              const isCurrent = stepNumber === currentStep;
              const isDone = stepNumber < currentStep;
              return (
                <li
                  key={step}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn('flex min-w-0 items-start gap-1.5 leading-5', isCurrent ? 'font-medium text-foreground' : isDone ? 'text-foreground' : 'text-muted-foreground')}
                >
                  {isDone && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                  <span className="min-w-0">
                    {step}
                    {isDone && <span className="sr-only"> (done)</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        {savedPlansFailed && savedPlans.length === 0 && (
          <div role="alert" className="mb-8 flex max-w-3xl flex-col gap-4 rounded-card border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="flex items-start gap-3 text-sm text-foreground">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" aria-hidden="true" />
              <span><span className="font-medium text-error">Error:</span> Saved research plans could not be loaded.</span>
            </p>
            <Button type="button" variant="secondary" loading={savedPlansFetching} onClick={() => refetchSavedPlans()} className="w-full shrink-0 sm:w-auto">Retry</Button>
          </div>
        )}

        {savedPlansLoading && (
          <div aria-busy="true" aria-label="Loading saved research plans" className="mb-8 border-t border-border">
            {[0, 1].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 border-b border-border py-3">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-11 w-28 rounded-control" />
              </div>
            ))}
          </div>
        )}

        {savedPlans.length > 0 && <section aria-labelledby="saved-plans-title" className="mb-10">
          <h2 id="saved-plans-title" className="text-xl text-foreground">Saved research plans</h2>
          <p className="mt-1 text-sm text-muted-foreground">Reopen a plan to review its topics. Saving again creates a new plan.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-y border-border text-left">
                  <th scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium text-muted-foreground">Plan</th>
                  <th scope="col" className="hidden whitespace-nowrap px-3 py-2.5 text-right font-medium text-muted-foreground sm:table-cell">Amount</th>
                  <th scope="col" className="hidden whitespace-nowrap px-3 py-2.5 text-right font-medium text-muted-foreground sm:table-cell">Research topics</th>
                  <th scope="col" className="hidden whitespace-nowrap px-3 py-2.5 text-right font-medium text-muted-foreground md:table-cell">Saved</th>
                  <th scope="col" className="px-3 py-2.5"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {savedPlans.map((plan) => {
                  const topicCount = getSavedOptions(plan.selected_options).length;
                  const amountLabel = `₹${Number(plan.amount).toLocaleString('en-IN')}`;
                  return (
                    <tr key={plan.id} className="border-b border-border">
                      <th scope="row" className="py-3 pl-0 pr-3 text-left align-middle font-normal sm:pl-3">
                        <span className="block font-medium text-foreground">{plan.risk_profile} profile, {plan.frequency === 'monthly' ? 'Monthly' : 'One time'}</span>
                        <span className="mt-0.5 block text-muted-foreground sm:hidden"><span className="font-figure text-sm">{amountLabel}</span>, <span className="font-figure text-sm">{topicCount}</span> research topics</span>
                      </th>
                      <td className="hidden px-3 py-3 text-right font-figure text-sm text-foreground sm:table-cell">{amountLabel}</td>
                      <td className="hidden px-3 py-3 text-right font-figure text-sm text-foreground sm:table-cell">{topicCount}</td>
                      <td className="hidden px-3 py-3 text-right font-figure text-sm text-muted-foreground md:table-cell">{new Date(plan.created_at).toLocaleDateString()}</td>
                      <td className="py-2 pl-3 pr-0 text-right sm:pr-3">
                        <Button type="button" variant="outline" disabled={isProfileLoading} onClick={() => reopenSavedPlan(plan)} >Reopen plan</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>}

        <div className="grid gap-10">
          <section aria-labelledby="details-title" className="max-w-3xl">
            <h2 id="details-title" className="text-xl text-foreground">Investment details</h2>
            <p className="mt-1 text-sm text-muted-foreground">Choose an amount and schedule to frame your research plan</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2 md:gap-6">
              <div className="space-y-2">
                <Label htmlFor="amount">Investment amount</Label>
                <div className="relative">
                  <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 font-figure text-muted-foreground">₹</span>
                  <Input
                    id="amount"
                    type="number"
                    min="1"
                    step="any"
                    inputMode="decimal"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-8 font-figure"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="frequency">Investment frequency</Label>
                <Select value={frequency} onValueChange={setFrequency}>
                  <SelectTrigger id="frequency">
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="onetime">One time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button
              type="button"
              onClick={generateSuggestions}
              className="mt-6 w-full sm:w-auto"
              loading={isLoading}
              disabled={isProfileLoading || !amount || !frequency}
            >
              {isProfileLoading ? 'Loading your risk profile…' : isLoading ? 'Preparing options…' : 'Show research options'}
            </Button>
          </section>

          {suggestions.length > 0 && (
            <>
              <section aria-labelledby="options-title">
                <h2 id="options-title" tabIndex={-1} className="scroll-mt-24 focus:outline-none text-xl text-foreground">Options to research</h2>
                <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                  Illustrative category weights for <span className="font-figure text-sm text-foreground">₹{investmentAmount.toLocaleString('en-IN')}</span> {frequency}. Select topics to save for further research; these are not buy or sell recommendations.
                </p>
                <div className="mt-4 space-y-8">
                  {suggestions.map((suggestion, index) => (
                    <div key={index} className="border-t border-border pt-4">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-lg text-foreground">{suggestion.category}</h3>
                        <span className="font-figure text-sm text-foreground">
                          {suggestion.allocation}% (₹{((investmentAmount * suggestion.allocation) / 100).toLocaleString('en-IN')})
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${suggestion.category} illustrative weight`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={suggestion.allocation}
                        className={trackClass}
                      >
                        <div className={`${barClass} bg-foreground`} style={{ transform: `scaleX(${suggestion.allocation / 100})` }} />
                      </div>

                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        {suggestion.options.map((option, optIndex) => {
                          const investmentKey = `${suggestion.category}-${option.name}`;
                          const isSelected = selectedInvestments.has(investmentKey);

                          return (
                            <div
                              key={optIndex}
                              role="checkbox"
                              tabIndex={0}
                              aria-checked={isSelected}
                              className={cn(
                                'min-h-11 cursor-pointer rounded-card border p-4 transition-colors duration-short ease-dose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                                isSelected ? 'border-signal-deep bg-signal-soft text-signal-on-soft' : 'border-border bg-card text-foreground hover:bg-accent'
                              )}
                              onClick={() => toggleInvestmentSelection(investmentKey)}
                              onKeyDown={(event) => {
                                if (event.key === ' ' || event.key === 'Enter') {
                                  event.preventDefault();
                                  toggleInvestmentSelection(investmentKey);
                                }
                              }}
                            >
                              <div className="mb-2 flex items-start justify-between gap-3">
                                <h4 className="text-base font-medium">{option.name}</h4>
                                <span aria-hidden="true" className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors duration-micro', isSelected ? 'border-signal-deep bg-signal-deep text-primary-foreground' : 'border-input')}>
                                  {isSelected && <Check className="h-3.5 w-3.5" />}
                                </span>
                              </div>
                              <div className={cn('flex justify-between gap-3 text-sm', !isSelected && 'text-muted-foreground')}>
                                <span>{option.type}</span>
                                <span>Research topic</span>
                              </div>
                              <p className={cn('mt-2 text-sm', !isSelected && 'text-muted-foreground')}>{option.description}</p>
                              <p className="mt-2 text-sm font-medium">Risk to understand: {option.risk}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section aria-label="Save research plan" className={cn('flex flex-col gap-3 rounded-card border border-border bg-secondary p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6', selectedInvestments.size > 0 && 'sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 md:bottom-4')}>
                <div>
                  <h3 className="text-lg text-foreground">
                    <span className="font-figure">{selectedInvestments.size}</span> research topic{selectedInvestments.size !== 1 ? 's' : ''} selected
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground max-sm:sr-only">
                    Save selected topics as a plan. This will not create portfolio holdings.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleProceed}
                  className="w-full shrink-0 sm:w-auto"
                  loading={isSaving}
                  disabled={selectedInvestments.size === 0}
                >
                  {isSaving ? 'Saving…' : (
                    <>
                      Save research plan
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </section>

              <div role="status" aria-live="polite">
                {savedPlan && (
                  <motion.div
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduceMotion ? 0.15 : 0.42, ease: [0.16, 1, 0.3, 1] }}
                    className="dose-label grid w-full max-w-sm gap-3 border border-border px-4 pt-4 font-body shadow-none"
                  >
                    <header className="flex justify-between gap-4 border-b border-border pb-2 text-sm text-muted-foreground">
                      <span>Research plan</span>
                      <span className="font-figure text-sm">{savedPlan.at.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    </header>
                    <p className="font-figure text-xl text-foreground">
                      {savedPlan.count} research topic{savedPlan.count !== 1 ? 's' : ''}
                    </p>
                    <p className="text-sm text-muted-foreground">Your portfolio holdings were not changed.</p>
                    <div className="dose-label__stub -mx-4 flex items-center justify-between gap-3 px-4 pb-3 pt-2 text-sm text-muted-foreground">
                      <span>Saved by you</span>
                      <motion.span
                        className="dose-stamp"
                        initial={reduceMotion ? { opacity: 0, rotate: -2 } : { opacity: 0, scale: 1.08, rotate: -2 }}
                        animate={{ opacity: 1, scale: 1, rotate: -2 }}
                        transition={{ duration: reduceMotion ? 0.15 : 0.42, ease: [0.16, 1, 0.3, 1], delay: reduceMotion ? 0 : 0.16 }}
                      >
                        Plan saved<br />at {clockTime(savedPlan.at)}
                      </motion.span>
                    </div>
                  </motion.div>
                )}
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default InvestmentJourney;
