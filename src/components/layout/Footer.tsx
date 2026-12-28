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

// Links are 36px tall on touch screens and 28px where a mouse points, so the footer stays short.
const footerLink =
  'inline-flex min-h-9 items-center whitespace-nowrap text-sm text-muted-foreground underline-offset-4 transition-colors duration-micro hover:text-foreground hover:underline hover:decoration-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [@media(pointer:fine)]:min-h-7';

// Colophon: the wordmark and one line, three short columns of links, the disclaimer below a hairline.
const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer role="contentinfo" className="border-t border-border bg-secondary">
      <div className="mx-auto max-w-[1440px] px-4 pb-4 pt-5 sm:px-6 md:pt-6 lg:px-16">
        <div className="grid gap-3 md:grid-cols-5 md:gap-6">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex min-h-11 items-center rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label="FinSage home">
              <Brand />
            </Link>
            <p className="mt-1 hidden max-w-sm text-sm text-muted-foreground md:block">
              A personal finance workspace to track investments, plan goals, and manage debt.
            </p>
          </div>

          <div className="flex justify-between gap-x-3 md:col-span-3 md:grid md:grid-cols-3">
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title}>
                <h3 className="font-body text-sm font-medium tracking-normal text-foreground">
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

        <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
          © {currentYear} FinSage. Market information is for context, not financial advice.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
