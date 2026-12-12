
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Brand from '@/components/Brand';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    Product: [
      { name: 'Risk Assessment', href: '/quiz' },
      { name: 'Investments', href: '/investments' },
      { name: 'Calculators', href: '/calculators' },
      { name: 'Debt payoff', href: '/debt' },
      { name: 'Goals', href: '/goals' },
    ],
    Company: [
      { name: 'About', href: '/about' },
      { name: 'Features', href: '/features' },
      { name: 'Contact', href: '/contact' },
      { name: 'Premium', href: '/premium' },
    ],
    Support: [
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Terms of Service', href: '/terms' },
      { name: 'Help Center', href: '/help' },
    ],
  };

  return (
    <footer role="contentinfo" className="border-t border-border bg-secondary/60">
      <div className="mx-auto max-w-[1440px] px-4 pb-8 pt-16 sm:px-6 lg:px-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-12 mb-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link to="/" className="mb-4 inline-flex rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="FinSage home">
              <Brand />
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed mb-5 max-w-sm">
              A personal finance workspace to track investments, plan goals, and manage debt.
            </p>
            <Link to="/contact" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-primary hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Contact FinSage
            </Link>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h3 className="mb-4 text-sm font-semibold text-foreground">
                {title}
              </h3>
              <ul className="space-y-1">
                {links.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      className="inline-flex min-h-9 items-center text-sm text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-border pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-muted-foreground">© {currentYear} FinSage. Market information is for context, not financial advice.</p>
          <Link to="/privacy" className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">How we handle your data</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
