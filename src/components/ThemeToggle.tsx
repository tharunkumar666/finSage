import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';

type ViewTransitionDocument = Document & { startViewTransition?: (update: () => void) => { ready: Promise<void> } };

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

// Light is the default; night is opt-in and remembered by ThemeContext (user_preferences when signed in, this device always).
const ThemeToggle = ({ className = '' }: { className?: string }) => {
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const turn = reduceMotion ? 0 : 90;

  // The new theme opens in a circle from the switch. Idea from Magic UI's theme toggler. Otherwise it changes at once.
  const change = (event: MouseEvent<HTMLButtonElement>) => {
    const page = document as ViewTransitionDocument;
    if (reduceMotion || !page.startViewTransition) {
      toggleTheme();
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((box.left + box.width / 2) / window.innerWidth) * 100;
    const y = ((box.top + box.height / 2) / window.innerHeight) * 100;
    page.startViewTransition(() => flushSync(toggleTheme)).ready
      .then(() => document.documentElement.animate(
        { clipPath: [`circle(0% at ${x}% ${y}%)`, `circle(150% at ${x}% ${y}%)`] },
        { duration: 520, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      ))
      // The browser skips the effect if the tab is hidden or the switch is pressed again; the theme has still changed.
      .catch(() => {});
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={change}
      className={`grid place-items-center p-0 text-muted-foreground hover:text-foreground ${className}`}
      aria-label={`Switch to ${theme === 'light' ? 'night' : 'light'} mode`}
    >
      <AnimatePresence initial={false}>
        <motion.span
          key={theme}
          className="col-start-1 row-start-1 grid place-items-center"
          initial={{ opacity: 0, rotate: -turn }}
          animate={{ opacity: 1, rotate: 0 }}
          exit={{ opacity: 0, rotate: turn }}
          transition={{ duration: 0.22, ease: EASE_OUT }}
          aria-hidden="true"
        >
          {theme === 'light' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
};

export default ThemeToggle;
