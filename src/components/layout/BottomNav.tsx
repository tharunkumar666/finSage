import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calculator, CreditCard, FileText, History, Home, Menu, Settings, Target, TrendingUp, User, type LucideIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import ThemeToggle from '@/components/ThemeToggle';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useAuth } from '@/contexts/AuthContext';

type NavItem = { icon: LucideIcon; label: string; path: string };

// The overview and the three parts of the plan, then everything else behind More.
const navItems: NavItem[] = [
  { icon: Home, label: 'Home', path: '/dashboard' },
  { icon: TrendingUp, label: 'Invest', path: '/investments' },
  { icon: Target, label: 'Goals', path: '/goals' },
  { icon: CreditCard, label: 'Debt', path: '/debt' },
];
const moreItems: NavItem[] = [
  { icon: Calculator, label: 'Calculators', path: '/calculators' },
  { icon: FileText, label: 'Reports', path: '/reports' },
  { icon: History, label: 'History', path: '/history' },
  { icon: User, label: 'Profile', path: '/profile' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

const tab = (isActive: boolean) =>
  `relative flex min-h-14 min-w-11 flex-col items-center justify-center gap-1 rounded-control px-1 transition-colors duration-micro motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${
    isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
  }`;

const TabFace = ({ icon: Icon, label, isActive }: { icon: LucideIcon; label: string; isActive: boolean }) => (
  <>
    {/* One bar that slides to the tab you picked (a plain swap under reduced motion). */}
    {isActive && (
      <motion.span
        layoutId="bottom-nav-bar"
        className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-signal"
        transition={{ type: 'spring', bounce: 0.15, duration: 0.35 }}
        aria-hidden="true"
      />
    )}
    <Icon className={`h-[22px] w-[22px] ${isActive ? 'text-signal' : ''}`} strokeWidth={1.75} aria-hidden="true" />
    <span className={`text-xs ${isActive ? 'font-medium' : ''}`}>{label}</span>
  </>
);

// Under md: five tabs, each at least 56px tall and 44px wide. The current tab is marked by the signal:
// a bar along its top edge and the icon in green. Flat: no blur behind it.
const BottomNav = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  if (!user) return null;

  return (
    <>
    {/* Holds the bar's own height at the end of every page, so the footer is never behind it. */}
    <div className="h-[calc(57px+env(safe-area-inset-bottom,0px))] md:hidden" aria-hidden="true" />
    <nav aria-label="Primary navigation" className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-secondary md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-5 px-1">
        {navItems.map((item) => {
          const isActive = pathname === item.path;
          return <Link key={item.path} to={item.path} aria-current={isActive ? 'page' : undefined} className={tab(isActive)}><TabFace {...item} isActive={isActive} /></Link>;
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={tab(moreItems.some((item) => item.path === pathname))}>
            <TabFace icon={Menu} label="More" isActive={moreItems.some((item) => item.path === pathname)} />
          </SheetTrigger>
          <SheetContent side="bottom" aria-describedby={undefined} className="rounded-t-card pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-5 data-[state=closed]:duration-short data-[state=open]:duration-long md:hidden">
            <SheetTitle className="font-display text-xl text-foreground">More</SheetTitle>
            <ul className="mt-3 divide-y divide-border">
              {moreItems.map(({ icon: Icon, label, path }) => (
                <li key={path}>
                  <Link to={path} aria-current={pathname === path ? 'page' : undefined} onClick={() => setOpen(false)}
                    className={`flex min-h-12 items-center gap-3 rounded-control px-2 text-base text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${pathname === path ? 'bg-signal-soft font-medium text-signal-on-soft' : ''}`}>
                    <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />{label}
                  </Link>
                </li>
              ))}
              <li className="flex min-h-12 items-center justify-between pl-2 text-base text-foreground">Light or night<ThemeToggle /></li>
            </ul>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
    </>
  );
};

export default BottomNav;
