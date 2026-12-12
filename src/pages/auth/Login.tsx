import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import Brand from '@/components/Brand';
import '@/styles/landing.css';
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
  const [formError, setFormError] = useState('');
  const [shake, setShake] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const { signIn, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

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
      setFormError(error.message);
      setShake((n) => n + 1);
    }
    setLoading(false);
  };

  if (user) return null;

  return (
    <div className="pg-auth">
      <aside className="pg-auth__panel auth-backdrop">
        <Link to="/" aria-label="FinSage home" className="self-start"><Brand inverse /></Link>
        <div>
          <h2>See your financial picture.</h2>
          <p>Keep investments, savings goals, and debt in one workspace. Review market context and decide what to focus on next.</p>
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

          <h1>Welcome back</h1>
          <p className="pg-auth__intro">Sign in to continue to your dashboard.</p>

          <div className="pg-auth__body">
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
                  className="pg-input"
                />
                <p id="email-help" className="pg-help" data-error={errors.email ? 'true' : undefined}>{errors.email}</p>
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
                    className="pg-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="pg-reveal"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <p id="password-help" className="pg-help pt-3" data-error={errors.password ? 'true' : undefined}>{errors.password}</p>
                  <Link to="/auth/forgot-password" className="pg-auth__forgot">
                    Forgot password?
                  </Link>
                </div>
              </div>

              <p className="pg-alert" role="alert">{formError}</p>
              <button
                type="submit"
                className="lp-btn pg-btn pg-btn--seal pg-btn--block"
                disabled={loading}
                aria-busy={loading || undefined}
              >
                {loading && <Loader2 className="pg-spin h-4 w-4" aria-hidden="true" />}
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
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
