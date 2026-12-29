
import { useState, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Settings as SettingsIcon, Bell, Shield, Check, User, Moon, Sun } from 'lucide-react';
import { z } from 'zod';
import { useAnimate, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FieldError } from '@/components/ui/field-error';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import DeleteAccountDialog from '@/components/settings/DeleteAccountDialog';
import SignedInDevices from '@/components/settings/SignedInDevices';
import PageTransition from '@/components/PageTransition';
import { useSavedFlash } from '@/hooks/useSavedFlash';

interface UserProfile {
  user_id?: string;
  name?: string;
  currency?: string;
  country?: string;
}

interface UserPreferences {
  user_id?: string;
  dashboard_show_investment?: boolean;
  dashboard_show_debt?: boolean;
  dashboard_show_news?: boolean;
  privacy_allow_data_collection?: boolean;
  privacy_show_activity_history?: boolean;
}

interface NotificationPreferences {
  user_id?: string;
  investment_changes?: boolean;
  debt_reminders?: boolean;
}

// The left index collapses into a sideways-scrolling tab row under 60rem.
const WIDE_QUERY = '(min-width: 1024px)';
const subscribeWide = (onChange: () => void) => {
  const media = window.matchMedia(WIDE_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const getWide = () => window.matchMedia(WIDE_QUERY).matches;

/** One flat card per save region: groups part with hairlines, the region's single primary sits in a tinted footer. */
const SettingsRegion = ({ children, footer }: { children: ReactNode; footer?: ReactNode }) => (
  <section className="overflow-hidden rounded-card border border-border bg-card">
    <div className="divide-y divide-border">{children}</div>
    {footer && (
      <div className="flex flex-col gap-3 border-t border-border bg-secondary px-4 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-6">
        {footer}
      </div>
    )}
  </section>
);

const SettingsGroup = ({ id, title, description, badge, children }: { id: string; title: string; description?: string; badge?: ReactNode; children: ReactNode }) => (
  <div role="group" aria-labelledby={`${id}-title`} className="px-4 pt-5 sm:px-6">
    <div className="flex items-start justify-between gap-3 pb-2">
      <div className="min-w-0">
        <h2 id={`${id}-title`} className="font-display text-lg leading-tight text-foreground">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {badge}
    </div>
    <div className="divide-y divide-border pb-2">{children}</div>
  </div>
);

/** Label left, control right. Switch rows stay inline at every width; field rows stack on a phone. */
const SettingRow = ({ htmlFor, label, description, inline = false, children }: { htmlFor: string; label: string; description?: string; inline?: boolean; children: ReactNode }) => (
  <div className={cn('flex min-h-14 gap-x-6 gap-y-2 py-3', inline ? 'items-center justify-between' : 'flex-col sm:flex-row sm:items-center sm:justify-between')}>
    <div className="min-w-0">
      <Label htmlFor={htmlFor} className="text-sm font-medium leading-5 text-foreground">{label}</Label>
      {description && <p className="mt-0.5 text-sm leading-5 text-muted-foreground">{description}</p>}
    </div>
    <div className={cn('min-w-0', inline ? 'shrink-0 px-0.5' : 'w-full sm:w-72 sm:shrink-0')}>{children}</div>
  </div>
);

const Settings = () => {
  // The alerts panel links to /settings#alerts.
  const { hash } = useLocation();
  const [section, setSection] = useState(hash === '#alerts' ? 'notifications' : 'account');
  useEffect(() => {
    if (hash === '#alerts') setSection('notifications');
  }, [hash]);
  const isWide = useSyncExternalStore(subscribeWide, getWide, () => false);
  const reduceMotion = useReducedMotion();
  const [passwordScope, animateShake] = useAnimate<HTMLFormElement>();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [saved, flashSaved] = useSavedFlash<'profile' | 'password' | 'preferences' | 'alerts'>();
  const [profile, setProfile] = useState<UserProfile>({ country: 'India', currency: 'INR' });
  const [preferences, setPreferences] = useState<UserPreferences>({});
  const [notifications, setNotifications] = useState<NotificationPreferences>({});
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [passwordFormData, setPasswordFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const { data: userData } = useQuery({
    queryKey: ['settings-data', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const [profileRes, prefsRes, notifsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('user_preferences').select('*').eq('user_id', user.id).single(),
        supabase.from('notification_preferences').select('*').eq('user_id', user.id).single(),
      ]);
      return {
        profile: profileRes.data as UserProfile | null,
        preferences: prefsRes.data as UserPreferences | null,
        notifications: notifsRes.data as NotificationPreferences | null,
      };
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (userData) {
      if (userData.profile) setProfile({ ...userData.profile, country: userData.profile.country || 'India', currency: userData.profile.currency || 'INR' });
      if (userData.preferences) setPreferences(userData.preferences);
      if (userData.notifications) setNotifications(userData.notifications);
    }
  }, [userData]);

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordFormData({
      ...passwordFormData,
      [e.target.id]: e.target.value
    });
  };

  const submitPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const passwordSchema = z.object({
      newPassword: z.string()
        .min(8, "Password must be at least 8 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/[a-z]/, "Password must contain at least one lowercase letter")
        .regex(/[0-9]/, "Password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
      confirmPassword: z.string()
    }).refine(data => data.newPassword === data.confirmPassword, {
      message: "Passwords don’t match",
      path: ["confirmPassword"]
    });

    const validationResult = passwordSchema.safeParse({
      newPassword: passwordFormData.newPassword,
      confirmPassword: passwordFormData.confirmPassword
    });

    if (!validationResult.success) {
      if (!reduceMotion && passwordScope.current) void animateShake(passwordScope.current, { x: [0, -6, 6, -3, 0] }, { duration: 0.12 });
      document.getElementById(String(validationResult.error.issues[0]?.path[0] ?? 'newPassword'))?.focus();
      const errors = validationResult.error.issues.map(e => e.message).join(', ');
      toast({
        title: "Validation error",
        description: errors,
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordFormData.newPassword
      });

      if (error) throw error;

      await supabase.rpc('log_activity', {
        p_user_id: user?.id,
        p_action: 'password_changed',
        p_description: 'User changed their password',
        p_category: 'authentication'
      });

      toast({
        title: "Success",
        description: "Password updated successfully",
      });
      flashSaved('password');
      
      setPasswordFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (error: unknown) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Unable to update password.',
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const saveProfile = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          ...profile
        }, { onConflict: 'user_id' });
      if (upsertError) throw upsertError;

      queryClient.invalidateQueries({ queryKey: ['settings-data'] });

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
      flashSaved('profile');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const savePreferences = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { error: upsertError } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: user.id,
          // theme is saved by the theme picker itself; sending the loaded value here would undo a newer choice.
          ...Object.fromEntries(Object.entries(preferences).filter(([key]) => key !== 'theme'))
        }, { onConflict: 'user_id' });
      if (upsertError) throw upsertError;

      queryClient.invalidateQueries({ queryKey: ['settings-data'] });
      queryClient.invalidateQueries({ queryKey: ['preferences'] });

      toast({
        title: "Success",
        description: "Preferences saved successfully",
      });
      flashSaved('preferences');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save preferences",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const saveNotificationPreferences = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { error: upsertError } = await supabase
        .from('notification_preferences')
        .upsert({
          user_id: user.id,
          ...notifications
        }, { onConflict: 'user_id' });
      if (upsertError) throw upsertError;

      queryClient.invalidateQueries({ queryKey: ['settings-data'] });

      toast({
        title: "Success",
        description: "Alert choices saved",
      });
      flashSaved('alerts');
    } catch (error) {
      toast({
        title: "Error",
        description: "Your alert choices were not saved. Try again.",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const logoutAllOtherDevices = async () => {
    try {
      const { error } = await supabase.auth.signOut({ scope: 'others' });
      if (error) throw error;
      
      await supabase.rpc('log_activity', {
        p_user_id: user?.id,
        p_action: 'logout_all_devices',
        p_description: 'User logged out from all other devices',
        p_category: 'authentication'
      });

      toast({
        title: "Success",
        description: "Logged out from all other devices",
      });
      
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to logout from other devices",
        variant: "destructive"
      });
    }
  };

  const newPasswordValue = passwordFormData.newPassword;
  const newPasswordWeak = newPasswordValue.length > 0 && (
    newPasswordValue.length < 8 ||
    !/[A-Z]/.test(newPasswordValue) ||
    !/[a-z]/.test(newPasswordValue) ||
    !/[0-9]/.test(newPasswordValue) ||
    !/[^A-Za-z0-9]/.test(newPasswordValue)
  );
  const confirmMismatch = passwordFormData.confirmPassword.length > 0 && passwordFormData.newPassword !== passwordFormData.confirmPassword;

  const triggerClass = 'min-h-11 flex-auto justify-center gap-2.5 rounded-control px-1.5 sm:flex-none sm:justify-start sm:px-3 max-sm:[&_svg]:hidden text-sm font-medium text-muted-foreground shadow-none hover:bg-accent hover:text-foreground data-[state=active]:bg-signal-soft data-[state=active]:text-signal-on-soft data-[state=active]:shadow-none data-[state=active]:hover:bg-signal-soft motion-reduce:transition-none';

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
        <div className="mx-auto max-w-5xl">
          <header className="mb-6 border-b border-border pb-6 sm:mb-8">
            <h1 className="font-display text-3xl tracking-[-0.03em] text-foreground sm:text-4xl">
              Settings
            </h1>
            <p className="mt-2 text-base text-muted-foreground">
              Manage your account preferences and settings.
            </p>
          </header>

          <Tabs
            value={section}
            onValueChange={setSection}
            orientation={isWide ? 'vertical' : 'horizontal'}
            className="grid min-w-0 gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12"
          >
            <TabsList
              aria-label="Settings sections"
              className="-mx-4 flex h-auto min-h-0 w-auto justify-start gap-0.5 overflow-x-auto sm:gap-1 rounded-none border-b border-border bg-transparent px-4 pb-3 pt-0 sm:mx-0 sm:px-0 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:items-stretch lg:self-start lg:overflow-visible lg:border-b-0 lg:p-0"
            >
              <TabsTrigger value="account" className={triggerClass}><User className="h-4 w-4" aria-hidden="true" />Account</TabsTrigger>
              <TabsTrigger value="security" className={triggerClass}><Shield className="h-4 w-4" aria-hidden="true" />Security</TabsTrigger>
              <TabsTrigger value="preferences" className={triggerClass}><SettingsIcon className="h-4 w-4" aria-hidden="true" />Preferences</TabsTrigger>
              <TabsTrigger value="notifications" className={triggerClass}><Bell className="h-4 w-4" aria-hidden="true" />Alerts</TabsTrigger>
            </TabsList>

            <div className="min-w-0">
              {/* Account Settings: one region, one save (both groups write the profile) */}
              <TabsContent value="account" className="mt-0 space-y-6">
                <SettingsRegion
                  footer={
                    <Button type="button" onClick={saveProfile} loading={loading} done={saved === 'profile'} className="w-full sm:w-auto">
                      {loading ? 'Saving…' : saved === 'profile' ? 'Saved' : 'Save changes'}
                    </Button>
                  }
                >
                  <SettingsGroup id="account-information" title="Account information" description="Update your basic account settings.">
                    <SettingRow htmlFor="name" label="Full name">
                      <Input
                        id="name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={profile.name || ''}
                        onChange={(e) => setProfile({...profile, name: e.target.value})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="email" label="Email address" description="Managed by your sign-in account.">
                      <Input id="email" name="email" type="email" autoComplete="email" value={user?.email || ''} disabled className="bg-secondary" />
                    </SettingRow>
                  </SettingsGroup>

                  <SettingsGroup id="regional-settings" title="Regional settings" description="Set your preferred currency and formats.">
                    <SettingRow htmlFor="currency" label="Currency">
                      <Select
                        name="currency"
                        value={profile.currency}
                        onValueChange={(value) => setProfile({...profile, currency: value})}
                      >
                        <SelectTrigger id="currency">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INR">Indian Rupee (INR)</SelectItem>
                          <SelectItem value="USD">US Dollar (USD)</SelectItem>
                          <SelectItem value="EUR">Euro (EUR)</SelectItem>
                          <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                          <SelectItem value="AUD">Australian Dollar (AUD)</SelectItem>
                          <SelectItem value="CAD">Canadian Dollar (CAD)</SelectItem>
                          <SelectItem value="JPY">Japanese Yen (JPY)</SelectItem>
                        </SelectContent>
                      </Select>
                    </SettingRow>
                    <SettingRow htmlFor="country" label="Country">
                      <Select
                        name="country"
                        value={profile.country}
                        onValueChange={(value) => setProfile({...profile, country: value})}
                      >
                        <SelectTrigger id="country">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="India">India</SelectItem>
                          <SelectItem value="United States">United States</SelectItem>
                          <SelectItem value="Canada">Canada</SelectItem>
                          <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                          <SelectItem value="Australia">Australia</SelectItem>
                          <SelectItem value="Germany">Germany</SelectItem>
                          <SelectItem value="France">France</SelectItem>
                        </SelectContent>
                      </Select>
                    </SettingRow>
                  </SettingsGroup>
                </SettingsRegion>

                <SettingsRegion>
                  <SettingsGroup id="delete-account" title="Delete account" description="Permanently delete your account and all your data">
                    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                      <p className="text-sm text-muted-foreground">
                        This action cannot be undone. All your data will be permanently deleted.
                      </p>
                      <DeleteAccountDialog />
                    </div>
                  </SettingsGroup>
                </SettingsRegion>
              </TabsContent>

              {/* Security Settings */}
              <TabsContent value="security" className="mt-0 space-y-6">
                <SettingsRegion>
                  <SettingsGroup id="change-password" title="Change password" description="Update your password to keep your account secure.">
                    <form ref={passwordScope} onSubmit={submitPasswordChange} noValidate className="max-w-md space-y-1 py-4">
                      <input type="text" name="username" autoComplete="username" value={user?.email || ''} readOnly hidden />
                      <div className="space-y-1.5">
                        <Label htmlFor="currentPassword">Current password</Label>
                        <Input
                          id="currentPassword"
                          name="currentPassword"
                          type="password"
                          autoComplete="current-password"
                          value={passwordFormData.currentPassword}
                          onChange={handlePasswordChange}
                        />
                        <p className="min-h-5" aria-hidden="true" />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="newPassword">New password</Label>
                        <Input
                          id="newPassword"
                          name="newPassword"
                          type="password"
                          autoComplete="new-password"
                          value={passwordFormData.newPassword}
                          onChange={handlePasswordChange}
                          aria-invalid={newPasswordWeak || undefined}
                          aria-describedby="newPassword-message"
                        />
                        {newPasswordWeak ? (
                          <FieldError id="newPassword-message">
                            Use at least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.
                          </FieldError>
                        ) : (
                          <p id="newPassword-message" className="min-h-5 text-sm leading-5 text-muted-foreground">
                            At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-2">
                        <Label htmlFor="confirmPassword">Confirm new password</Label>
                        <Input
                          id="confirmPassword"
                          name="confirmPassword"
                          type="password"
                          autoComplete="new-password"
                          value={passwordFormData.confirmPassword}
                          onChange={handlePasswordChange}
                          aria-invalid={confirmMismatch || undefined}
                          aria-describedby="confirmPassword-message"
                        />
                        {confirmMismatch ? (
                          <FieldError id="confirmPassword-message">Passwords don’t match. Type the new password again.</FieldError>
                        ) : (
                          <p id="confirmPassword-message" className="min-h-5" />
                        )}
                      </div>

                      <div className="flex pt-3 sm:justify-end">
                        <Button
                          type="submit"
                          loading={loading}
                          done={saved === 'password'}
                          disabled={loading || !passwordFormData.newPassword || passwordFormData.newPassword !== passwordFormData.confirmPassword}
                          className="w-full sm:w-auto"
                        >
                          {loading ? 'Updating…' : saved === 'password' ? 'Updated' : 'Update password'}
                        </Button>
                      </div>
                    </form>
                  </SettingsGroup>
                </SettingsRegion>

                <SettingsRegion>
                  <SettingsGroup
                    id="two-factor"
                    title="Two-factor authentication"
                    description="A second step when you sign in. This is not available yet."
                    badge={<Badge variant="outline" className="shrink-0">Coming soon</Badge>}
                  >
                    {null}
                  </SettingsGroup>
                </SettingsRegion>

                <SettingsRegion
                  footer={
                    <Button type="button" variant="destructive" onClick={logoutAllOtherDevices} className="w-full sm:w-auto">
                      Log out from all other devices
                    </Button>
                  }
                >
                  <SettingsGroup id="login-sessions" title="Signed-in devices" description="If you don’t recognise one, sign it out and change your password.">
                    <SignedInDevices />
                  </SettingsGroup>
                </SettingsRegion>
              </TabsContent>

              {/* Preferences Settings */}
              <TabsContent value="preferences" className="mt-0 space-y-6">
                {/* Theme saves the moment it changes (ThemeContext), so this region has no save button. */}
                <SettingsRegion>
                  <SettingsGroup id="theme-settings" title="Theme settings" description="Changes straight away and is remembered.">
                    <div className="py-4">
                      <div role="group" aria-labelledby="theme-settings-title" className="inline-flex w-full gap-1 rounded-[calc(var(--radius-input)+4px)] bg-muted p-1 sm:w-auto">
                        {([
                          { value: 'light', label: 'Light', Icon: Sun },
                          { value: 'dark', label: 'Night', Icon: Moon },
                        ] as const).map(({ value, label, Icon }) => {
                          const selected = theme === value;
                          return (
                            <button
                              key={value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setTheme(value)}
                              className={cn(
                                'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-control px-5 text-sm transition-[background-color,color,transform] duration-micro ease-dose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px motion-reduce:transition-none motion-reduce:active:translate-y-0 sm:flex-none',
                                selected ? 'bg-signal-soft font-medium text-signal-on-soft' : 'text-muted-foreground hover:bg-card hover:text-foreground'
                              )}
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                              {label}
                              {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </SettingsGroup>
                </SettingsRegion>

                {/* Dashboard and privacy both write user_preferences: one region, one save */}
                <SettingsRegion
                  footer={
                    <Button type="button" onClick={savePreferences} loading={loading} done={saved === 'preferences'} className="w-full sm:w-auto">
                      {loading ? 'Saving…' : saved === 'preferences' ? 'Saved' : 'Save preferences'}
                    </Button>
                  }
                >
                  <SettingsGroup id="dashboard-preferences" title="Dashboard" description="Choose what you see. Your net position always shows.">
                    <SettingRow htmlFor="show-investment-section" label="Investments" description="Portfolio value and holdings chart" inline>
                      <Switch
                        id="show-investment-section"
                        name="show-investment-section"
                        checked={preferences.dashboard_show_investment ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, dashboard_show_investment: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="show-debt-section" label="Debt" description="Total recorded debt" inline>
                      <Switch
                        id="show-debt-section"
                        name="show-debt-section"
                        checked={preferences.dashboard_show_debt ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, dashboard_show_debt: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="show-news-section" label="Market view and briefing" description="Closing figures, news summary and headlines" inline>
                      <Switch
                        id="show-news-section"
                        name="show-news-section"
                        checked={preferences.dashboard_show_news ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, dashboard_show_news: checked})}
                      />
                    </SettingRow>
                  </SettingsGroup>

                  <SettingsGroup id="privacy-settings" title="Privacy" description="Your History page always keeps the full record.">
                    <SettingRow htmlFor="allow-data-collection" label="Use my risk profile in AI portfolio reviews" description="Off means the AI sees only the percentages in your portfolio" inline>
                      <Switch
                        id="allow-data-collection"
                        name="allow-data-collection"
                        checked={preferences.privacy_allow_data_collection ?? false}
                        onCheckedChange={(checked) => setPreferences({...preferences, privacy_allow_data_collection: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="show-activity-history" label="Show recent activity on my Profile page" description="Useful to turn off when others can see your screen" inline>
                      <Switch
                        id="show-activity-history"
                        name="show-activity-history"
                        checked={preferences.privacy_show_activity_history ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, privacy_show_activity_history: checked})}
                      />
                    </SettingRow>
                  </SettingsGroup>
                </SettingsRegion>
              </TabsContent>

              {/* Notifications Settings: alerts and delivery both write notification_preferences: one region, one save */}
              <TabsContent value="notifications" className="mt-0 space-y-6">
                <SettingsRegion
                  footer={
                    <Button type="button" onClick={saveNotificationPreferences} loading={loading} done={saved === 'alerts'} className="w-full sm:w-auto">
                      {loading ? 'Saving…' : saved === 'alerts' ? 'Saved' : 'Save alerts'}
                    </Button>
                  }
                >
                  <SettingsGroup id="notification-preferences" title="Alerts" description="Alerts appear under the bell at the top of the page. FinSage does not send emails or push messages.">
                    <SettingRow htmlFor="investment-changes" label="Price moves of 5% or more" description="Checked when prices update at 12:00 and 00:00" inline>
                      <Switch
                        id="investment-changes"
                        name="investment-changes"
                        checked={notifications.investment_changes ?? true}
                        onCheckedChange={(checked) => setNotifications({...notifications, investment_changes: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="debt-reminders" label="Debt payment reminders" description="From 3 days before the payment day you set on a debt" inline>
                      <Switch
                        id="debt-reminders"
                        name="debt-reminders"
                        checked={notifications.debt_reminders ?? true}
                        onCheckedChange={(checked) => setNotifications({...notifications, debt_reminders: checked})}
                      />
                    </SettingRow>
                  </SettingsGroup>
                </SettingsRegion>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default Settings;
