import { Link } from 'react-router-dom';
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

// Links stay 44px tall on touch screens and tighten to 32px where a mouse points.
const footerLink =
  'inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 transition-colors duration-micro hover:text-foreground hover:underline hover:decoration-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [@media(pointer:fine)]:min-h-8';

// Colophon: the wordmark and one line, three short columns of links, the disclaimer below a hairline.
const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer role="contentinfo" className="border-t border-border bg-secondary">
      <div className="mx-auto max-w-[1440px] px-4 pb-5 pt-8 sm:px-6 lg:px-16">
        <div className="grid gap-6 md:grid-cols-5">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex min-h-11 items-center rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label="FinSage home">
              <Brand />
            </Link>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              A personal finance workspace to track investments, plan goals, and manage debt.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-x-4 md:col-span-3">
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title}>
                <h3 className="mb-1 font-body text-sm font-medium tracking-normal text-foreground">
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
        </div>

        <p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
          © {currentYear} FinSage. Market information is for context, not financial advice.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
