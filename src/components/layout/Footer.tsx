import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import Brand from '@/components/Brand';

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

// Every footer link is a 44px target: min-h-11 tall, min-w-11 wide even for a short word.
const footerLink =
  'inline-flex min-h-11 min-w-11 items-center text-sm text-muted-foreground underline-offset-4 transition-colors duration-micro hover:text-foreground hover:underline hover:decoration-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

// Colophon: the wordmark and one line on the left, three short columns of links, the disclaimer below a hairline.
const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer role="contentinfo" className="border-t border-border bg-secondary">
      <div className="mx-auto max-w-[1440px] px-4 pb-8 pt-14 sm:px-6 lg:px-16">
        <div className="mb-10 grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link to="/" className="mb-4 inline-flex min-h-11 items-center rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label="FinSage home">
              <Brand />
            </Link>
            <p className="mb-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              A personal finance workspace to track investments, plan goals, and manage debt.
            </p>
            <Link to="/contact" className={`${footerLink} gap-2 font-medium text-foreground`}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Contact FinSage
            </Link>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h3 className="mb-2 font-body text-sm font-medium tracking-normal text-foreground">
                {title}
              </h3>
              <ul>
                {links.map((link) => (
                  <li key={link.name}>
                    <Link to={link.href} className={footerLink}>
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-start justify-between gap-2 border-t border-border pt-6 sm:flex-row sm:items-center">
          <p className="text-sm text-muted-foreground">© {currentYear} FinSage. Market information is for context, not financial advice.</p>
          <Link to="/privacy" className={footerLink}>How we handle your data</Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
