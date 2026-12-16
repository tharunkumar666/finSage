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

// Under md: five tabs, each at least 56px tall and 44px wide. The current tab is marked by the signal:
// a bar along its top edge and the icon in green. Flat: no blur behind it.
const BottomNav = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) return null;

  return (
    <nav aria-label="Primary navigation" className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-secondary md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-5 px-1">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = pathname === path;
          return (
            <Link
              key={path}
              to={path}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-14 min-w-11 flex-col items-center justify-center gap-1 rounded-control px-1 transition-colors duration-micro motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
                isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span
                className={`absolute inset-x-3 top-0 h-0.5 origin-center rounded-full bg-signal transition-transform duration-short ease-dose motion-reduce:transition-none ${isActive ? 'scale-x-100' : 'scale-x-0'}`}
                aria-hidden="true"
              />
              <Icon className={`h-[22px] w-[22px] ${isActive ? 'text-signal' : ''}`} strokeWidth={1.75} aria-hidden="true" />
              <span className={`text-xs ${isActive ? 'font-medium' : ''}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
