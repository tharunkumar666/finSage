import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import Brand from '@/components/Brand';
import '@/styles/landing.css';
import '@/styles/pages.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [formError, setFormError] = useState('');
  const [shake, setShake] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);

  const checkEmail = (value: string) =>
    !value.trim() ? 'Enter your email address.' : EMAIL_PATTERN.test(value.trim()) ? '' : 'That email looks incomplete. Write it as name@example.com.';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = checkEmail(email);
    setEmailError(invalid);
    setFormError('');
    if (invalid) {
      setShake((n) => n + 1);
      emailRef.current?.focus();
      return;
    }
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    if (error) {
      setFormError(error.message);
      setShake((n) => n + 1);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      // Success only once Supabase has answered without an error.
      setSent(true);
      toast({ title: 'Email sent', description: 'Check your email for a reset link.' });
    }
    setLoading(false);
  };

  return (
    <div className="pg-auth">
      <aside className="pg-auth__panel auth-backdrop">
        <Link to="/" aria-label="FinSage home" className="self-start"><Brand inverse /></Link>
        <div>
          <h2>Reset your password</h2>
          <p>We’ll send you a link to reset your password and get back to managing your finances.</p>
        </div>
        <small>© {new Date().getFullYear()} FinSage</small>
      </aside>

      <main id="main-content" className="pg-auth__main">
        <div className="pg-auth__form lp-settle">
          <div className="pg-auth__mobile">
            <Link to="/auth/login" className="pg-back">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to login
            </Link>
          </div>

          <h1>Forgot password?</h1>
          <p className="pg-auth__intro">Enter your email and we’ll send you a reset link.</p>

          <div className="pg-auth__body">
            {sent ? (
              <div className="pg-done" role="status">
                <Mail className="h-6 w-6" aria-hidden="true" />
                <strong>Check your email</strong>
                <p>We’ve sent a password reset link to <b className="text-foreground">{email}</b></p>
                <Link to="/auth/login" className="lp-link">Back to login</Link>
              </div>
            ) : (
              <>
                <form
                  onSubmit={handleSubmit}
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
                      autoComplete="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(checkEmail(e.target.value)); }}
                      required
                      aria-required="true"
                      aria-invalid={emailError ? true : undefined}
                      aria-describedby="email-help"
                      className="pg-input"
                    />
                    <p id="email-help" className="pg-help" data-error={emailError ? 'true' : undefined}>{emailError}</p>
                  </div>
                  <p className="pg-alert" role="alert">{formError}</p>
                  <button type="submit" className="lp-btn pg-btn pg-btn--seal pg-btn--block" disabled={loading} aria-busy={loading || undefined}>
                    {loading && <Loader2 className="pg-spin h-4 w-4" aria-hidden="true" />}
                    {loading ? 'Sending…' : 'Send reset link'}
                  </button>
                </form>
                <p className="pg-auth__aside">
                  Remember your password?{' '}
                  <Link to="/auth/login">Sign in</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ForgotPassword;
