import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface ConfirmRemoveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name?: string;
  description: string;
  action: string;
  busy: boolean;
  onConfirm: () => void;
}

/* Hallmark · dropped onClick={() => void removeDebt(debt.id)} · removing a debt now asks first, in this dialog */

/** Asks before something is deleted. Stays open while deleting, and if deleting fails. */
const ConfirmRemoveDialog = ({ open, onOpenChange, name, description, action, busy, onConfirm }: ConfirmRemoveDialogProps) => (
  <AlertDialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next); }}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle className="break-words font-display text-xl">Remove {name}?</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter className="gap-2 sm:gap-0">
        <AlertDialogCancel disabled={busy}>Keep it</AlertDialogCancel>
        <Button type="button" variant="destructive" loading={busy} onClick={onConfirm}>{action}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export default ConfirmRemoveDialog;
