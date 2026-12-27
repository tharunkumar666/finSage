import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Check, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { confirmedUrl } from '@/lib/authMessages';
import { TERMS_VERSION } from '@/lib/legal';
import Brand from '@/components/Brand';
import '@/styles/pages.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = 'name' | 'email' | 'password' | 'confirmPassword' | 'terms';
type Errors = Partial<Record<Field, string>>;

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [resend, setResend] = useState<{ busy?: boolean; note?: string; error?: string }>({});
  const [shake, setShake] = useState(0);
  const refs = {
    name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
    confirmPassword: useRef<HTMLInputElement>(null),
    terms: useRef<HTMLButtonElement>(null),
  };
  const { signUp, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Opening the email link in another tab signs this one in too, so it moves on by itself.
    if (user) navigate('/dashboard', { replace: true });
  }, [user, navigate]);

  const validate = (v = { name, email, password, confirmPassword, acceptTerms }): Errors => ({
    name: v.name.trim() ? '' : 'Enter your name.',
    email: !v.email.trim() ? 'Enter your email address.' : EMAIL_PATTERN.test(v.email.trim()) ? '' : 'That email looks incomplete. Write it as name@example.com.',
    password: v.password ? '' : 'Create a password.',
    confirmPassword: v.password !== v.confirmPassword ? 'Passwords don’t match. Please check your passwords.' : '',
    terms: v.acceptTerms ? '' : 'Please confirm this to create an account.',
  });

  // A field that is showing an error re-checks on every change; clean fields wait for submit.
  const recheck = (patch: Partial<{ name: string; email: string; password: string; confirmPassword: string; acceptTerms: boolean }>) => {
    if (!Object.values(errors).some(Boolean)) return;
    const next = validate({ name, email, password, confirmPassword, acceptTerms, ...patch });
    setErrors((p) => Object.fromEntries((Object.keys(p) as Field[]).map((k) => [k, p[k] ? next[k] : ''])) as Errors);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError('');
    const first = (Object.keys(refs) as Field[]).find((k) => next[k]);
    if (first) {
      setShake((n) => n + 1);
      refs[first].current?.focus();
      return;
    }
    setLoading(true);
    const { error } = await signUp(email, password, { name, terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString(), confirmed_adult: true });
    if (!error) setSentTo(email.trim());
    else {
      setFormError(error.message);
      setShake((n) => n + 1);
    }
    setLoading(false);
  };

  const sendAgain = async () => {
    setResend({ busy: true });
    const { error } = await supabase.auth.resend({ type: 'signup', email: sentTo, options: { emailRedirectTo: confirmedUrl(window.location.origin) } });
    setResend(error ? { error: error.message } : { note: 'Sent again. Use the newest email.' });
  };

  if (user) return null;

  const benefits = [
    'Track the investments you enter',
    'Set and follow savings goals',
    'Compare debt payoff methods',
    'Explore financial scenarios with calculators',
  ];

  const help = (id: string, field: Field) => (
    errors[field] ? <FieldError id={id}>{errors[field]}</FieldError> : <p id={id} className="pg-help" />
  );

  return (
    <div className="pg-auth">
      <div className="pg-auth__side">
        <aside className="pg-auth__panel dose-plastic">
          <Link to="/" aria-label="FinSage home" className="pg-auth__home"><Brand /></Link>
          <div>
            <h2>Build a clearer money picture</h2>
            <ul className="pg-auth__list">
              {benefits.map((benefit) => (
                <li key={benefit}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
          <small>© {new Date().getFullYear()} FinSage</small>
        </aside>
      </div>

      <main id="main-content" role="main" className="pg-auth__main">
        <div className="pg-auth__form pg-settle">
          <div className="pg-auth__mobile">
            <Link to="/" className="pg-back">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Link>
            <Link to="/" aria-label="FinSage home" className="pg-auth__home"><Brand /></Link>
          </div>

          <h1>{sentTo ? 'Confirm your email' : 'Create your account'}</h1>
          <p className="pg-auth__intro">{sentTo ? 'One last step before your workspace opens.' : 'Create a private workspace for the money decisions you want to track.'}</p>

          <div className="pg-auth__body">
            {sentTo ? (
              <div className="pg-done">
                <Mail className="h-6 w-6" aria-hidden="true" />
                <strong role="status">Check your email</strong>
                <p>Open the link we sent to <b className="break-words font-medium text-foreground">{sentTo}</b>. If you open it in this browser, this page moves on by itself. If it is not there, look in spam.</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Button type="button" variant="secondary" loading={resend.busy} onClick={() => void sendAgain()}>Send it again</Button>
                  <Link to="/auth/login" className="lp-link">Go to sign in</Link>
                </div>
                <div role="status" className="min-h-6">
                  {resend.note && <p>{resend.note}</p>}
                  {resend.error && <FieldError>{resend.error}</FieldError>}
                </div>
              </div>
            ) : (
            <form
              onSubmit={handleSignUp}
              noValidate
              className={`pg-form ${shake ? (shake % 2 ? 'pg-shake-a' : 'pg-shake-b') : ''}`}
            >
              <div className="pg-field">
                <Label htmlFor="name">Full name</Label>
                <Input ref={refs.name} id="name" type="text" value={name}
                  onChange={(e) => { setName(e.target.value); recheck({ name: e.target.value }); }}
                  required aria-required="true" aria-invalid={errors.name ? true : undefined} aria-describedby="name-help"
                  autoComplete="name" />
                {help('name-help', 'name')}
              </div>

              <div className="pg-field">
                <Label htmlFor="reg-email">Email</Label>
                <Input ref={refs.email} id="reg-email" type="email" inputMode="email" placeholder="name@example.com" value={email}
                  onChange={(e) => { setEmail(e.target.value); recheck({ email: e.target.value }); }}
                  required aria-required="true" aria-invalid={errors.email ? true : undefined} aria-describedby="reg-email-help"
                  autoComplete="email" />
                {help('reg-email-help', 'email')}
              </div>

              <div className="pg-field">
                <Label htmlFor="reg-password">Password</Label>
                <div className="pg-input-wrap">
                  <Input ref={refs.password} id="reg-password" type={showPassword ? 'text' : 'password'} value={password}
                    onChange={(e) => { setPassword(e.target.value); recheck({ password: e.target.value }); }}
                    required aria-required="true" aria-invalid={errors.password ? true : undefined} aria-describedby="reg-password-help"
                    autoComplete="new-password" className="pr-12" />
                  <Button type="button" variant="ghost" size="icon" onClick={() => setShowPassword(!showPassword)} className="absolute right-0 top-0 text-muted-foreground hover:text-foreground" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
                {help('reg-password-help', 'password')}
              </div>

              <div className="pg-field">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <div className="pg-input-wrap">
                  <Input ref={refs.confirmPassword} id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); recheck({ confirmPassword: e.target.value }); }}
                    required aria-required="true" aria-invalid={errors.confirmPassword ? true : undefined} aria-describedby="confirm-help"
                    autoComplete="new-password" className="pr-12" />
                  <Button type="button" variant="ghost" size="icon" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-0 top-0 text-muted-foreground hover:text-foreground" aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}>
                    {showConfirmPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
                {help('confirm-help', 'confirmPassword')}
              </div>

              <div className="pg-field">
                <div className="pg-check">
                  <Checkbox ref={refs.terms} id="terms" checked={acceptTerms}
                    onCheckedChange={(checked) => { setAcceptTerms(checked === true); recheck({ acceptTerms: checked === true }); }}
                    className="mt-0.5 after:-inset-[13px]" aria-required="true"
                    aria-invalid={errors.terms ? true : undefined} aria-describedby="terms-help" />
                  <Label htmlFor="terms">
                    I am 18 or older, I accept the{' '}
                    <Link to="/terms">Terms of Service</Link>, and I agree to FinSage using and storing my information, including financial details and storage outside India, as set out in the{' '}
                    <Link to="/privacy">Privacy Policy</Link>
                  </Label>
                </div>
                {help('terms-help', 'terms')}
              </div>

              <div className="pg-alert" role="alert"><FieldError>{formError}</FieldError></div>
              <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
                {loading ? 'Creating account…' : 'Create account'}
              </Button>
            </form>
            )}

            {!sentTo && (
              <p className="pg-auth__aside">
                Already have an account?{' '}
                <Link to="/auth/login">Sign in</Link>
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Register;
