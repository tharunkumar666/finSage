import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/** Opens a form when the person arrives from an "Add" button on another page (link state `{ add: true }`). The flag is cleared, so a reload does not reopen it. */
export function useOpenOnArrival(setOpen: (open: boolean) => void) {
  const navigate = useNavigate();
  const requested = Boolean((useLocation().state as { add?: boolean } | null)?.add);
  useEffect(() => {
    if (!requested) return;
    setOpen(true);
    navigate('.', { replace: true, state: null });
  }, [requested, setOpen, navigate]);
}
