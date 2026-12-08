import { Link } from 'react-router-dom';
import { Plus, Target, CreditCard, FileBarChart } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const actions = [
  { icon: Plus, label: 'Add investment', href: '/investments', variant: 'default' as const },
  { icon: Target, label: 'Set a goal', href: '/goals', variant: 'outline' as const },
  { icon: CreditCard, label: 'Manage debt', href: '/debt', variant: 'outline' as const },
  { icon: FileBarChart, label: 'View reports', href: '/reports', variant: 'outline' as const },
];

const DashboardQuickActions = () => (
  <Card className="h-full rounded-xl border-border">
    <CardHeader className="pb-3">
      <CardTitle className="font-display text-base font-semibold">Next steps</CardTitle>
      <CardDescription>Keep your plan moving</CardDescription>
    </CardHeader>
    <CardContent>
      <div className="grid grid-cols-2 gap-2.5">
        {actions.map(({ icon: Icon, label, href, variant }) => (
          <Button
            key={href}
            asChild
            variant={variant}
            className="h-12 justify-start rounded-lg px-3 text-left text-xs sm:text-sm"
          >
            <Link to={href}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          </Button>
        ))}
      </div>
    </CardContent>
  </Card>
);

export default DashboardQuickActions;
