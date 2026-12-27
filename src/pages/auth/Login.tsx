import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { linkProblem, signInMessage } from '@/lib/authMessages';
import Brand from '@/components/Brand';
import '@/styles/pages.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const checkEmail = (value: string) => {
  if (!value.trim()) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(value.trim())) return 'That email looks incomplete. Write it as name@example.com.';
  return '';
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  // Set when someone arrives from an email link that no longer works.
  const [formError, setFormError] = useState(() => linkProblem(window.location.hash, 'confirm') ?? '');
  const [shake, setShake] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const { signIn, user, loading: checkingSession } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const confirmed = params.get('confirmed') === '1';

  useEffect(() => {
    if (!user) return;
    if (confirmed) toast({ title: 'Email confirmed', description: 'Your account is ready and you are signed in.' });
    navigate('/dashboard', { replace: true });
  }, [user, navigate, confirmed]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = { email: checkEmail(email), password: password ? '' : 'Enter your password.' };
    setErrors(next);
    setFormError('');
    if (next.email || next.password) {
      setShake((n) => n + 1);
      (next.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    setLoading(true);
    const { error } = await signIn(email, password);
    if (!error) navigate('/dashboard');
    else {
      setFormError(signInMessage(error.message));
      setShake((n) => n + 1);
    }
    setLoading(false);
  };

  if (user) return null;

  return (
    <div className="pg-auth">
      <div className="pg-auth__side">
        <aside className="pg-auth__panel dose-plastic">
          <Link to="/" aria-label="FinSage home" className="pg-auth__home"><Brand /></Link>
          <div>
            <h2>See your financial picture.</h2>
            <p>Keep investments, savings goals, and debt in one workspace. Review market context and decide what to focus on next.</p>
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

          <h1>Welcome back</h1>
          <p className="pg-auth__intro">Sign in to continue to your dashboard.</p>

          <div className="pg-auth__body">
            {confirmed && !checkingSession && !formError && (
              <p role="status" className="mb-5 rounded-control border border-border bg-secondary p-3 text-sm text-foreground">Your email is confirmed. Sign in to continue.</p>
            )}
            <form
              onSubmit={handleSignIn}
              noValidate
              className={`pg-form ${shake ? (shake % 2 ? 'pg-shake-a' : 'pg-shake-b') : ''}`}
            >
              <div className="pg-field">
                <Label htmlFor="email">Email</Label>
                <Input
                  ref={emailRef}
                  id="email"
                  type="email"
                  inputMode="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors((p) => ({ ...p, email: checkEmail(e.target.value) })); }}
                  required
                  aria-required="true"
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby="email-help"
                  autoComplete="email"
                />
                {errors.email ? <FieldError id="email-help">{errors.email}</FieldError> : <p id="email-help" className="pg-help" />}
              </div>

              <div className="pg-field">
                <Label htmlFor="password">Password</Label>
                <div className="pg-input-wrap">
                  <Input
                    ref={passwordRef}
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (errors.password && e.target.value) setErrors((p) => ({ ...p, password: '' })); }}
                    required
                    aria-required="true"
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby="password-help"
                    autoComplete="current-password"
                    className="pr-12"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-0 top-0 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
                <div className="flex items-start justify-between gap-4">
                  {errors.password ? <FieldError id="password-help" className="pt-3">{errors.password}</FieldError> : <p id="password-help" className="pg-help" />}
                  <Link to="/auth/forgot-password" className="pg-auth__forgot">
                    Forgot password?
                  </Link>
                </div>
              </div>

              <div className="pg-alert" role="alert"><FieldError>{formError}</FieldError></div>
              <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
                {loading ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            <p className="pg-auth__aside">
              Don’t have an account?{' '}
              <Link to="/auth/register">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
