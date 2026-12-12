import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Calculator, CircleDollarSign, Compass, Newspaper, ShieldCheck, Target } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import '@/styles/landing.css';
import '@/styles/pages.css';

const features = [
  { icon: BarChart3, title: 'Track investments', description: 'Record holdings and review their value in one place.', href: '/investments' },
  { icon: Target, title: 'Plan goals', description: 'Set a target, add contributions, and follow your progress.', href: '/goals' },
  { icon: CircleDollarSign, title: 'Plan debt repayment', description: 'Compare snowball and avalanche payoff approaches.', href: '/debt' },
  { icon: Calculator, title: 'Run the numbers', description: 'Explore savings, investment, and repayment scenarios with calculators.', href: '/calculators' },
  { icon: Compass, title: 'Explore your risk profile', description: 'Use a short questionnaire to reflect on how you view investment risk.', href: '/quiz' },
  { icon: Newspaper, title: 'Read market briefings', description: 'Review India and US market headlines from Google News and Yahoo Finance, refreshed every 30 minutes.', href: '/dashboard' },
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
            <ul className="lp-rows" aria-label="FinSage tools">
              {features.map(({ icon: Icon, title, description, href }) => (
                <li key={title} className="lp-row">
                  <Link to={href} aria-label={`Explore ${title.toLowerCase()}`}>
                    <h2>{title}</h2>
                    <p>{description}</p>
                    <span className="lp-row__go" aria-hidden="true"><Icon className="h-4 w-4" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-band" aria-labelledby="limits-heading">
          <div className="lp-container lp-close">
            <div className="lp-head">
              <h2 id="limits-heading">Use each tool for the next decision.</h2>
              <p className="lp-band__note">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                FinSage helps organize information and explore scenarios. Market data can be delayed or incomplete, and generated insights are educational. They are not personalized financial, investment, or tax advice.
              </p>
            </div>
            <Link to="/auth/register" className="lp-btn lp-btn--signal">
              Create your account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </PageTransition>
    <Footer />
  </div>
);

export default Features;
