import { Home, TrendingUp, Target, Calculator, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { icon: Home, label: 'Home', path: '/dashboard' },
  { icon: TrendingUp, label: 'Invest', path: '/investments' },
  { icon: Target, label: 'Goals', path: '/goals' },
  { icon: Calculator, label: 'Calc', path: '/calculators' },
  { icon: User, label: 'Profile', path: '/profile' },
];

const BottomNav = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) return null;

  return (
    <nav aria-label="Primary navigation" className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex h-14 items-stretch justify-around">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = pathname === path;
          return (
            <Link
              key={path}
              to={path}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-2 transition-colors duration-[120ms] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:translate-y-px ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span
                className={`absolute inset-x-4 top-0 h-0.5 origin-center rounded-full bg-primary transition-transform duration-[220ms] motion-reduce:transition-none ${isActive ? 'scale-x-100' : 'scale-x-0'}`}
                aria-hidden="true"
              />
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className={`text-xs ${isActive ? 'font-bold' : 'font-medium'}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
