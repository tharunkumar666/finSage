import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/contexts/ThemeContext';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

// Light is the default; night is opt-in and remembered by ThemeContext (user_preferences when signed in, this device always).
const ThemeToggle = ({ className = '' }: { className?: string }) => {
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const turn = reduceMotion ? 0 : 90;

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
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
