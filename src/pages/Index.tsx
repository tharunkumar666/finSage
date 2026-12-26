import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, BarChart3, Check, CircleDollarSign, Plus, ShieldCheck, Wallet } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { AIDisclosure } from '@/components/ui/ai-disclosure';
import '@/styles/landing.css';

const planRows = [
  { icon: BarChart3, title: 'Know what you own', description: 'Keep your holdings together and understand how your portfolio is changing.', href: '/investments', part: 'investments' },
  { icon: CircleDollarSign, title: 'Give your goals a route', description: 'Set a target, track your progress, and adjust the path as life changes.', href: '/goals', part: 'goals' },
  { icon: ArrowDownRight, title: 'Choose how to pay down debt', description: 'Compare snowball and avalanche methods to see which approach fits you.', href: '/debt', part: 'debt' },
];

const steps = [
  { title: 'Bring it together', description: 'Add your investments, goals, and debts to your private workspace.' },
  { title: 'See the trade-offs', description: 'Review how each part fits, and use tools built for the decision in front of you.' },
  { title: 'Check in as life changes', description: 'Return to your overview, track what moved, and adjust your plan.' },
];

type NavigatorHints = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

// The rich first screen (grain, window light, tilted compartments) only when the device can afford it.
// Reduced motion, reduced data, Save-Data or 4 GB of memory or less get the flat, still version.
function canAffordRichHero() {
  if (typeof window === 'undefined') return false;
  const media = (query: string) => typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  if (media('(prefers-reduced-motion: reduce)') || media('(prefers-reduced-data: reduce)')) return false;
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return false;
  return true;
}

const Index = () => {
  const { user } = useAuth();
  const primaryHref = user ? '/dashboard' : '/auth/register';
  const [step, setStep] = useState(1);
  const [rich] = useState(canAffordRichHero);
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
        <section className="lp-hero" data-rich={rich ? 'true' : undefined} aria-labelledby="hero-heading">
          {rich && (
            <div className="lp-hero__light" aria-hidden="true"><i /><i /><i /><i /></div>
          )}
          <div className="lp-container lp-hero__grid">
            <div className="lp-settle">
              <h1 id="hero-heading">See the whole picture.</h1>
              <p className="lp-hero__lead">Investments, goals, and debt belong in the same conversation.</p>
              <div className="lp-hero__actions">
                <Link to={primaryHref} className="lp-btn lp-btn--signal">
                  {user ? 'Go to your overview' : 'Start your money map'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/features" className="lp-btn">Explore the workspace</Link>
              </div>
              <p className="lp-hero__note">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Your information stays yours. Market context is educational, not advice.
              </p>
            </div>
            <div className="lp-settle lp-settle--late">
              <MoneyMap tilted={rich} />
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
            <ul className="lp-rows lp-rows--parts">
              {planRows.map(({ icon: Icon, title, description, href, part }) => (
                <li key={title} className="lp-row">
                  <Link to={user ? href : '/auth/register'} aria-label={`${user ? 'Explore' : 'Get started with'} ${title}`}>
                    <span className={`lp-row__chip dose-plastic dose-plastic--${part}`} aria-hidden="true"><Icon className="h-5 w-5" /></span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                    <span className="lp-row__go" aria-hidden="true"><ArrowRight className="h-4 w-4" /></span>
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
              <p>A concise briefing on India and markets around the world, refreshed every 15 minutes.</p>
              <AIDisclosure className="lp-band__ai" />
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
                  <dl><dt>Source</dt><dd>Google News, Yahoo Finance</dd></dl>
                </article>
                <article className="lp-market">
                  <small>Around the world</small>
                  <h3>US, Europe, Asia &amp; more</h3>
                  <p>Headlines from every major region, and the global economy.</p>
                  <dl><dt>Source</dt><dd>Google News, Yahoo Finance</dd></dl>
                </article>
              </div>
              <div className="lp-band__foot">
                <span>Stock prices come from Yahoo Finance and fund prices from AMFI. Confirm before acting.</span>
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
                    <p>Stocks and ETFs show an indicative Yahoo Finance quote you can cross-check on Google Finance. Indian mutual funds show the latest price published by AMFI. The market view and stock insights use end-of-day figures from NSE India.</p>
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

// The signature: three plastic compartments (investments, goals, debt) joined by dashed lines to one pharmacy label naming the next step.
// tilted turns the tray three-quarter on the paper (first screen, capable devices only); every other use stays flat.
function MoneyMap({ step, tilted = false }: { step?: number; tilted?: boolean }) {
  return (
    <figure className="lp-map" data-step={step} data-tilted={tilted ? 'true' : undefined}>
      <div className="lp-label dose-label">
        <div className="lp-label__head">
          <span><strong>Your money map</strong>Three parts of one plan</span>
          <span>Workspace preview</span>
        </div>
        <div className="lp-label__next">
          <small>One next step</small>
          <p>Grounded in your bigger picture.</p>
        </div>
        <div className="lp-label__stub dose-label__stub">
          <em><Check className="h-4 w-4" aria-hidden="true" /> Your plan, your pace</em>
        </div>
      </div>
      <svg className="lp-map__lines" viewBox="0 0 600 64" preserveAspectRatio="none" aria-hidden="true">
        <path d="M300 0 C300 34 100 30 100 64" />
        <path d="M300 0 V64" />
        <path d="M300 0 C300 34 500 30 500 64" />
      </svg>
      <ul className="lp-map__tray">
        <li className="lp-cell dose-plastic dose-plastic--investments"><Wallet className="h-5 w-5" aria-hidden="true" /><span><strong>Investments</strong><span>What you own</span></span></li>
        <li className="lp-cell dose-plastic dose-plastic--goals"><CircleDollarSign className="h-5 w-5" aria-hidden="true" /><span><strong>Goals</strong><span>Where you’re headed</span></span></li>
        <li className="lp-cell dose-plastic dose-plastic--debt"><ArrowDownRight className="h-5 w-5" aria-hidden="true" /><span><strong>Debt</strong><span>What you’re paying down</span></span></li>
      </ul>
      <figcaption className="lp-map__caption">
        <span>Built for real-life decisions</span>
        <span>India + world market context</span>
      </figcaption>
    </figure>
  );
}

export default Index;
