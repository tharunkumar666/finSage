
import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const turn = reduceMotion ? 0 : 90;

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      className="grid h-11 w-11 place-items-center rounded-lg border-border p-0 hover:bg-muted focus-visible:ring-offset-0 active:translate-y-px"
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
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
          {theme === 'light' ? (
            <Moon className="h-4 w-4 text-muted-foreground" />
          ) : (
            <Sun className="h-4 w-4 text-muted-foreground" />
          )}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
};

export default ThemeToggle;
