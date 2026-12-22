import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { deleteAccount } from '@/services/account';

/* Hallmark · dropped onClick={deleteAccount}, onDelete={removeInvestment} · deletion now submits a password form, and removing an investment asks first */
const DeleteAccountDialog = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const changeOpen = (next: boolean) => {
    if (deleting) return;
    setOpen(next);
    setPassword('');
    setError('');
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (deleting) return;
    if (!password) {
      setError('Enter your password.');
      field.current?.focus();
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await deleteAccount(password);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Your account could not be deleted. Try again shortly.');
      setDeleting(false);
      field.current?.focus();
      return;
    }
    // The account is gone, so leave the signed-in pages first, then forget it on this device.
    navigate('/', { replace: true });
    await supabase.auth.signOut({ scope: 'local' });
    localStorage.clear();
    toast({ title: 'Account deleted', description: 'Your account and everything saved in it are gone.' });
  };

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" className="w-full shrink-0 sm:w-auto">
          <Trash2 aria-hidden="true" />
          Delete account…
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-xl">Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes your sign-in, profile, investments, debts, goals, saved plans, contacts, settings and history straight away. It cannot be undone, and we cannot bring anything back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <input type="text" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
          <div>
            <Label htmlFor="delete-password">Enter your password to confirm</Label>
            <Input ref={field} id="delete-password" type="password" autoComplete="current-password" className="mt-1.5" value={password} disabled={deleting}
              aria-invalid={Boolean(error)} aria-describedby="delete-password-message"
              onChange={(event) => { setError(''); setPassword(event.target.value); }} />
            {error ? <FieldError id="delete-password-message">{error}</FieldError> : <p id="delete-password-message" className="min-h-5" />}
          </div>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel type="button" disabled={deleting}>Keep my account</AlertDialogCancel>
            <Button type="submit" variant="destructive" loading={deleting}>Delete account</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteAccountDialog;
