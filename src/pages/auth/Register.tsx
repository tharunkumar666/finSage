import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Check, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import Brand from '@/components/Brand';
import '@/styles/landing.css';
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
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const validate = (v = { name, email, password, confirmPassword, acceptTerms }): Errors => ({
    name: v.name.trim() ? '' : 'Enter your name.',
    email: !v.email.trim() ? 'Enter your email address.' : EMAIL_PATTERN.test(v.email.trim()) ? '' : 'That email looks incomplete. Write it as name@example.com.',
    password: v.password ? '' : 'Create a password.',
    confirmPassword: v.password !== v.confirmPassword ? 'Passwords don’t match. Please check your passwords.' : '',
    terms: v.acceptTerms ? '' : 'Please accept the terms to continue.',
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
    const { error } = await signUp(email, password, { name });
    if (!error) navigate('/profile-completion');
    else {
      setFormError(error.message);
      setShake((n) => n + 1);
    }
    setLoading(false);
  };

  if (user) return null;

  const benefits = [
    'Track the investments you enter',
    'Set and follow savings goals',
    'Compare debt payoff methods',
    'Explore financial scenarios with calculators',
  ];

  const help = (id: string, field: Field) => (
    <p id={id} className="pg-help" data-error={errors[field] ? 'true' : undefined}>{errors[field]}</p>
  );

  return (
    <div className="pg-auth">
      <aside className="pg-auth__panel auth-backdrop">
        <Link to="/" aria-label="FinSage home" className="self-start"><Brand inverse /></Link>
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

      <main id="main-content" role="main" className="pg-auth__main">
        <div className="pg-auth__form lp-settle">
          <div className="pg-auth__mobile">
            <Link to="/" className="pg-back">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Link>
            <Link to="/" aria-label="FinSage home" className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Brand /></Link>
          </div>

          <h1>Create your account</h1>
          <p className="pg-auth__intro">Create a private workspace for the money decisions you want to track.</p>

          <div className="pg-auth__body">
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
                  autoComplete="name" className="pg-input" />
                {help('name-help', 'name')}
              </div>

              <div className="pg-field">
                <Label htmlFor="reg-email">Email</Label>
                <Input ref={refs.email} id="reg-email" type="email" inputMode="email" placeholder="name@example.com" value={email}
                  onChange={(e) => { setEmail(e.target.value); recheck({ email: e.target.value }); }}
                  required aria-required="true" aria-invalid={errors.email ? true : undefined} aria-describedby="reg-email-help"
                  autoComplete="email" className="pg-input" />
                {help('reg-email-help', 'email')}
              </div>

              <div className="pg-field">
                <Label htmlFor="reg-password">Password</Label>
                <div className="pg-input-wrap">
                  <Input ref={refs.password} id="reg-password" type={showPassword ? 'text' : 'password'} value={password}
                    onChange={(e) => { setPassword(e.target.value); recheck({ password: e.target.value }); }}
                    required aria-required="true" aria-invalid={errors.password ? true : undefined} aria-describedby="reg-password-help"
                    autoComplete="new-password" className="pg-input" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="pg-reveal" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                {help('reg-password-help', 'password')}
              </div>

              <div className="pg-field">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <div className="pg-input-wrap">
                  <Input ref={refs.confirmPassword} id="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); recheck({ confirmPassword: e.target.value }); }}
                    required aria-required="true" aria-invalid={errors.confirmPassword ? true : undefined} aria-describedby="confirm-help"
                    autoComplete="new-password" className="pg-input" />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="pg-reveal" aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}>
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                {help('confirm-help', 'confirmPassword')}
              </div>

              <div className="pg-field">
                <div className="pg-check">
                  <Checkbox ref={refs.terms} id="terms" checked={acceptTerms}
                    onCheckedChange={(checked) => { setAcceptTerms(checked === true); recheck({ acceptTerms: checked === true }); }}
                    className="mt-0.5 h-5 w-5 border-[color:var(--color-muted)]" aria-required="true"
                    aria-invalid={errors.terms ? true : undefined} aria-describedby="terms-help" />
                  <Label htmlFor="terms">
                    I accept the{' '}
                    <Link to="/terms">Terms of Service</Link>{' '}and{' '}
                    <Link to="/privacy">Privacy Policy</Link>
                  </Label>
                </div>
                {help('terms-help', 'terms')}
              </div>

              <p className="pg-alert" role="alert">{formError}</p>
              <button type="submit" className="lp-btn pg-btn pg-btn--seal pg-btn--block" disabled={loading} aria-busy={loading || undefined}>
                {loading && <Loader2 className="pg-spin h-4 w-4" aria-hidden="true" />}
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            <p className="pg-auth__aside">
              Already have an account?{' '}
              <Link to="/auth/login">Sign in</Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Register;
