import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Which save just succeeded, for a moment, so its button can show a tick and "Saved".
 * The toast still announces it for screen readers.
 */
export function useSavedFlash<Key extends string = 'saved'>(ms = 1600): [Key | null, (key: Key) => void] {
  const [saved, setSaved] = useState<Key | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const flash = useCallback((key: Key) => {
    clearTimeout(timer.current);
    setSaved(key);
    timer.current = setTimeout(() => setSaved(null), ms);
  }, [ms]);

  useEffect(() => () => clearTimeout(timer.current), []);
  return [saved, flash];
}
