import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Users, CreditCard, Check, ArrowRight, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { z } from 'zod';

// Validation schemas
const emergencyContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  phone: z.string().regex(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/, "Invalid phone number format"),
  email: z.string().email("Invalid email format").max(255, "Email must be less than 255 characters").optional().or(z.literal('')),
  relationship: z.string().min(1, "Relationship is required").max(50, "Relationship must be less than 50 characters")
});

const bankAccountSchema = z.object({
  bankName: z.string().trim().min(1, "Bank name is required").max(100, "Bank name must be less than 100 characters"),
  accountType: z.string().min(1, "Account type is required"),
  accountNumberLastFour: z.string().regex(/^[0-9]{4}$/, "Must be exactly 4 digits")
});

const ProfileCompletion = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [profileReadState, setProfileReadState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [currentStep, setCurrentStep] = useState(1);
  const reduceMotion = useReducedMotion();
  const [stepScope, animateShake] = useAnimate<HTMLDivElement>();
  const signalSubmitFailure = (fieldId?: string) => {
    if (!reduceMotion && stepScope.current) void animateShake(stepScope.current, { x: [0, -6, 6, -3, 0] }, { duration: 0.12 });
    if (fieldId) document.getElementById(fieldId)?.focus();
  };

  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    dateOfBirth: '',
    country: '',
    currency: '',
  });
  
  const [emergencyContact, setEmergencyContact] = useState({
    name: '',
    relationship: '',
    phone: '',
    email: ''
  });
  
  const [bankAccount, setBankAccount] = useState({
    bankName: '',
    accountType: '',
    accountNumberLastFour: ''
  });
  
  const [completionSteps, setCompletionSteps] = useState({
    basicInfo: false,
    emergencyContact: false,
    bankAccount: false
  });

  useEffect(() => {
    if (user) {
      loadProfileData();
    }
  }, [user]);

  const loadProfileData = async () => {
    if (!user) return;

    try {
      // Load profile data
      setProfileReadState('loading');
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      if (profileError) {
        setProfileReadState('failed');
        throw profileError;
      }
      setProfileReadState('ready');

      if (profile) {
        setProfileData({
          name: profile.name || '',
          phone: '', // Profile table doesn't have phone field
          dateOfBirth: '', // Profile table doesn't have date_of_birth field
          country: profile.country || '',
          currency: profile.currency || 'USD'
        });
        setCompletionSteps(prev => ({ 
          ...prev, 
          basicInfo: !!(profile.name && profile.country) 
        }));
      }

      // Check emergency contacts
      const { data: emergencyContacts } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('user_id', user.id)
        .limit(1);

      if (emergencyContacts && emergencyContacts.length > 0) {
        setCompletionSteps(prev => ({ ...prev, emergencyContact: true }));
      }

      // Check bank accounts
      const { data: bankAccounts } = await supabase
        .from('bank_accounts')
        .select('*')
        .eq('user_id', user.id)
        .limit(1);

      if (bankAccounts && bankAccounts.length > 0) {
        setCompletionSteps(prev => ({ ...prev, bankAccount: true }));
      }

      // Log profile completion page view
      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'profile_completion_viewed',
        p_description: 'User viewed profile completion page',
        p_category: 'profile'
      });

    } catch (error) {
      console.error('Error loading profile data:', error);
    }
  };

  const saveBasicInfo = async () => {
    if (!user || profileReadState !== 'ready' || !profileData.currency) return;
    setLoading(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          name: profileData.name,
          country: profileData.country,
          currency: profileData.currency
        }, { onConflict: 'user_id' });
      if (error) throw error;

      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'profile_basic_info_updated',
        p_description: 'Basic profile information updated',
        p_category: 'profile',
        p_metadata: { country: profileData.country, currency: profileData.currency }
      });

      setCompletionSteps(prev => ({ ...prev, basicInfo: true }));
      setCurrentStep(2);
      
      toast({
        title: "Profile Updated",
        description: "Your basic information has been saved.",
      });
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: "Error",
        description: "Failed to save profile information.",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const saveEmergencyContact = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // Validate input
      const validationResult = emergencyContactSchema.safeParse(emergencyContact);

      if (!validationResult.success) {
        const emergencyFieldIds: Record<string, string> = { name: 'emergency-name', relationship: 'relationship', phone: 'emergency-phone', email: 'emergency-email' };
        signalSubmitFailure(emergencyFieldIds[String(validationResult.error.issues[0]?.path[0])]);
        const errors = validationResult.error.issues.map(e => e.message).join(', ');
        toast({
          title: "Validation Error",
          description: errors,
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      const { error: insertError } = await supabase
        .from('emergency_contacts')
        .insert({
          user_id: user.id,
          name: validationResult.data.name,
          relationship: validationResult.data.relationship,
          phone: validationResult.data.phone,
          email: validationResult.data.email || null,
          is_primary: true
        });
      if (insertError) throw insertError;

      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'emergency_contact_added',
        p_description: 'Emergency contact added',
        p_category: 'profile',
        p_metadata: { relationship: validationResult.data.relationship }
      });

      setCompletionSteps(prev => ({ ...prev, emergencyContact: true }));
      setCurrentStep(3);
      
      toast({
        title: "Emergency Contact Added",
        description: "Your emergency contact has been saved.",
      });
    } catch (error) {
      console.error('Error saving emergency contact:', error);
      toast({
        title: "Error",
        description: "Failed to save emergency contact.",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const saveBankAccount = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // Validate input
      const validationResult = bankAccountSchema.safeParse(bankAccount);

      if (!validationResult.success) {
        const bankFieldIds: Record<string, string> = { bankName: 'bank-name', accountType: 'account-type', accountNumberLastFour: 'account-last-four' };
        signalSubmitFailure(bankFieldIds[String(validationResult.error.issues[0]?.path[0])]);
        const errors = validationResult.error.issues.map(e => e.message).join(', ');
        toast({
          title: "Validation Error",
          description: errors,
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      const { error: insertError } = await supabase
        .from('bank_accounts')
        .insert({
          user_id: user.id,
          bank_name: validationResult.data.bankName,
          account_type: validationResult.data.accountType,
          account_number_last_four: validationResult.data.accountNumberLastFour,
          is_primary: true
        });
      if (insertError) throw insertError;

      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'bank_account_connected',
        p_description: 'Bank account connected',
        p_category: 'account',
        p_metadata: { bank_name: validationResult.data.bankName, account_type: validationResult.data.accountType }
      });

      setCompletionSteps(prev => ({ ...prev, bankAccount: true }));
      
      toast({
        title: "Bank Account Connected",
        description: "Your bank account has been connected.",
      });
    } catch (error) {
      console.error('Error saving bank account:', error);
      toast({
        title: "Error",
        description: "Failed to connect bank account.",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const completionPercentage = Object.values(completionSteps).filter(Boolean).length * 33.33;
  const allStepsCompleted = Object.values(completionSteps).every(Boolean);

  const completedCount = Object.values(completionSteps).filter(Boolean).length;
  const steps = [
    { step: 1, label: 'Basic information', done: completionSteps.basicInfo },
    { step: 2, label: 'Emergency contact', done: completionSteps.emergencyContact },
    { step: 3, label: 'Bank account', done: completionSteps.bankAccount },
  ];
  const currentLabel = steps[currentStep - 1]?.label ?? '';

  const basicInfoMissing = !profileData.name || !profileData.country || !profileData.currency;
  const emergencyPhoneInvalid = emergencyContact.phone.length > 0 && !emergencyContactSchema.shape.phone.safeParse(emergencyContact.phone).success;
  const emergencyEmailInvalid = emergencyContact.email.length > 0 && !emergencyContactSchema.shape.email.safeParse(emergencyContact.email).success;
  const lastFourInvalid = bankAccount.accountNumberLastFour.length > 0 && !bankAccountSchema.shape.accountNumberLastFour.safeParse(bankAccount.accountNumberLastFour).success;

  const stepMotion = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 } };
  const stepTransition = { duration: reduceMotion ? 0.15 : 0.22, ease: [0.16, 1, 0.3, 1] as const };

  const fieldClass = (invalid: boolean) => cn('rounded-lg', invalid && 'border-destructive');
  const messageClass = (invalid: boolean) => cn('min-h-5 text-xs leading-5', invalid ? 'text-destructive' : 'text-muted-foreground');
  const pressable = 'rounded-lg transition-[background-color,transform] duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:active:translate-y-0';

  return (
    <div className="min-h-dvh bg-background">
      <Header />

      <main id="main-content" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-16">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 sm:mb-8">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">
              Complete your profile
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Finish setting up your account to get the most out of FinSage.
            </p>
          </div>

          {/* Progress: step list plus a determinate bar driven by completionSteps */}
          <section aria-label="Completion progress" className="mb-6 border-b border-border pb-6">
            <div className="mb-2 flex items-baseline justify-between gap-4 text-sm">
              <span className="font-medium text-foreground">Step {currentStep} of 3</span>
              <span className="tabular-nums text-muted-foreground">{completedCount} of 3 complete</span>
            </div>
            <div
              role="progressbar"
              aria-label="Profile completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(completionPercentage)}
              className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                style={{ transform: `scaleX(${completedCount / 3})` }}
              />
            </div>

            <ol className="mt-4 grid grid-cols-3 gap-2">
              {steps.map(({ step, label, done }) => {
                const isCurrent = currentStep === step;
                return (
                  <li key={step}>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(step)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={cn(
                        'flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
                        isCurrent ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                          isCurrent
                            ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                            : done
                              ? 'bg-primary text-primary-foreground'
                              : 'border border-border text-muted-foreground'
                        )}
                      >
                        {done && !isCurrent ? <Check className="h-3.5 w-3.5" /> : step}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{label}</span>
                        <span className="block text-xs text-muted-foreground">{done ? 'Done' : 'To do'}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Peak-end: one calm confirmation and the next step */}
          <AnimatePresence initial={false}>
            {allStepsCompleted && (
              <motion.section
                key="all-done"
                {...stepMotion}
                transition={stepTransition}
                role="status"
                className="mb-6 flex flex-col gap-4 rounded-xl border border-border bg-secondary p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">Your profile is set up</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">All three steps are done.</p>
                  </div>
                </div>
                <Button type="button" onClick={() => navigate('/dashboard')} className={cn(pressable, 'w-full sm:w-auto')}>
                  Continue to dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </motion.section>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            <motion.section
              key={currentStep}
              {...stepMotion}
              transition={stepTransition}
              aria-labelledby="step-title"
              className="rounded-xl border border-border bg-card p-4 sm:p-6"
            >
              <div ref={stepScope}>
                <div className="mb-5">
                  <p className="text-sm text-muted-foreground">Step {currentStep} of 3</p>
                  <h2 id="step-title" className="mt-0.5 flex items-center gap-2 text-lg font-semibold text-foreground">
                    {currentStep === 1 && <User className="h-5 w-5 text-primary" aria-hidden="true" />}
                    {currentStep === 2 && <Users className="h-5 w-5 text-primary" aria-hidden="true" />}
                    {currentStep === 3 && <CreditCard className="h-5 w-5 text-primary" aria-hidden="true" />}
                    {currentStep === 3 ? 'Connect bank account' : currentLabel}
                    {steps[currentStep - 1]?.done && <span className="inline-flex items-center gap-1 text-sm font-medium text-success"><Check className="h-4 w-4" aria-hidden="true" />Done</span>}
                  </h2>
                  {currentStep === 2 && <p className="mt-1 text-sm text-muted-foreground">Add someone to contact in case of emergency.</p>}
                  {currentStep === 3 && <p className="mt-1 text-sm text-muted-foreground">Connect your bank account for better financial tracking.</p>}
                </div>

                {/* Step 1: Basic Information */}
                {currentStep === 1 && (
                  <div className="space-y-1">
                    <div className="grid gap-x-5 gap-y-1 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="name">Full name</Label>
                        <Input
                          id="name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          value={profileData.name}
                          onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                          aria-required="true"
                          className="rounded-lg"
                        />
                        <p className="min-h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="phone">Phone number <span className="font-normal text-muted-foreground">(optional)</span></Label>
                        <Input
                          id="phone"
                          name="phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={profileData.phone}
                          onChange={(e) => setProfileData({...profileData, phone: e.target.value})}
                          className="rounded-lg"
                        />
                        <p className="min-h-5" aria-hidden="true" />
                      </div>
                    </div>

                    <div className="grid gap-x-5 gap-y-1 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="dob">Date of birth <span className="font-normal text-muted-foreground">(optional)</span></Label>
                        <Input
                          id="dob"
                          name="dob"
                          type="date"
                          autoComplete="bday"
                          value={profileData.dateOfBirth}
                          onChange={(e) => setProfileData({...profileData, dateOfBirth: e.target.value})}
                          className="rounded-lg"
                        />
                        <p className="min-h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="country">Country</Label>
                        <Select name="country" value={profileData.country} onValueChange={(value) => setProfileData({...profileData, country: value})}>
                          <SelectTrigger id="country" aria-required="true" className="rounded-lg text-base md:text-sm">
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="United States">United States</SelectItem>
                            <SelectItem value="Canada">Canada</SelectItem>
                            <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                            <SelectItem value="Australia">Australia</SelectItem>
                            <SelectItem value="Germany">Germany</SelectItem>
                            <SelectItem value="France">France</SelectItem>
                            <SelectItem value="India">India</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="min-h-5" aria-hidden="true" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="currency">Preferred currency</Label>
                      <Select name="currency" value={profileData.currency} onValueChange={(value) => setProfileData({...profileData, currency: value})}>
                        <SelectTrigger id="currency" aria-required="true" className="rounded-lg text-base md:text-sm">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">US Dollar (USD)</SelectItem>
                          <SelectItem value="EUR">Euro (EUR)</SelectItem>
                          <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                          <SelectItem value="CAD">Canadian Dollar (CAD)</SelectItem>
                          <SelectItem value="AUD">Australian Dollar (AUD)</SelectItem>
                          <SelectItem value="INR">Indian Rupee (INR)</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="min-h-5" aria-hidden="true" />
                    </div>

                    {profileReadState === 'failed' && (
                      <div role="alert" className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-secondary p-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-destructive">Your saved profile could not be loaded, so saving is paused to protect it.</p>
                        <Button type="button" size="sm" variant="outline" onClick={() => void loadProfileData()} className={cn(pressable, 'shrink-0')}>
                          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Retry
                        </Button>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 border-t border-border pt-5 sm:flex-row sm:items-center sm:gap-4">
                      <Button
                        type="button"
                        onClick={saveBasicInfo}
                        disabled={loading || profileReadState !== 'ready' || !profileData.name || !profileData.country || !profileData.currency}
                        aria-describedby="basic-info-status"
                        className={cn(pressable, 'w-full sm:w-auto')}
                      >
                        {loading ? 'Saving…' : 'Save and continue'}
                      </Button>
                      <p id="basic-info-status" aria-live="polite" className="min-h-5 text-xs leading-5 text-muted-foreground">
                        {profileReadState === 'loading'
                          ? 'Loading your saved details…'
                          : profileReadState === 'ready' && basicInfoMissing
                            ? 'Name, country and currency are needed to continue.'
                            : ''}
                      </p>
                    </div>
                  </div>
                )}

                {/* Step 2: Emergency Contact */}
                {currentStep === 2 && (
                  !completionSteps.emergencyContact ? (
                    <div className="space-y-1">
                      <div className="grid gap-x-5 gap-y-1 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="emergency-name">Contact name</Label>
                          <Input
                            id="emergency-name"
                            name="emergency-name"
                            type="text"
                            autoComplete="off"
                            value={emergencyContact.name}
                            onChange={(e) => setEmergencyContact({...emergencyContact, name: e.target.value})}
                            maxLength={100}
                            aria-required="true"
                            className="rounded-lg"
                          />
                          <p className="min-h-5" aria-hidden="true" />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="relationship">Relationship</Label>
                          <Select name="relationship" value={emergencyContact.relationship} onValueChange={(value) => setEmergencyContact({...emergencyContact, relationship: value})}>
                            <SelectTrigger id="relationship" aria-required="true" className="rounded-lg text-base md:text-sm">
                              <SelectValue placeholder="Select relationship" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Spouse">Spouse</SelectItem>
                              <SelectItem value="Parent">Parent</SelectItem>
                              <SelectItem value="Sibling">Sibling</SelectItem>
                              <SelectItem value="Child">Child</SelectItem>
                              <SelectItem value="Friend">Friend</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="min-h-5" aria-hidden="true" />
                        </div>
                      </div>

                      <div className="grid gap-x-5 gap-y-1 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="emergency-phone">Phone number</Label>
                          <Input
                            id="emergency-phone"
                            name="emergency-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="off"
                            value={emergencyContact.phone}
                            onChange={(e) => setEmergencyContact({...emergencyContact, phone: e.target.value})}
                            maxLength={20}
                            aria-required="true"
                            aria-invalid={emergencyPhoneInvalid || undefined}
                            aria-describedby="emergency-phone-message"
                            className={fieldClass(emergencyPhoneInvalid)}
                          />
                          <p id="emergency-phone-message" className={messageClass(emergencyPhoneInvalid)}>
                            {emergencyPhoneInvalid ? 'Enter a phone number, like +91 98765 43210.' : ''}
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="emergency-email">Email <span className="font-normal text-muted-foreground">(optional)</span></Label>
                          <Input
                            id="emergency-email"
                            name="emergency-email"
                            type="email"
                            inputMode="email"
                            autoComplete="off"
                            value={emergencyContact.email}
                            onChange={(e) => setEmergencyContact({...emergencyContact, email: e.target.value})}
                            maxLength={255}
                            aria-invalid={emergencyEmailInvalid || undefined}
                            aria-describedby="emergency-email-message"
                            className={fieldClass(emergencyEmailInvalid)}
                          />
                          <p id="emergency-email-message" className={messageClass(emergencyEmailInvalid)}>
                            {emergencyEmailInvalid ? 'Enter an email like name@example.com.' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 border-t border-border pt-5 sm:flex-row">
                        <Button
                          type="button"
                          onClick={saveEmergencyContact}
                          disabled={loading || !emergencyContact.name || !emergencyContact.relationship || !emergencyContact.phone}
                          className={cn(pressable, 'w-full sm:w-auto')}
                        >
                          {loading ? 'Saving…' : 'Save and continue'}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setCurrentStep(3)} className={cn(pressable, 'w-full sm:w-auto')}>
                          Skip for now
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <Check className="h-4 w-4 text-success" aria-hidden="true" />
                        Emergency contact added successfully
                      </p>
                      <Button type="button" variant={allStepsCompleted ? 'outline' : 'default'} onClick={() => setCurrentStep(3)} className={cn(pressable, 'w-full sm:w-auto')}>
                        Continue
                      </Button>
                    </div>
                  )
                )}

                {/* Step 3: Bank Account */}
                {currentStep === 3 && (
                  !completionSteps.bankAccount ? (
                    <div className="space-y-1">
                      <div className="grid gap-x-5 gap-y-1 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="bank-name">Bank name</Label>
                          <Input
                            id="bank-name"
                            name="bank-name"
                            type="text"
                            autoComplete="off"
                            value={bankAccount.bankName}
                            onChange={(e) => setBankAccount({...bankAccount, bankName: e.target.value})}
                            placeholder="e.g., Chase, Bank of America"
                            maxLength={100}
                            aria-required="true"
                            className="rounded-lg"
                          />
                          <p className="min-h-5" aria-hidden="true" />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="account-type">Account type</Label>
                          <Select name="account-type" value={bankAccount.accountType} onValueChange={(value) => setBankAccount({...bankAccount, accountType: value})}>
                            <SelectTrigger id="account-type" aria-required="true" className="rounded-lg text-base md:text-sm">
                              <SelectValue placeholder="Select account type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="checking">Checking</SelectItem>
                              <SelectItem value="savings">Savings</SelectItem>
                              <SelectItem value="credit">Credit</SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="min-h-5" aria-hidden="true" />
                        </div>
                      </div>

                      <div className="space-y-1.5 md:max-w-[calc(50%-0.625rem)]">
                        <Label htmlFor="account-last-four">Last 4 digits of account number</Label>
                        <Input
                          id="account-last-four"
                          name="account-last-four"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={bankAccount.accountNumberLastFour}
                          onChange={(e) => setBankAccount({...bankAccount, accountNumberLastFour: e.target.value.slice(0, 4)})}
                          placeholder="1234"
                          maxLength={4}
                          aria-required="true"
                          aria-invalid={lastFourInvalid || undefined}
                          aria-describedby="account-last-four-message"
                          className={cn(fieldClass(lastFourInvalid), 'tabular-nums')}
                        />
                        <p id="account-last-four-message" className={messageClass(lastFourInvalid)}>
                          {lastFourInvalid ? 'Enter exactly 4 digits.' : ''}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 border-t border-border pt-5 sm:flex-row">
                        <Button
                          type="button"
                          onClick={saveBankAccount}
                          disabled={loading || !bankAccount.bankName || !bankAccount.accountType || bankAccount.accountNumberLastFour.length !== 4}
                          className={cn(pressable, 'w-full sm:w-auto')}
                        >
                          {loading ? 'Connecting…' : 'Connect account'}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => navigate('/dashboard')} className={cn(pressable, 'w-full sm:w-auto')}>
                          Skip for now
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <Check className="h-4 w-4 text-success" aria-hidden="true" />
                        Bank account connected successfully
                      </p>
                      <Button type="button" variant={allStepsCompleted ? 'outline' : 'default'} onClick={() => navigate('/dashboard')} className={cn(pressable, 'w-full sm:w-auto')}>
                        Go to dashboard
                      </Button>
                    </div>
                  )
                )}
              </div>
            </motion.section>
          </AnimatePresence>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ProfileCompletion;
