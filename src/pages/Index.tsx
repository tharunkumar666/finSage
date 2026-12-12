import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Check, CircleDollarSign, Plus, ShieldCheck, Wallet } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import '@/styles/landing.css';

const planRows = [
  { icon: BarChart3, title: 'Know what you own', description: 'Keep your holdings together and understand how your portfolio is changing.', href: '/investments' },
  { icon: CircleDollarSign, title: 'Give your goals a route', description: 'Set a target, track your progress, and adjust the path as life changes.', href: '/goals' },
  { icon: ArrowDownRight, title: 'Choose how to pay down debt', description: 'Compare snowball and avalanche methods to see which approach fits you.', href: '/debt' },
];

const steps = [
  { title: 'Bring it together', description: 'Add your investments, goals, and debts to your private workspace.' },
  { title: 'See the trade-offs', description: 'Review how each part fits, and use tools built for the decision in front of you.' },
  { title: 'Check in as life changes', description: 'Return to your overview, track what moved, and adjust your plan.' },
];

const Index = () => {
  const { user } = useAuth();
  const primaryHref = user ? '/dashboard' : '/auth/register';
  const [step, setStep] = useState(1);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setStep(Number((entry.target as HTMLElement).dataset.index));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    stepRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lp min-h-dvh">
      <Header />
      <main id="main-content">
        <section className="lp-hero" aria-labelledby="hero-heading">
          <div className="lp-container lp-hero__grid">
            <div className="lp-settle">
              <h1 id="hero-heading">See the whole picture.</h1>
              <p className="lp-hero__lead">Investments, goals, and debt belong in the same conversation.</p>
              <div className="lp-hero__actions">
                <Link to={primaryHref} className="lp-btn lp-btn--signal">
                  {user ? 'Go to your overview' : 'Start your money map'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/features" className="lp-link">Explore the workspace</Link>
              </div>
              <p className="lp-hero__note">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Your information stays yours. Market context is educational, not advice.
              </p>
            </div>
            <div className="lp-settle lp-settle--late">
              <MoneyMap />
            </div>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="plan-heading">
          <div className="lp-container lp-rows-wrap">
            <div className="lp-head">
              <h2 id="plan-heading">What does FinSage keep together?</h2>
              <p>Saving for something, growing investments, and paying down debt all draw from the same life.</p>
              <Link to={user ? '/dashboard' : '/auth/register'} className="lp-link">
                {user ? 'Open your overview' : 'Bring your plan together'}
              </Link>
            </div>
            <ul className="lp-rows">
              {planRows.map(({ icon: Icon, title, description, href }) => (
                <li key={title} className="lp-row">
                  <Link to={user ? href : '/auth/register'} aria-label={`${user ? 'Explore' : 'Get started with'} ${title}`}>
                    <h3>{title}</h3>
                    <p>{description}</p>
                    <span className="lp-row__go" aria-hidden="true"><Icon className="h-4 w-4" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="rhythm-heading">
          <div className="lp-container">
            <div className="lp-head">
              <h2 id="rhythm-heading">How does a plan come together?</h2>
              <p>A useful plan starts with where you are, not where someone else says you should be.</p>
            </div>
            <div className="lp-pinned">
              <div className="lp-pinned__visual" aria-hidden="true">
                <MoneyMap step={step} />
              </div>
              <ol className="lp-steps">
                {steps.map((item, index) => (
                  <li
                    key={item.title}
                    className="lp-step"
                    data-index={index + 1}
                    data-active={step === index + 1}
                    ref={(el) => { stepRefs.current[index] = el; }}
                  >
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="lp-band" aria-labelledby="signals-heading">
          <div className="lp-container lp-band__grid">
            <div className="lp-head">
              <h2 id="signals-heading">Where does market context come from?</h2>
              <p>A concise briefing for India and US markets, refreshed every 30 minutes.</p>
              <p className="lp-band__note">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Headlines help you explore what is happening. They are not recommendations to buy or sell.
              </p>
            </div>
            <div>
              <div className="lp-markets">
                <article className="lp-market">
                  <small>India</small>
                  <h3>NSE &amp; BSE</h3>
                  <p>News and themes shaping the Indian market.</p>
                  <dl><dt>Source</dt><dd>Google News</dd></dl>
                </article>
                <article className="lp-market">
                  <small>United States</small>
                  <h3>NYSE &amp; Nasdaq</h3>
                  <p>Headlines that put US market moves in context.</p>
                  <dl><dt>Source</dt><dd>Yahoo Finance</dd></dl>
                </article>
              </div>
              <div className="lp-band__foot">
                <span>Quote lookups use Yahoo Finance. Confirm prices before acting.</span>
                <a href="https://www.google.com/finance/" target="_blank" rel="noopener noreferrer" className="lp-link">
                  Check Google Finance <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="faq-heading">
          <div className="lp-container lp-rows-wrap">
            <div className="lp-head">
              <h2 id="faq-heading">Is FinSage financial advice?</h2>
              <p>No. Market information is for context, not financial advice.</p>
            </div>
            <ul className="lp-faq">
              <li>
                <details>
                  <summary><h3>Who sees my information?</h3><Plus className="h-5 w-5" aria-hidden="true" /></summary>
                  <div className="lp-faq__answer"><div>
                    <p>Your information stays yours, in a private workspace.</p>
                    <Link to="/privacy" className="lp-link">How we handle your data</Link>
                  </div></div>
                </details>
              </li>
              <li>
                <details>
                  <summary><h3>Where do quotes come from?</h3><Plus className="h-5 w-5" aria-hidden="true" /></summary>
                  <div className="lp-faq__answer"><div>
                    <p>Investment lookups show an indicative Yahoo Finance quote you can cross-check on Google Finance.</p>
                  </div></div>
                </details>
              </li>
            </ul>
          </div>
        </section>

        <section className="lp-section" aria-labelledby="close-heading">
          <div className="lp-container lp-close">
            <div>
              <h2 id="close-heading">Start with the full picture.</h2>
              <p>Build a practical view of what you have, what you owe, and where you want to go.</p>
            </div>
            <Link to={primaryHref} className="lp-btn lp-btn--outline">
              {user ? 'Open FinSage' : 'Create your free account'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

function MoneyMap({ step }: { step?: number }) {
  return (
    <div className="lp-map" data-step={step}>
      <div className="lp-map__caption lp-map__caption--top">
        <span><strong>Your money map</strong>Three parts of one plan</span>
        <span>Workspace preview</span>
      </div>
      <ul className="lp-map__nodes">
        <li className="lp-node"><Wallet className="h-5 w-5" aria-hidden="true" /><span><strong>Investments</strong><span>What you own</span></span></li>
        <li className="lp-node"><CircleDollarSign className="h-5 w-5" aria-hidden="true" /><span><strong>Goals</strong><span>Where you’re headed</span></span></li>
        <li className="lp-node"><ArrowDownRight className="h-5 w-5" aria-hidden="true" /><span><strong>Debt</strong><span>What you’re paying down</span></span></li>
      </ul>
      <svg className="lp-map__wire" viewBox="0 0 72 240" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 C36 40 30 120 72 120 M0 120 H72 M0 200 C36 200 30 120 72 120" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" />
      </svg>
      <div className="lp-next">
        <small>One next step</small>
        <p>Grounded in your bigger picture.</p>
        <em><Check className="h-4 w-4" aria-hidden="true" /> Your plan, your pace</em>
      </div>
      <div className="lp-map__caption lp-map__caption--bottom">
        <span>Built for real-life decisions</span>
        <span>India + US market context</span>
      </div>
    </div>
  );
}

export default Index;
