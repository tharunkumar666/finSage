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
        <h4 className="font-display text-base font-semibold text-foreground">{title}</h4>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        {actionLabel && actionHref && (
          <Button asChild size="sm" className="mt-4 h-10 rounded-lg px-4 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0 active:translate-y-px">
            <Link to={actionHref}>{actionLabel}</Link>
          </Button>
        )}
      </div>
    </div>
  );
};

export default EmptyState;
