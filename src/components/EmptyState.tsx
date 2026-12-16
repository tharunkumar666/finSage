import { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { Plot } from '@lucasmarkes/hairline/react';
import { Button } from '@/components/ui/button';
import '@/styles/pages.css';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

// Fades in when a list empties; under reduced motion the still icon replaces the figure.
// The Hairline figure is drawn in ink (pages.css .pg-empty__figure): the signal green stays for the one primary action.
const EmptyState = ({ icon: Icon, title, description, actionLabel, actionHref }: EmptyStateProps) => {
  const reduceMotion = useReducedMotion();

  return (
    <div className="pg-empty">
      {reduceMotion ? (
        <span className="pg-empty__icon" aria-hidden="true">
          <Icon className="h-5 w-5" />
        </span>
      ) : (
        <Plot className="pg-empty__figure" intensity={0.5} aria-hidden="true" />
      )}
      <div className="pg-empty__text">
        <h4 className="font-display text-lg font-bold leading-tight tracking-[-0.02em] text-foreground">{title}</h4>
        <p className="mt-1 max-w-[46ch] text-sm text-muted-foreground">{description}</p>
        {actionLabel && actionHref && (
          <Button asChild variant="secondary" className="mt-4">
            <Link to={actionHref}>{actionLabel}</Link>
          </Button>
        )}
      </div>
    </div>
  );
};

export default EmptyState;
