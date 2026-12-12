
import { useState, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { Settings as SettingsIcon, Bell, Shield, Check, User, Trash2, Smartphone, Monitor, Moon, Sun } from 'lucide-react';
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';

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
  dashboard_show_calculator?: boolean;
  privacy_allow_data_collection?: boolean;
  privacy_allow_marketing?: boolean;
  privacy_show_activity_history?: boolean;
}

interface NotificationPreferences {
  user_id?: string;
  market_updates?: boolean;
  investment_changes?: boolean;
  debt_reminders?: boolean;
  newsletters?: boolean;
  email_frequency?: string;
  push_frequency?: string;
}

interface LoginSession {
  id: string;
  is_current?: boolean;
  device_info?: string;
  ip_address?: string;
  location?: string;
  last_active: string;
}

// The left index collapses into a sideways-scrolling tab row under 60rem.
const WIDE_QUERY = '(min-width: 60rem)';
const subscribeWide = (onChange: () => void) => {
  const media = window.matchMedia(WIDE_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const getWide = () => window.matchMedia(WIDE_QUERY).matches;

/** One card per save region; groups inside part with hairlines; the region's single primary sits in the footer. */
const SettingsRegion = ({ children, footer }: { children: ReactNode; footer?: ReactNode }) => (
  <section className="rounded-xl border border-border bg-card">
    <div className="divide-y divide-border">{children}</div>
    {footer && <div className="border-t border-border px-4 py-4 sm:px-6">{footer}</div>}
  </section>
);

const SettingsGroup = ({ id, title, description, badge, children }: { id: string; title: string; description?: string; badge?: ReactNode; children: ReactNode }) => (
  <div role="group" aria-labelledby={`${id}-title`} className="px-4 pt-4 sm:px-6 sm:pt-5">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={`${id}-title`} className="text-lg font-semibold text-foreground">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {badge}
    </div>
    <div className="divide-y divide-border pb-1">{children}</div>
  </div>
);

/** Label left, control right. Switch rows stay inline at every width; field rows stack on a phone. */
const SettingRow = ({ htmlFor, label, description, inline = false, children }: { htmlFor: string; label: string; description?: string; inline?: boolean; children: ReactNode }) => (
  <div className={cn('flex min-h-14 gap-x-6 gap-y-2 py-3', inline ? 'items-center justify-between' : 'flex-col sm:flex-row sm:items-center sm:justify-between')}>
    <div className="min-w-0">
      <Label htmlFor={htmlFor} className="text-sm font-medium leading-5 text-foreground">{label}</Label>
      {description && <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{description}</p>}
    </div>
    <div className={cn('min-w-0', inline ? 'shrink-0' : 'w-full sm:w-auto')}>{children}</div>
  </div>
);

const Settings = () => {
  const isWide = useSyncExternalStore(subscribeWide, getWide, () => false);
  const reduceMotion = useReducedMotion();
  const [passwordScope, animateShake] = useAnimate<HTMLFormElement>();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({});
  const [preferences, setPreferences] = useState<UserPreferences>({});
  const [notifications, setNotifications] = useState<NotificationPreferences>({});
  const [loginSessions, setLoginSessions] = useState<LoginSession[]>([]);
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
      const [profileRes, prefsRes, notifsRes, sessionsRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('user_preferences').select('*').eq('user_id', user.id).single(),
        supabase.from('notification_preferences').select('*').eq('user_id', user.id).single(),
        supabase.from('login_sessions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      ]);
      return {
        profile: profileRes.data as UserProfile | null,
        preferences: prefsRes.data as UserPreferences | null,
        notifications: notifsRes.data as NotificationPreferences | null,
        sessions: (sessionsRes.data ?? []) as LoginSession[],
      };
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (userData) {
      if (userData.profile) setProfile(userData.profile);
      if (userData.preferences) setPreferences(userData.preferences);
      if (userData.notifications) setNotifications(userData.notifications);
      setLoginSessions(userData.sessions);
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
        title: "Validation Error",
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

      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'profile_updated',
        p_description: 'Profile information updated',
        p_category: 'profile'
      });

      queryClient.invalidateQueries({ queryKey: ['settings-data'] });

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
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
          ...preferences
        }, { onConflict: 'user_id' });
      if (upsertError) throw upsertError;

      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'preferences_updated',
        p_description: 'User preferences updated',
        p_category: 'settings'
      });

      queryClient.invalidateQueries({ queryKey: ['settings-data'] });

      toast({
        title: "Success",
        description: "Preferences saved successfully",
      });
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

      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'notification_preferences_updated',
        p_description: 'Notification preferences updated',
        p_category: 'settings'
      });

      queryClient.invalidateQueries({ queryKey: ['settings-data'] });

      toast({
        title: "Success",
        description: "Notification preferences saved successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save notification preferences",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const deleteAccount = async () => {
    if (!user) return;

    try {
      await supabase.rpc('log_activity', {
        p_user_id: user.id,
        p_action: 'account_deletion_requested',
        p_description: 'User requested account deletion',
        p_category: 'account'
      });

      toast({
        title: "Account Deletion Requested",
        description: "Your account deletion request has been submitted. You will receive an email with further instructions.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to request account deletion",
        variant: "destructive"
      });
    }
  };

  const logoutAllOtherDevices = async () => {
    try {
      await supabase.auth.signOut({ scope: 'others' });
      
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
      
      queryClient.invalidateQueries({ queryKey: ['settings-data'] });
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
  const otherSessions = loginSessions.filter(session => !session.is_current);

  const pressable = 'rounded-lg transition-[background-color,color,transform] duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed motion-reduce:transition-none motion-reduce:active:translate-y-0';
  const destructiveOutline = 'border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive';
  const triggerClass = 'min-h-11 shrink-0 justify-start gap-2 rounded-lg px-3 py-2 text-muted-foreground shadow-none transition-colors duration-[120ms] hover:text-foreground data-[state=active]:bg-secondary data-[state=active]:text-primary data-[state=active]:shadow-none motion-reduce:transition-none';

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 sm:mb-8">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">
              Settings
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your account preferences and settings.
            </p>
          </div>

          <Tabs
            defaultValue="account"
            orientation={isWide ? 'vertical' : 'horizontal'}
            className="grid min-w-0 gap-6 min-[60rem]:grid-cols-[12rem_minmax(0,1fr)] min-[60rem]:gap-10"
          >
            <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-1 pb-2 min-[60rem]:overflow-visible min-[60rem]:sticky min-[60rem]:top-24 min-[60rem]:flex-col min-[60rem]:items-stretch min-[60rem]:self-start min-[60rem]:border-b-0 min-[60rem]:pb-0">
              <TabsTrigger value="account" className={triggerClass}><User className="h-4 w-4" aria-hidden="true" />Account</TabsTrigger>
              <TabsTrigger value="security" className={triggerClass}><Shield className="h-4 w-4" aria-hidden="true" />Security</TabsTrigger>
              <TabsTrigger value="preferences" className={triggerClass}><SettingsIcon className="h-4 w-4" aria-hidden="true" />Preferences</TabsTrigger>
              <TabsTrigger value="notifications" className={triggerClass}><Bell className="h-4 w-4" aria-hidden="true" />Notifications</TabsTrigger>
            </TabsList>

            <div className="min-w-0">
              {/* Account Settings: one region, one save (both groups write the profile) */}
              <TabsContent value="account" className="mt-0 space-y-6">
                <SettingsRegion
                  footer={
                    <Button type="button" onClick={saveProfile} disabled={loading} className={cn(pressable, 'w-full sm:w-auto')}>
                      {loading ? 'Saving…' : 'Save changes'}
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
                        className="rounded-lg sm:w-72"
                      />
                    </SettingRow>
                    <SettingRow htmlFor="email" label="Email address" description="Managed by your sign-in account.">
                      <Input id="email" name="email" type="email" autoComplete="email" value={user?.email || ''} disabled className="rounded-lg sm:w-72" />
                    </SettingRow>
                  </SettingsGroup>

                  <SettingsGroup id="regional-settings" title="Regional settings" description="Set your preferred currency and formats.">
                    <SettingRow htmlFor="currency" label="Currency">
                      <Select
                        name="currency"
                        value={profile.currency || 'USD'}
                        onValueChange={(value) => setProfile({...profile, currency: value})}
                      >
                        <SelectTrigger id="currency" className="rounded-lg text-base md:text-sm sm:w-72">
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="USD">US Dollar (USD)</SelectItem>
                          <SelectItem value="EUR">Euro (EUR)</SelectItem>
                          <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                          <SelectItem value="INR">Indian Rupee (INR)</SelectItem>
                          <SelectItem value="AUD">Australian Dollar (AUD)</SelectItem>
                          <SelectItem value="CAD">Canadian Dollar (CAD)</SelectItem>
                          <SelectItem value="JPY">Japanese Yen (JPY)</SelectItem>
                        </SelectContent>
                      </Select>
                    </SettingRow>
                    <SettingRow htmlFor="country" label="Country">
                      <Select
                        name="country"
                        value={profile.country || 'United States'}
                        onValueChange={(value) => setProfile({...profile, country: value})}
                      >
                        <SelectTrigger id="country" className="rounded-lg text-base md:text-sm sm:w-72">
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
                    </SettingRow>
                  </SettingsGroup>
                </SettingsRegion>

                <SettingsRegion>
                  <SettingsGroup id="delete-account" title="Delete account" description="Permanently delete your account and all your data">
                    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-muted-foreground">
                        This action cannot be undone. All your data will be permanently deleted.
                      </p>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button type="button" variant="outline" className={cn(pressable, destructiveOutline, 'w-full shrink-0 sm:w-auto')}>
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Delete account
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete your account
                              and remove your data from our servers.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-lg">Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={deleteAccount} className="rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-2 focus-visible:ring-ring">
                              Delete Account
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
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
                          className="rounded-lg"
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
                          className={cn('rounded-lg', newPasswordWeak && 'border-destructive')}
                        />
                        <p id="newPassword-message" className={cn('min-h-5 text-xs leading-5', newPasswordWeak ? 'text-destructive' : 'text-muted-foreground')}>
                          At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.
                        </p>
                      </div>

                      <div className="space-y-1.5">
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
                          className={cn('rounded-lg', confirmMismatch && 'border-destructive')}
                        />
                        <p id="confirmPassword-message" className={cn('min-h-5 text-xs leading-5', confirmMismatch ? 'text-destructive' : 'text-muted-foreground')}>
                          {confirmMismatch ? 'Passwords don’t match. Type the new password again.' : ''}
                        </p>
                      </div>

                      <div className="pt-3">
                        <Button
                          type="submit"
                          disabled={loading || !passwordFormData.newPassword || passwordFormData.newPassword !== passwordFormData.confirmPassword}
                          className={cn(pressable, 'w-full sm:w-auto')}
                        >
                          {loading ? 'Updating…' : 'Update password'}
                        </Button>
                      </div>
                    </form>
                  </SettingsGroup>
                </SettingsRegion>

                <SettingsRegion>
                  <SettingsGroup
                    id="two-factor"
                    title="Two-factor authentication"
                    description="Two-factor authentication will be available soon. We’ll notify you when it’s ready."
                    badge={<Badge variant="secondary" className="rounded-full font-medium shadow-none">Coming soon</Badge>}
                  >
                    <div className="py-4">
                      <Button type="button" variant="outline" onClick={() => toast({ title: 'Noted!', description: 'We’ll notify you when 2FA is available.' })} className={cn(pressable, 'w-full sm:w-auto')}>
                        <Bell className="h-4 w-4" aria-hidden="true" />
                        Notify me
                      </Button>
                    </div>
                  </SettingsGroup>
                </SettingsRegion>

                <SettingsRegion
                  footer={
                    <Button type="button" variant="outline" onClick={logoutAllOtherDevices} className={cn(pressable, destructiveOutline, 'w-full sm:w-auto')}>
                      Log out from all other devices
                    </Button>
                  }
                >
                  <SettingsGroup id="login-sessions" title="Login sessions" description="Manage your active sessions and devices.">
                    <ul className="divide-y divide-border">
                      <li className="flex items-start justify-between gap-4 py-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">Current session</p>
                            <p className="text-sm text-muted-foreground">
                              {navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Browser'}, {navigator.platform}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">Active now</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="shrink-0 rounded-full border-primary/30 font-medium text-primary shadow-none">
                          Current
                        </Badge>
                      </li>

                      {otherSessions.map((session) => (
                        <li key={session.id} className="flex items-start gap-3 py-3">
                          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{session.device_info || 'Unknown device'}</p>
                            <p className="break-words text-sm text-muted-foreground">
                              IP: {session.ip_address || 'Unknown'}, Location: {session.location || 'Unknown'}
                            </p>
                            <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                              Last active: {new Date(session.last_active).toLocaleString()}
                            </p>
                          </div>
                        </li>
                      ))}

                      {otherSessions.length === 0 && (
                        <li className="py-3 text-sm text-muted-foreground">No other sessions are listed for your account.</li>
                      )}
                    </ul>
                  </SettingsGroup>
                </SettingsRegion>
              </TabsContent>

              {/* Preferences Settings */}
              <TabsContent value="preferences" className="mt-0 space-y-6">
                <SettingsRegion>
                  <SettingsGroup id="theme-settings" title="Theme settings" description="Customize the appearance of your dashboard.">
                    <div role="group" aria-labelledby="theme-settings-title" className="grid grid-cols-2 gap-3 py-4 sm:max-w-md">
                      {([
                        { value: 'light', label: 'Light mode', Icon: Sun },
                        { value: 'dark', label: 'Dark mode', Icon: Moon },
                      ] as const).map(({ value, label, Icon }) => {
                        const selected = theme === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setTheme(value)}
                            className={cn(
                              'flex min-h-11 items-center justify-between gap-2 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-[background-color,border-color,color,transform] duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px motion-reduce:transition-none motion-reduce:active:translate-y-0',
                              selected ? 'border-primary bg-secondary text-foreground' : 'border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
                            )}
                          >
                            <span className="inline-flex items-center gap-2">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                              {label}
                            </span>
                            {selected && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </SettingsGroup>
                </SettingsRegion>

                {/* Dashboard and privacy both write user_preferences: one region, one save */}
                <SettingsRegion
                  footer={
                    <Button type="button" onClick={savePreferences} disabled={loading} className={cn(pressable, 'w-full sm:w-auto')}>
                      {loading ? 'Saving…' : 'Save preferences'}
                    </Button>
                  }
                >
                  <SettingsGroup id="dashboard-preferences" title="Dashboard preferences" description="Customize what you see on your dashboard.">
                    <SettingRow htmlFor="show-investment-section" label="Show investment section" inline>
                      <Switch
                        id="show-investment-section"
                        name="show-investment-section"
                        checked={preferences.dashboard_show_investment ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, dashboard_show_investment: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="show-debt-section" label="Show debt section" inline>
                      <Switch
                        id="show-debt-section"
                        name="show-debt-section"
                        checked={preferences.dashboard_show_debt ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, dashboard_show_debt: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="show-news-section" label="Show financial news" inline>
                      <Switch
                        id="show-news-section"
                        name="show-news-section"
                        checked={preferences.dashboard_show_news ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, dashboard_show_news: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="show-calculator-section" label="Show quick calculators" inline>
                      <Switch
                        id="show-calculator-section"
                        name="show-calculator-section"
                        checked={preferences.dashboard_show_calculator ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, dashboard_show_calculator: checked})}
                      />
                    </SettingRow>
                  </SettingsGroup>

                  <SettingsGroup id="privacy-settings" title="Privacy settings" description="Manage how your data is used and shared">
                    <SettingRow htmlFor="allow-data-collection" label="Allow data collection for personalization" inline>
                      <Switch
                        id="allow-data-collection"
                        name="allow-data-collection"
                        checked={preferences.privacy_allow_data_collection ?? true}
                        onCheckedChange={(checked) => setPreferences({...preferences, privacy_allow_data_collection: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="allow-marketing" label="Receive marketing communications" inline>
                      <Switch
                        id="allow-marketing"
                        name="allow-marketing"
                        checked={preferences.privacy_allow_marketing ?? false}
                        onCheckedChange={(checked) => setPreferences({...preferences, privacy_allow_marketing: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="show-activity-history" label="Show activity history" inline>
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
                    <Button type="button" onClick={saveNotificationPreferences} disabled={loading} className={cn(pressable, 'w-full sm:w-auto')}>
                      {loading ? 'Saving…' : 'Save notification settings'}
                    </Button>
                  }
                >
                  <SettingsGroup id="notification-preferences" title="Notification preferences" description="Manage how and when you receive notifications.">
                    <h3 className="pt-4 text-sm font-semibold text-foreground">Investment notifications</h3>
                    <SettingRow htmlFor="market-updates" label="Market updates and news" inline>
                      <Switch
                        id="market-updates"
                        name="market-updates"
                        checked={notifications.market_updates ?? true}
                        onCheckedChange={(checked) => setNotifications({...notifications, market_updates: checked})}
                      />
                    </SettingRow>
                    <SettingRow htmlFor="investment-changes" label="Investment value changes (±5%)" inline>
                      <Switch
                        id="investment-changes"
                        name="investment-changes"
                        checked={notifications.investment_changes ?? true}
                        onCheckedChange={(checked) => setNotifications({...notifications, investment_changes: checked})}
                      />
                    </SettingRow>

                    <h3 className="pt-4 text-sm font-semibold text-foreground">Debt notifications</h3>
                    <SettingRow htmlFor="debt-reminders" label="Payment reminders" inline>
                      <Switch
                        id="debt-reminders"
                        name="debt-reminders"
                        checked={notifications.debt_reminders ?? true}
                        onCheckedChange={(checked) => setNotifications({...notifications, debt_reminders: checked})}
                      />
                    </SettingRow>

                    <h3 className="pt-4 text-sm font-semibold text-foreground">General notifications</h3>
                    <SettingRow htmlFor="newsletters" label="Educational newsletters" inline>
                      <Switch
                        id="newsletters"
                        name="newsletters"
                        checked={notifications.newsletters ?? false}
                        onCheckedChange={(checked) => setNotifications({...notifications, newsletters: checked})}
                      />
                    </SettingRow>
                  </SettingsGroup>

                  <SettingsGroup id="delivery-methods" title="Delivery methods" description="Choose how you want to receive notifications.">
                    <SettingRow htmlFor="email-frequency" label="Email notifications">
                      <Select
                        name="email-frequency"
                        value={notifications.email_frequency || 'important'}
                        onValueChange={(value) => setNotifications({...notifications, email_frequency: value})}
                      >
                        <SelectTrigger id="email-frequency" className="rounded-lg text-base md:text-sm sm:w-56">
                          <SelectValue placeholder="Select email frequency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All notifications</SelectItem>
                          <SelectItem value="important">Important only</SelectItem>
                          <SelectItem value="digest">Daily digest</SelectItem>
                          <SelectItem value="none">None</SelectItem>
                        </SelectContent>
                      </Select>
                    </SettingRow>
                    <SettingRow htmlFor="push-frequency" label="Push notifications">
                      <Select
                        name="push-frequency"
                        value={notifications.push_frequency || 'all'}
                        onValueChange={(value) => setNotifications({...notifications, push_frequency: value})}
                      >
                        <SelectTrigger id="push-frequency" className="rounded-lg text-base md:text-sm sm:w-56">
                          <SelectValue placeholder="Select push notification frequency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All notifications</SelectItem>
                          <SelectItem value="important">Important only</SelectItem>
                          <SelectItem value="none">None</SelectItem>
                        </SelectContent>
                      </Select>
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
