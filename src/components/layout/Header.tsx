import { useState, useEffect, Fragment } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, User, LogOut, Settings, History, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import ThemeToggle from '@/components/ThemeToggle';
import Brand from '@/components/Brand';
import AlertsMenu from '@/components/alerts/AlertsMenu';
import { motion, AnimatePresence } from 'framer-motion';

type NavItem = { name: string; href: string };

const navigationItems: NavItem[] = [
  { name: 'Features', href: '/features' },
  { name: 'About', href: '/about' },
  { name: 'Contact', href: '/contact' },
];

// Seven destinations in three chunks: the overview, the three parts of the plan, the tools.
const workspaceGroups: NavItem[][] = [
  [{ name: 'Dashboard', href: '/dashboard' }],
  [
    { name: 'Investments', href: '/investments' },
    { name: 'Goals', href: '/goals' },
    { name: 'Debt payoff', href: '/debt' },
  ],
  [
    { name: 'Calculators', href: '/calculators' },
    { name: 'Reports', href: '/reports' },
    { name: 'History', href: '/history' },
  ],
];

const linkBase =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-control px-3 text-sm transition-colors duration-short ease-dose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const linkIdle = 'text-muted-foreground hover:bg-accent hover:text-foreground';
// The current page is the one place the header uses the signal family.
const linkCurrent = 'bg-signal-soft font-medium text-signal-on-soft';

const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const isActive = (href: string) => location.pathname === href;
  const initial = user?.email?.charAt(0).toUpperCase();

  return (
    <header
      role="banner"
      className={`sticky top-0 z-50 border-b border-border ${user ? 'bg-secondary' : 'bg-background'}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-[100] focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-control focus:bg-foreground focus:px-4 focus:text-sm focus:font-medium focus:text-background"
      >
        Skip to content
      </a>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="flex min-h-16 items-center gap-3 lg:gap-6">
          {/* Logo: the mark alone on a phone, so every action stays in the bar. */}
          <Link
            to="/"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-label="FinSage home"
          >
            <span className="sm:hidden"><Brand compact /></span>
            <span className="hidden sm:inline-flex"><Brand /></span>
          </Link>

          {/* Desktop Navigation */}
          {user ? (
            <nav className="hidden min-w-0 items-center gap-3 lg:flex" role="navigation" aria-label="Main navigation">
              {workspaceGroups.map((group, index) => (
                <ul key={group[0].href} className={`flex items-center gap-0.5 ${index > 0 ? 'border-l border-border pl-3' : ''}`}>
                  {group.map((item) => (
                    <li key={item.href}>
                      <Link
                        to={item.href}
                        className={`${linkBase} ${isActive(item.href) ? linkCurrent : linkIdle}`}
                        aria-current={isActive(item.href) ? 'page' : undefined}
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ))}
            </nav>
          ) : (
            <nav className="hidden items-center md:flex" role="navigation" aria-label="Main navigation">
              <ul className="flex items-center gap-0.5">
                {navigationItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      className={`${linkBase} ${isActive(item.href) ? linkCurrent : linkIdle}`}
                      aria-current={isActive(item.href) ? 'page' : undefined}
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* Right side actions */}
          <div className="ml-auto flex items-center gap-2">
            {user && (
              <kbd className="hidden items-center rounded-[6px] border border-border bg-card px-1.5 py-0.5 font-figure text-xs text-muted-foreground xl:inline-flex">
                ⌘K
              </kbd>
            )}
            {user && <AlertsMenu />}
            {/* Under 360px the signed-out bar keeps Sign in and Get started; the theme toggle moves into the menu. */}
            <ThemeToggle className={user ? 'max-sm:hidden' : 'fs-hide-narrow'} />

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-11 gap-2 rounded-pill border border-border bg-card pl-1 pr-1 sm:pr-3"
                    aria-label="User menu"
                  >
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.user_metadata?.avatar_url} alt={user.email} />
                      <AvatarFallback className="bg-muted text-sm font-medium text-foreground">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden text-sm font-medium sm:inline" aria-hidden="true">Profile</span>
                    <ChevronDown className="hidden text-muted-foreground sm:block" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-60" align="end" forceMount>
                  <div className="flex items-center gap-3 p-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user.user_metadata?.avatar_url} />
                      <AvatarFallback className="bg-muted font-medium text-foreground">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col">
                      <p className="text-sm font-medium text-foreground">
                        {user.user_metadata?.name || 'User'}
                      </p>
                      <p className="max-w-[160px] truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="flex cursor-pointer items-center">
                      <User className="mr-2 h-4 w-4" aria-hidden="true" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings" className="flex cursor-pointer items-center">
                      <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/history" className="flex cursor-pointer items-center">
                      <History className="mr-2 h-4 w-4" aria-hidden="true" />
                      History
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-error focus:text-error">
                    <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-1 sm:gap-2">
                <Button asChild variant="ghost" className="px-3">
                  <Link to="/auth/login">
                    Sign in
                  </Link>
                </Button>
                <Button asChild variant="secondary" className="px-3 sm:px-4">
                  <Link to="/auth/register">
                    Get started
                  </Link>
                </Button>
              </div>
            )}

            {/* Mobile menu button */}
            <div className={user ? 'lg:hidden' : 'md:hidden'}>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-navigation"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={`border-t border-border ${user ? 'lg:hidden' : 'md:hidden'}`}
            >
              <nav id="mobile-navigation" className="flex flex-col py-3" role="navigation" aria-label="Mobile navigation">
                {user ? (
                  <>
                    {workspaceGroups.map((group, index) => (
                      <Fragment key={group[0].href}>
                        {index > 0 && <div className="my-2 border-t border-border" />}
                        {group.map((item) => (
                          <Link
                            key={item.href}
                            to={item.href}
                            className={`${linkBase} ${isActive(item.href) ? linkCurrent : linkIdle}`}
                            aria-current={isActive(item.href) ? 'page' : undefined}
                            onClick={() => setIsMobileMenuOpen(false)}
                          >
                            {item.name}
                          </Link>
                        ))}
                      </Fragment>
                    ))}
                    <div className="my-2 border-t border-border" />
                    <Link to="/profile" className={`${linkBase} ${linkIdle}`} onClick={() => setIsMobileMenuOpen(false)}>Profile</Link>
                    <Link to="/settings" className={`${linkBase} ${linkIdle}`} onClick={() => setIsMobileMenuOpen(false)}>Settings</Link>
                    <div className="flex min-h-11 items-center justify-between pl-3 text-sm text-muted-foreground sm:hidden">
                      Theme
                      <ThemeToggle />
                    </div>
                    <button
                      type="button"
                      onClick={() => { handleSignOut(); setIsMobileMenuOpen(false); }}
                      className={`${linkBase} text-left text-error hover:bg-error-soft`}
                    >
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    {navigationItems.map((item) => (
                      <Link
                        key={item.href}
                        to={item.href}
                        className={`${linkBase} ${isActive(item.href) ? linkCurrent : linkIdle}`}
                        aria-current={isActive(item.href) ? 'page' : undefined}
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                    <div className="flex min-h-11 items-center justify-between pl-3 text-sm text-muted-foreground fs-only-narrow">
                      Theme
                      <ThemeToggle />
                    </div>
                    <div className="my-2 border-t border-border" />
                    <div className="flex gap-2 pb-1">
                      <Button asChild variant="secondary" className="flex-1">
                        <Link to="/auth/login">Sign in</Link>
                      </Button>
                      <Button asChild className="flex-1">
                        <Link to="/auth/register">Get started</Link>
                      </Button>
                    </div>
                  </>
                )}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};

export default Header;
