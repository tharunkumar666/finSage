import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Calculator, Compass, CreditCard, LineChart, Newspaper, ShieldCheck, Target } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import { Button } from '@/components/ui/button';
import '@/styles/landing.css';
import '@/styles/pages.css';

const features: { icon: typeof BarChart3; title: string; description: string; href: string; part?: 'investments' | 'goals' | 'debt' }[] = [
  { icon: BarChart3, title: 'Track investments', description: 'Record holdings and review their value in one place.', href: '/investments', part: 'investments' },
  { icon: Target, title: 'Plan goals', description: 'Set a target, add contributions, and follow your progress.', href: '/goals', part: 'goals' },
  { icon: CreditCard, title: 'Plan debt repayment', description: 'Compare snowball and avalanche payoff approaches.', href: '/debt', part: 'debt' },
  { icon: Calculator, title: 'Run the numbers', description: 'Explore savings, investment, and repayment scenarios with calculators.', href: '/calculators' },
  { icon: Compass, title: 'Explore your risk profile', description: 'Use a short questionnaire to reflect on how you view investment risk.', href: '/quiz' },
  { icon: LineChart, title: 'See the market at the close', description: 'Check the main Indian indices and sectors, and how your NSE stocks compare with their past year. End-of-day figures from NSE India.', href: '/dashboard' },
  { icon: Newspaper, title: 'Read market briefings', description: 'Read an India briefing on the Sensex, Nifty and companies in the news, or switch to world markets. From Google News and Yahoo Finance, refreshed every 15 minutes.', href: '/dashboard' },
];

const Features = () => (
  <div className="pg min-h-dvh">
    <Header />
    <PageTransition>
      <main id="main-content">
        <section className="pg-hero pg-hero--quiet" aria-labelledby="features-heading">
          <div className="lp-container lp-rows-wrap">
            <div className="pg-sticky">
              <h1 id="features-heading">The tools for your next money decision.</h1>
              <p className="pg-hero__lead">Keep track of what you own, what you owe, and what you’re saving for.</p>
            </div>
            <ul className="lp-rows pg-index" aria-label="FinSage tools">
              {features.map(({ icon: Icon, title, description, href, part }) => (
                <li key={title} className="lp-row">
                  <Link to={href} aria-label={`Explore ${title.toLowerCase()}`}>
                    <span className={part ? `pg-chip dose-plastic dose-plastic--${part}` : 'pg-chip pg-chip--plain'} aria-hidden="true"><Icon className="h-5 w-5" /></span>
                    <h2>{title}</h2>
                    <p>{description}</p>
                    <span className="lp-row__go" aria-hidden="true"><ArrowRight className="h-4 w-4" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-band" aria-labelledby="limits-heading">
          <div className="lp-container pg-close">
            <div className="lp-head">
              <h2 id="limits-heading">Use each tool for the next decision.</h2>
              <p className="lp-band__note">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                FinSage helps organize information and explore scenarios. Market data can be delayed or incomplete, and generated insights are educational. They are not personalized financial, investment, or tax advice.
              </p>
            </div>
            <Button asChild size="lg" className="focus-visible:outline-[color:var(--color-field-accent)]">
              <Link to="/auth/register">
                Create your account
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </PageTransition>
    <Footer />
  </div>
);

export default Features;
