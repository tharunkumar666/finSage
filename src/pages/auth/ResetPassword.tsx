import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { linkProblem } from '@/lib/authMessages';
import Brand from '@/components/Brand';
import '@/styles/pages.css';

const passwordSchema = z.object({
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Must contain at least one special character'),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'Passwords don’t match',
  path: ['confirmPassword'],
});

type Errors = { newPassword?: string; confirmPassword?: string };

const firstErrors = (issues: z.ZodIssue[]): Errors => {
  const out: Errors = {};
  issues.forEach((issue) => {
    const key = issue.path[0] as keyof Errors;
    if (!out[key]) out[key] = issue.message;
  });
  return out;
};

const ResetPassword = () => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState(() => linkProblem(window.location.hash, 'reset') ?? '');
  const [shake, setShake] = useState(0);
  const newRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const recheck = (next: { newPassword: string; confirmPassword: string }) => {
    if (!errors.newPassword && !errors.confirmPassword) return;
    const result = passwordSchema.safeParse(next);
    const found = result.success ? {} : firstErrors(result.error.issues);
    setErrors((p) => ({
      newPassword: p.newPassword ? found.newPassword : undefined,
      confirmPassword: p.confirmPassword ? found.confirmPassword : undefined,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const result = passwordSchema.safeParse({ newPassword, confirmPassword });
    if (!result.success) {
      const found = firstErrors(result.error.issues);
      setErrors(found);
      setShake((n) => n + 1);
      (found.newPassword ? newRef : confirmRef).current?.focus();
      return;
    }
    setErrors({});

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setFormError(error.message);
      setShake((n) => n + 1);
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      setSuccess(true);
      toast({ title: 'Password updated', description: 'Your password has been reset successfully.' });
      setTimeout(() => navigate('/auth/login'), 3000);
    }
    setLoading(false);
  };

  return (
    <div className="pg-auth">
      <div className="pg-auth__side">
        <aside className="pg-auth__panel dose-plastic">
          <Link to="/" aria-label="FinSage home" className="pg-auth__home"><Brand /></Link>
          <div>
            <h2>Set a new password</h2>
            <p>Choose a strong password to secure your financial data.</p>
          </div>
          <small>© {new Date().getFullYear()} FinSage</small>
        </aside>
      </div>

      <main id="main-content" className="pg-auth__main">
        <div className="pg-auth__form pg-settle">
          <div className="pg-auth__mobile">
            <Link to="/auth/login" className="pg-back">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to login
            </Link>
          </div>

          <h1>Reset your password</h1>
          <p className="pg-auth__intro">Enter a new password for your account.</p>

          <div className="pg-auth__body">
            {success ? (
              <div className="pg-done" role="status">
                <CheckCircle className="h-6 w-6" aria-hidden="true" />
                <strong>Password updated</strong>
                <p>Redirecting to login…</p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className={`pg-form ${shake ? (shake % 2 ? 'pg-shake-a' : 'pg-shake-b') : ''}`}
              >
                <div className="pg-field">
                  <Label htmlFor="newPassword">New password</Label>
                  <div className="pg-input-wrap">
                    <Input
                      ref={newRef}
                      id="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => { setNewPassword(e.target.value); recheck({ newPassword: e.target.value, confirmPassword }); }}
                      required
                      aria-required="true"
                      aria-invalid={errors.newPassword ? true : undefined}
                      aria-describedby="new-password-help"
                      className="pr-12"
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => setShowPassword(!showPassword)} className="absolute right-0 top-0 text-muted-foreground hover:text-foreground" aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}>
                      {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                    </Button>
                  </div>
                  {errors.newPassword
                    ? <FieldError id="new-password-help">{errors.newPassword}</FieldError>
                    : <p id="new-password-help" className="pg-help">Min 8 chars, uppercase, lowercase, number, special character</p>}
                </div>

                <div className="pg-field">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input
                    ref={confirmRef}
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); recheck({ newPassword, confirmPassword: e.target.value }); }}
                    required
                    aria-required="true"
                    aria-invalid={errors.confirmPassword ? true : undefined}
                    aria-describedby="confirm-password-help"
                  />
                  {errors.confirmPassword ? <FieldError id="confirm-password-help">{errors.confirmPassword}</FieldError> : <p id="confirm-password-help" className="pg-help" />}
                </div>

                <div className="pg-alert" role="alert"><FieldError>{formError}</FieldError></div>
                <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
                  {loading ? 'Updating…' : 'Reset password'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ResetPassword;
