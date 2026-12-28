import type { LucideIcon } from 'lucide-react';

/** A small plastic chip naming which part of the plan a card belongs to. */
const PartIcon = ({ part, icon: Icon }: { part: 'investments' | 'goals' | 'debt'; icon: LucideIcon }) => (
  <span className={`dose-plastic dose-plastic--${part} grid h-10 w-10 shrink-0 place-items-center !rounded-control text-foreground`} aria-hidden="true">
    <Icon className="h-5 w-5" />
  </span>
);

export default PartIcon;
