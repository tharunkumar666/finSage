
import { useState, useEffect, useCallback } from 'react';
import { User, Mail, MapPin, Shield, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />
      
      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-5xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="mb-5 sm:mb-7">
          <h1 className="mb-1 flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            <User className="h-6 w-6 text-primary" aria-hidden="true" />
            Profile
          </h1>
          <p className="text-sm text-muted-foreground">Account details, preferences, and recent activity.</p>
        </div>

        <div className="grid min-w-0 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] sm:gap-5">
          <Card className="h-fit min-w-0 border-border shadow-none">
            <CardContent className="flex items-center gap-4 p-4 sm:flex-col sm:items-start sm:p-5">
              <Avatar className="h-14 w-14 border border-primary/20 sm:h-16 sm:w-16">
                <AvatarImage src={profileData.avatar_url} alt="" />
                <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
                  {(profileData.name || profileData.email || 'U').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="truncate font-semibold text-foreground">{profileData.name || 'Your profile'}</h2>
                <p className="mt-1 break-all text-sm text-muted-foreground">{profileData.email || user?.email}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Shield className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {profileData.risk_profile}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 border-border shadow-none">
            <CardHeader className="px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
              <CardTitle className="text-base">Personal details</CardTitle>
              <CardDescription>Keep your account preferences up to date.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
              {loadError && (
                <div role="alert" className="flex flex-col gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-destructive">Profile data could not be loaded. {loadError}</p>
                  <Button type="button" size="sm" variant="outline" onClick={() => void loadProfile()}>
                    <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" /> Retry
                  </Button>
                </div>
              )}
              {profileLoading ? (
                <p role="status" className="py-5 text-sm text-muted-foreground">Loading your profile…</p>
              ) : (
                <form onSubmit={(event) => { event.preventDefault(); void updateProfile(); }} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="name" className="inline-flex items-center gap-2"><User className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Full name</Label>
                      <Input id="name" autoComplete="name" disabled={loading} value={profileData.name} onChange={(event) => handleInputChange('name', event.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="inline-flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Email</Label>
                      <Input id="email" type="email" autoComplete="email" value={user?.email || profileData.email} readOnly aria-describedby="email-help" />
                      <p id="email-help" className="text-xs text-muted-foreground">Managed by your sign-in account.</p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="country" className="inline-flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />Country <span className="font-normal text-muted-foreground">(optional)</span></Label>
                      <Select disabled={loading} value={profileData.country || undefined} onValueChange={(value) => handleInputChange('country', value)}>
                        <SelectTrigger id="country"><SelectValue placeholder="Choose a country" /></SelectTrigger>
                        <SelectContent>
                          {['India', 'United States', 'Canada', 'United Kingdom', 'Australia', 'Germany', 'France', 'Japan', 'Other'].map((country) => <SelectItem key={country} value={country}>{country}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="currency">Preferred currency</Label>
                      <Select disabled={loading} value={profileData.currency} onValueChange={(value) => handleInputChange('currency', value)}>
                        <SelectTrigger id="currency"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INR">INR (₹)</SelectItem><SelectItem value="USD">USD ($)</SelectItem><SelectItem value="EUR">EUR (€)</SelectItem><SelectItem value="GBP">GBP (£)</SelectItem><SelectItem value="CAD">CAD (C$)</SelectItem><SelectItem value="AUD">AUD (A$)</SelectItem><SelectItem value="JPY">JPY (¥)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="risk_profile">Risk profile</Label>
                    <Select disabled={loading} value={profileData.risk_profile} onValueChange={(value) => handleInputChange('risk_profile', value)}>
                      <SelectTrigger id="risk_profile"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Conservative">Conservative</SelectItem><SelectItem value="Moderate">Moderate</SelectItem><SelectItem value="Aggressive">Aggressive</SelectItem><SelectItem value="Not Assessed">Not assessed</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs leading-5 text-muted-foreground">Take the <a href="/quiz" className="font-medium text-primary underline-offset-4 hover:underline">risk quiz</a> to review your comfort with risk.</p>
                  </div>

                  <Button type="submit" disabled={loading || profileLoading || Boolean(loadError)} className="w-full sm:w-auto">
                    {loading ? 'Saving…' : 'Save profile'}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <section aria-label="Recent activity" className="mt-4 sm:mt-5">
          <DashboardActivity activities={activities} isLoading={activitiesLoading} isError={activitiesError} onRetry={() => void refetchActivities()} />
        </section>
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default Profile;

