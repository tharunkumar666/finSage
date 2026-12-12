import { useState, useEffect } from 'react';
import { ArrowRight, TrendingUp, Loader2, Check, FolderOpen } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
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

  const { data: savedPlans = [], isError: savedPlansFailed, refetch: refetchSavedPlans, isFetching: savedPlansFetching } = useQuery({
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
        title: "Missing Information",
        description: "Please enter investment amount and frequency",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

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
    setAmount(String(plan.amount));
    setFrequency(plan.frequency);
    setRiskProfile(plan.risk_profile);
    setGeneratedRiskProfile(plan.risk_profile);
    setSuggestions([...grouped.values()]);
    setSelectedInvestments(new Set(options.map((option) => `${option.category}-${option.name}`)));
  };

  const toggleInvestmentSelection = (investmentKey: string) => {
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
        title: "No Investments Selected",
        description: "Please select at least one investment option to proceed",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);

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

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="mb-8 text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-primary p-3 rounded-xl">
              <TrendingUp className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {isExisting ? 'Explore your next investment areas' : 'Build a risk-aware research plan'}
          </h1>
          <p className="text-muted-foreground">
            Based on your {riskProfile.toLowerCase()} risk profile, explore these asset classes and risks. Your profile alone does not account for goals, time horizon, liquidity needs, or your full financial situation.
          </p>
        </div>

        {savedPlansFailed && savedPlans.length === 0 && <Card className="mb-6">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">Saved research plans could not be loaded.</p>
            <Button type="button" variant="outline" disabled={savedPlansFetching} onClick={() => refetchSavedPlans()}>Retry</Button>
          </CardContent>
        </Card>}

        {savedPlans.length > 0 && <Card className="mb-6">
          <CardHeader><CardTitle className="flex items-center gap-2"><FolderOpen className="h-5 w-5 text-primary" />Saved research plans</CardTitle><CardDescription>Reopen a plan to review its topics. Saving again creates a new plan.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {savedPlans.map((plan) => (
              <div key={plan.id} className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-medium text-foreground">{plan.risk_profile} profile · {plan.frequency === 'monthly' ? 'Monthly' : 'One time'}</p><p className="mt-1 text-sm text-muted-foreground">₹{Number(plan.amount).toLocaleString('en-IN')} · {getSavedOptions(plan.selected_options).length} research topics · {new Date(plan.created_at).toLocaleDateString()}</p></div>
                <Button type="button" variant="outline" disabled={isProfileLoading} onClick={() => reopenSavedPlan(plan)}>Reopen plan</Button>
              </div>
            ))}
          </CardContent>
        </Card>}

        <div className="grid gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Investment Details</CardTitle>
              <CardDescription>Choose an amount and schedule to frame your research plan</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="amount">Investment Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                    <Input
                      id="amount"
                      type="number"
                      min="1"
                      step="any"
                      inputMode="decimal"
                      placeholder="Enter amount"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="frequency">Investment Frequency</Label>
                  <Select value={frequency} onValueChange={setFrequency}>
                    <SelectTrigger id="frequency">
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="onetime">One Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button 
                onClick={generateSuggestions} 
                className="w-full mt-6"
                disabled={isLoading || isProfileLoading || !amount || !frequency}
              >
                {isProfileLoading ? 'Loading your risk profile…' : isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Preparing options...
                  </>
                ) : (
                  'Show research options'
                )}
              </Button>
            </CardContent>
          </Card>

          {suggestions.length > 0 && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Options to research</CardTitle>
                  <CardDescription>
                    Illustrative category weights for ₹{investmentAmount.toLocaleString()} {frequency}. Select topics to save for further research; these are not buy or sell recommendations.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {suggestions.map((suggestion, index) => (
                      <div key={index} className="space-y-3">
                        <div className="flex justify-between items-center">
                          <h3 className="font-semibold text-foreground">{suggestion.category}</h3>
                          <span className="text-sm font-medium text-primary">
                            {suggestion.allocation}% (₹{((investmentAmount * suggestion.allocation) / 100).toLocaleString()})
                          </span>
                        </div>
                        <Progress value={suggestion.allocation} className="h-2" />
                        
                        <div className="grid md:grid-cols-2 gap-3 mt-3">
                          {suggestion.options.map((option, optIndex) => {
                            const investmentKey = `${suggestion.category}-${option.name}`;
                            const isSelected = selectedInvestments.has(investmentKey);
                            
                            return (
                              <Card
                                key={optIndex} 
                                role="checkbox"
                                tabIndex={0}
                                aria-checked={isSelected}
                                className={`bg-muted/50 cursor-pointer transition-all ${
                                  isSelected ? 'ring-2 ring-primary' : ''
                                }`}
                                onClick={() => toggleInvestmentSelection(investmentKey)}
                                onKeyDown={(event) => {
                                  if (event.key === ' ' || event.key === 'Enter') {
                                    event.preventDefault();
                                    toggleInvestmentSelection(investmentKey);
                                  }
                                }}
                              >
                                <CardContent className="p-4">
                                  <div className="flex items-start justify-between mb-2">
                                    <h4 className="font-medium text-sm">{option.name}</h4>
                                    <span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded border ${isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground'}`}>
                                      {isSelected && <Check className="h-3 w-3" />}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>{option.type}</span>
                                    <span className="text-muted-foreground">Research topic</span>
                                  </div>
                                  <p className="mt-2 text-xs text-muted-foreground">{option.description}</p>
                                  <div className="mt-1 text-xs">
                                    <span className="font-medium text-foreground">Risk to understand: {option.risk}</span>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-primary/5">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-lg mb-1">
                        {selectedInvestments.size} Research topic{selectedInvestments.size !== 1 ? 's' : ''} Selected
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Save selected topics as a plan. This will not create portfolio holdings.
                      </p>
                    </div>
                    <Button 
                      onClick={handleProceed} 
                      size="lg"
                      disabled={selectedInvestments.size === 0 || isSaving}
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          Save research plan
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default InvestmentJourney;
