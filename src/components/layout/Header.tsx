import { useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { CreditCard, History, LogOut, Menu, Moon, Settings, Sun, Target, User, Wallet, type LucideIcon } from 'lucide-react';
import AlertsMenu from '@/components/alerts/AlertsMenu';
import { BrandSymbol } from '@/components/Brand';
import ThemeToggle from '@/components/ThemeToggle';
import { useHeaderPieces } from '@/components/layout/useHeaderPieces';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import '@/styles/header.css';

type NavItem = { name: string; href: string; part?: 'investments' | 'goals' | 'debt'; icon?: LucideIcon; tool?: boolean };

const visitorItems: NavItem[] = [
  { name: 'Features', href: '/features' },
  { name: 'About', href: '/about' },
  { name: 'Contact', href: '/contact' },
];

// The overview, the three parts of the plan, then the tools. Under 1280px the tools move behind More. History is in the account menu.
const workspaceItems: NavItem[] = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Investments', href: '/investments', part: 'investments', icon: Wallet },
  { name: 'Goals', href: '/goals', part: 'goals', icon: Target },
  { name: 'Debt payoff', href: '/debt', part: 'debt', icon: CreditCard },
  { name: 'Calculators', href: '/calculators', tool: true },
  { name: 'Reports', href: '/reports', tool: true },
];
const tools = workspaceItems.filter((item) => item.tool);

const accountItems = [
  { name: 'Profile', href: '/profile', icon: User },
  { name: 'Settings', href: '/settings', icon: Settings },
  { name: 'History', href: '/history', icon: History },
];

const Glass = () => <span className="hd__glass" aria-hidden="true"><i /><i className="dark" /></span>;
const bin = (item?: NavItem) => `hd__bin ${item?.part ? `hd__bin--part hd__bin--${item.part}` : ''}`;
const Face = ({ item }: { item: NavItem }) => <>{item.icon && <item.icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}{item.name}</>;

/** Three pieces of clear glass: the brand, the pages and the account. They dock into one group as the page scrolls. */
const Header = () => {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const header = useRef<HTMLElement>(null);
  useHeaderPieces(header, useReducedMotion(), `${pathname}|${Boolean(user)}`);

  const items = user ? workspaceItems : visitorItems;
  const inTools = tools.some((item) => item.href === pathname);
  const inAccount = accountItems.some((item) => item.href === pathname);
  const initial = (user?.user_metadata?.name || user?.email || '').charAt(0).toUpperCase();
  const current = (isCurrent: boolean) => (isCurrent ? 'page' as const : undefined);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header ref={header} role="banner" className="hd" data-signed-in={user ? '' : undefined}>
      <div className="hd__veil" aria-hidden="true" />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:pointer-events-auto focus:absolute focus:left-4 focus:top-2 focus:z-[100] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-control focus:bg-foreground focus:px-4 focus:text-sm focus:font-medium focus:text-background"
      >
        Skip to content
      </a>

      <div className="hd__row">
        <div className="hd__piece hd__piece--brand">
          <Glass />
          <Link to="/" className="hd__brand" aria-label="FinSage home">
            <span className="hd__mark"><BrandSymbol /></span>
            <span className="hd__word font-display text-[1.3125rem] font-bold leading-none tracking-[-0.035em]" aria-hidden="true">FinSage</span>
          </Link>
        </div>

        <nav className="hd__piece hd__piece--pages max-md:!hidden" aria-label="Main navigation">
          <Glass />
          <div className="hd__nav">
            <ul className="hd__bins hd__bins--fill" aria-hidden="true">
              {items.map((item) => <li key={item.href} className={item.tool ? 'max-xl:hidden' : undefined}><span className={bin(item)}><Face item={item} /></span></li>)}
              {user && <li className="xl:hidden"><span className={bin()}>More</span></li>}
            </ul>
            <ul className="hd__bins hd__bins--links">
              {items.map((item) => (
                <li key={item.href} className={item.tool ? 'max-xl:hidden' : undefined}>
                  <Link to={item.href} className={bin(item)} aria-current={current(pathname === item.href)}><Face item={item} /></Link>
                </li>
              ))}
              {user && (
                <li className="xl:hidden">
                  <DropdownMenu>
                    <DropdownMenuTrigger className={bin()} aria-current={inTools ? 'true' : undefined}>More</DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={12} className="w-48">
                      {tools.map((item) => <DropdownMenuItem key={item.href} asChild className="min-h-11"><Link to={item.href} aria-current={current(pathname === item.href)}>{item.name}</Link></DropdownMenuItem>)}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              )}
            </ul>
          </div>
        </nav>

        <div className="hd__piece hd__piece--account">
          <Glass />
          {user && <AlertsMenu />}
          <ThemeToggle className="max-md:hidden" />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hd__me" aria-label="Your account" aria-current={inAccount ? 'true' : undefined}>
                  <Avatar className="hd__avatar h-9 w-9">
                    <AvatarImage src={user.user_metadata?.avatar_url} alt="" />
                    <AvatarFallback className="bg-muted text-sm font-medium text-foreground">{initial}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-60" align="end" sideOffset={12}>
                <div className="min-w-0 p-3">
                  <p className="truncate text-sm font-medium text-foreground">{user.user_metadata?.name || 'Your account'}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                {accountItems.map(({ name, href, icon: Icon }) => (
                  <DropdownMenuItem key={href} asChild className="min-h-11">
                    <Link to={href} aria-current={current(pathname === href)}><Icon className="mr-2 h-4 w-4" aria-hidden="true" />{name}</Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void handleSignOut()} className="min-h-11 cursor-pointer text-error focus:text-error">
                  <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link to="/auth/login" className="hd__signin">Sign in</Link>
              <Button asChild variant="secondary" className="hd__start px-4"><Link to="/auth/register"><span>Get started</span></Link></Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu"><Menu className="h-5 w-5" aria-hidden="true" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={12} className="w-52">
                  {visitorItems.map((item) => <DropdownMenuItem key={item.href} asChild className="min-h-11"><Link to={item.href} aria-current={current(pathname === item.href)}>{item.name}</Link></DropdownMenuItem>)}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={toggleTheme} className="min-h-11 cursor-pointer">
                    {theme === 'dark' ? <Sun className="mr-2 h-4 w-4" aria-hidden="true" /> : <Moon className="mr-2 h-4 w-4" aria-hidden="true" />}
                    {theme === 'dark' ? 'Light mode' : 'Night mode'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
