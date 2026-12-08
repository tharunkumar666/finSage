
import { Link } from 'react-router-dom';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import Brand from '@/components/Brand';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    product: [
      { name: 'Risk Assessment', href: '/quiz' },
      { name: 'Investments', href: '/investments' },
      { name: 'Calculators', href: '/calculators' },
      { name: 'Debt payoff', href: '/debt' },
      { name: 'Goals', href: '/goals' },
    ],
    company: [
      { name: 'About', href: '/about' },
      { name: 'Features', href: '/features' },
      { name: 'Contact', href: '/contact' },
      { name: 'Premium', href: '/premium' },
    ],
    support: [
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Terms of Service', href: '/terms' },
      { name: 'Help Center', href: '/help' },
    ],
  };

  return (
    <footer role="contentinfo" className="relative overflow-hidden border-t border-border">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-primary/[0.02] pointer-events-none" />
      
      <div className="relative max-w-7xl mx-auto px-6 pt-16 pb-8">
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
              <h3 className="text-sm font-display font-semibold text-foreground mb-4">
                {title}
              </h3>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 flex items-center group"
                    >
                      {link.name}
                      <ArrowUpRight className="h-3 w-3 ml-1 opacity-0 -translate-y-0.5 translate-x-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-hover:translate-x-0 transition-all duration-200" />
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
