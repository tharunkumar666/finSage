
import { Link } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { User, Mail, MapPin, Shield, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import { z } from 'zod';
import { useActivities } from '@/hooks/useActivities';
import DashboardActivity from '@/components/dashboard/DashboardActivity';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  email: z.string().trim().email("Invalid email address").max(255, "Email must be less than 255 characters"),
  country: z.string().trim().max(100, "Country must be less than 100 characters"),
  currency: z.enum(["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "INR"]),
  risk_profile: z.enum(["Conservative", "Moderate", "Aggressive", "Not Assessed"]),
  avatar_url: z.string().url().optional().or(z.literal(''))
});

const Profile = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);
  const reduceMotion = useReducedMotion();
  const [formScope, animateShake] = useAnimate<HTMLDivElement>();
  const queryClient = useQueryClient();
  const { data: activities = [], isLoading: activitiesLoading, isError: activitiesError, refetch: refetchActivities } = useActivities(8);
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    country: '',
    currency: 'USD',
    risk_profile: 'Not Assessed',
    avatar_url: ''
  });

  const loadProfile = useCallback(async () => {
    if (!user) {
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setLoadError(null);
    setProfileData({
      name: user.user_metadata?.name || '',
      email: user.email || '',
      country: '',
      currency: 'USD',
      risk_profile: 'Not Assessed',
      avatar_url: user.user_metadata?.avatar_url || ''
    });
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('name, email, country, currency, risk_profile, avatar_url')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;

      if (data) {
        setProfileData({
          name: data.name || '',
          email: user.email || data.email || '',
          country: data.country || '',
          currency: data.currency || 'USD',
          risk_profile: data.risk_profile || 'Not Assessed',
          avatar_url: data.avatar_url || ''
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      setLoadError(error instanceof Error ? error.message : 'Profile data could not be loaded.');
      toast({
        title: "Profile unavailable",
        description: error instanceof Error ? error.message : 'Profile data could not be loaded.',
        variant: "destructive"
      });
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const updateProfile = async () => {
    if (!user || profileLoading || loadError) return;

    setLoading(true);
    try {
      // Validate input data
      const validationResult = profileSchema.safeParse(profileData);
      
      if (!validationResult.success) {
        setSubmitFailed(true);
        if (!reduceMotion && formScope.current) void animateShake(formScope.current, { x: [0, -6, 6, -3, 0] }, { duration: 0.12 });
        if (validationResult.error.issues.some((issue) => issue.path[0] === 'name')) document.getElementById('name')?.focus();
        const errors = validationResult.error.issues.map(e => e.message).join(', ');
        toast({
          title: "Validation Error",
          description: errors,
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          name: validationResult.data.name,
          email: validationResult.data.email,
          country: validationResult.data.country,
          currency: validationResult.data.currency,
          risk_profile: validationResult.data.risk_profile,
          avatar_url: validationResult.data.avatar_url || ''
        }, { onConflict: 'user_id' });

      if (error) throw error;

      // Log the profile update activity
      const { error: activityError } = await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'profile_updated',
        p_description: 'User updated their profile information',
        p_category: 'profile'
      });
      if (activityError && import.meta.env.DEV) console.warn('Profile saved but activity could not be logged:', activityError.message);

      setProfileData({ ...validationResult.data, avatar_url: validationResult.data.avatar_url || '' });
      void queryClient.invalidateQueries({ queryKey: ['activities', user.id] });

      toast({
        title: "Success!",
        description: "Profile updated successfully"
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Profile not saved",
        description: error instanceof Error ? error.message : 'Your profile could not be updated. Try again.',
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const nameTooLong = profileData.name.length > 100;
  const nameInvalid = nameTooLong || (submitFailed && profileData.name.trim().length === 0);
  const nameMessage = nameTooLong
    ? 'Name must be less than 100 characters.'
    : nameInvalid
      ? 'Enter your name so we know what to call you.'
      : '';
  const fade = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 } };
  const fadeTransition = { duration: reduceMotion ? 0.15 : 0.22, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 sm:mb-8">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">
              Profile
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Account details, preferences, and recent activity.</p>
          </div>

          <div className="grid min-w-0 gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
            <aside aria-label="Profile summary" className="flex min-w-0 items-center gap-4 border-b border-border pb-6 lg:flex-col lg:items-start lg:border-b-0 lg:pb-0">
              <Avatar className="h-14 w-14 border border-border sm:h-16 sm:w-16">
                <AvatarImage src={profileData.avatar_url} alt="" />
                <AvatarFallback className="bg-secondary font-display text-lg font-semibold text-primary">
                  {(profileData.name || profileData.email || 'U').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-foreground">{profileData.name || 'Your profile'}</h2>
                <p className="mt-0.5 break-all text-sm text-muted-foreground">{profileData.email || user?.email}</p>
                <dl className="mt-3 text-sm">
                  <dt className="text-muted-foreground">Risk profile</dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Shield className="h-4 w-4 text-primary" aria-hidden="true" />
                    {profileData.risk_profile}
                  </dd>
                </dl>
              </div>
            </aside>

            <section aria-labelledby="personal-details-title" className="min-w-0 rounded-xl border border-border bg-card p-4 sm:p-6">
              <div className="mb-5">
                <h2 id="personal-details-title" className="text-lg font-semibold text-foreground">Personal details</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">Keep your account preferences up to date.</p>
              </div>

              {loadError && (
                <div role="alert" className="mb-5 flex flex-col gap-3 rounded-lg border border-destructive/30 bg-secondary p-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-destructive">Profile data could not be loaded. {loadError}</p>
                  <Button type="button" size="sm" variant="outline" onClick={() => void loadProfile()} className="shrink-0 focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px">
                    <RefreshCw className="h-4 w-4" aria-hidden="true" /> Retry
                  </Button>
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                {profileLoading ? (
                  <motion.div key="profile-skeleton" {...fade} transition={fadeTransition} role="status" aria-live="polite" className="space-y-5">
                    <span className="sr-only">Loading your profile…</span>
                    {[0, 1].map((row) => (
                      <div key={row} className="grid gap-5 sm:grid-cols-2" aria-hidden="true">
                        {[0, 1].map((cell) => (
                          <div key={cell} className="space-y-2">
                            <div className="h-4 w-24 rounded bg-muted" />
                            <div className="h-10 rounded-lg bg-muted" />
                          </div>
                        ))}
                      </div>
                    ))}
                    <div className="space-y-2" aria-hidden="true">
                      <div className="h-4 w-20 rounded bg-muted" />
                      <div className="h-10 rounded-lg bg-muted" />
                    </div>
                    <div className="h-10 w-32 rounded-lg bg-muted" aria-hidden="true" />
                  </motion.div>
                ) : (
                  <motion.form
                    key="profile-form"
                    {...fade}
                    transition={fadeTransition}
                    noValidate
                    onSubmit={(event) => { event.preventDefault(); void updateProfile(); }}
                  >
                    <div ref={formScope} className="space-y-1">
                    <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="name" className="inline-flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />Full name</Label>
                        <Input
                          id="name"
                          name="name"
                          type="text"
                          autoComplete="name"
                          disabled={loading}
                          value={profileData.name}
                          onChange={(event) => handleInputChange('name', event.target.value)}
                          aria-invalid={nameInvalid || undefined}
                          aria-describedby="name-message"
                          className={cn('rounded-lg', nameInvalid && 'border-destructive')}
                        />
                        <p id="name-message" className={cn('min-h-5 text-xs leading-5', nameInvalid ? 'text-destructive' : 'text-muted-foreground')}>{nameMessage}</p>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="email" className="inline-flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" aria-hidden="true" />Email</Label>
                        <Input id="email" name="email" type="email" autoComplete="email" value={user?.email || profileData.email} readOnly aria-describedby="email-help" className="rounded-lg bg-secondary" />
                        <p id="email-help" className="min-h-5 text-xs leading-5 text-muted-foreground">Managed by your sign-in account.</p>
                      </div>
                    </div>

                    <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="country" className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />Country <span className="font-normal text-muted-foreground">(optional)</span></Label>
                        <Select name="country" disabled={loading} value={profileData.country || undefined} onValueChange={(value) => handleInputChange('country', value)}>
                          <SelectTrigger id="country" className="rounded-lg text-base md:text-sm"><SelectValue placeholder="Choose a country" /></SelectTrigger>
                          <SelectContent>
                            {['India', 'United States', 'Canada', 'United Kingdom', 'Australia', 'Germany', 'France', 'Japan', 'Other'].map((country) => <SelectItem key={country} value={country}>{country}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <p className="min-h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="currency">Preferred currency</Label>
                        <Select name="currency" disabled={loading} value={profileData.currency} onValueChange={(value) => handleInputChange('currency', value)}>
                          <SelectTrigger id="currency" className="rounded-lg text-base md:text-sm"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="INR">INR (₹)</SelectItem><SelectItem value="USD">USD ($)</SelectItem><SelectItem value="EUR">EUR (€)</SelectItem><SelectItem value="GBP">GBP (£)</SelectItem><SelectItem value="CAD">CAD (C$)</SelectItem><SelectItem value="AUD">AUD (A$)</SelectItem><SelectItem value="JPY">JPY (¥)</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="min-h-5" aria-hidden="true" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="risk_profile">Risk profile</Label>
                      <Select name="risk_profile" disabled={loading} value={profileData.risk_profile} onValueChange={(value) => handleInputChange('risk_profile', value)}>
                        <SelectTrigger id="risk_profile" className="rounded-lg text-base md:text-sm"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Conservative">Conservative</SelectItem><SelectItem value="Moderate">Moderate</SelectItem><SelectItem value="Aggressive">Aggressive</SelectItem><SelectItem value="Not Assessed">Not assessed</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="min-h-5 text-xs leading-5 text-muted-foreground">Take the <Link to="/quiz" className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">risk quiz</Link> to review your comfort with risk.</p>
                    </div>

                    <div className="border-t border-border pt-5">
                      <Button
                        type="submit"
                        disabled={loading || profileLoading || Boolean(loadError)}
                        className="w-full rounded-lg transition-[background-color,transform] duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:active:translate-y-0 sm:w-auto"
                      >
                        {loading ? 'Saving…' : 'Save profile'}
                      </Button>
                    </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </section>
          </div>

          <section aria-label="Recent activity" className="mt-8 sm:mt-10">
            <DashboardActivity activities={activities} isLoading={activitiesLoading} isError={activitiesError} onRetry={() => void refetchActivities()} />
          </section>
        </div>
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default Profile;

