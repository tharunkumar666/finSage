import { motion, useReducedMotion } from 'framer-motion';
import { forwardRef, ReactNode } from 'react';

interface PageTransitionProps {
  children: ReactNode;
}

// Arrival only: a short opacity fade with a 6px rise (transform), or a plain fade under reduced motion.
// Forwards its ref so AnimatePresence can cross-fade it against a skeleton.
const easeOut = [0.16, 1, 0.3, 1] as const;

const PageTransition = forwardRef<HTMLDivElement, PageTransitionProps>(({ children }, ref) => {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0.15 : 0.22, ease: easeOut }}
    >
      {children}
    </motion.div>
  );
});
PageTransition.displayName = 'PageTransition';

export default PageTransition;
