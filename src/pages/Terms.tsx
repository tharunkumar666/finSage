import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import '@/styles/landing.css';
import '@/styles/pages.css';

const LAST_UPDATED = '22 December 2026';

const sections = [
  { id: 'acceptance', title: '1. Acceptance of Terms' },
  { id: 'description', title: '2. Description of Service' },
  { id: 'accounts', title: '3. User Accounts' },
  { id: 'acceptable-use', title: '4. Acceptable Use' },
  { id: 'disclaimers', title: '5. Disclaimers' },
  { id: 'liability', title: '6. Limitation of Liability' },
  { id: 'changes', title: '7. Changes and Contact' },
];

const sectionIds = sections.map((s) => s.id);

// The clause in view is marked in the contents (aria-current), the way the current nav item is.
function useCurrentSection(ids: string[]) {
  const [current, setCurrent] = useState(ids[0]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      },
      { rootMargin: '-20% 0px -70% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return current;
}

const Terms = () => {
  const current = useCurrentSection(sectionIds);

  return (
    <div className="pg min-h-dvh">
      <Header />
      <main id="main-content" className="lp-container pg-doc">
        <header className="pg-doc__head">
          <h1>Terms of Service</h1>
          <p>Last updated: {LAST_UPDATED}</p>
        </header>

        <nav className="pg-doc__toc" aria-label="Terms of Service sections">
          <p className="pg-doc__toc-label" aria-hidden="true">Contents</p>
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={current === s.id ? 'true' : undefined}>{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="pg-doc__body">
          <section id="acceptance" aria-labelledby="acceptance-h">
            <h2 id="acceptance-h">1. Acceptance of Terms</h2>
            <p>By accessing or using FinSage, you agree to be bound by these Terms of Service. If you do not agree, please do not use the service.</p>
          </section>

          <section id="description" aria-labelledby="description-h">
            <h2 id="description-h">2. Description of Service</h2>
            <p>FinSage is a personal-finance workspace for students and early-career people. It includes investment and debt tracking, savings goals, calculators, market headlines, and optional AI-generated educational summaries.</p>
            <p>Prices, exchange rates and headlines come from outside sources. They can be delayed, wrong or unavailable, so check them before you act. Payoff dates and other projections are estimates based on what you enter.</p>
          </section>

          <section id="accounts" aria-labelledby="accounts-h">
            <h2 id="accounts-h">3. User Accounts</h2>
            <p>You are responsible for maintaining the confidentiality of your account credentials. You must provide accurate information during registration and keep your account details up to date.</p>
            <p>You can delete your account at any time in Settings. Deletion happens straight away and cannot be undone.</p>
          </section>

          <section id="acceptable-use" aria-labelledby="acceptable-use-h">
            <h2 id="acceptable-use-h">4. Acceptable Use</h2>
            <p>You agree not to misuse the service, attempt to gain unauthorized access, or use automated tools to scrape or overload the platform. Any abusive behaviour may result in account suspension.</p>
          </section>

          <section id="disclaimers" aria-labelledby="disclaimers-h">
            <h2 id="disclaimers-h">5. Disclaimers</h2>
            <p><strong>FinSage does not provide real financial advice.</strong> All AI-generated recommendations are for informational and educational purposes only. They should not be considered as professional financial, investment, or tax advice. Always consult a SEBI-registered financial advisor before making investment decisions.</p>
          </section>

          <section id="liability" aria-labelledby="liability-h">
            <h2 id="liability-h">6. Limitation of Liability</h2>
            <p>FinSage and its creators shall not be liable for any financial losses, damages, or adverse outcomes resulting from the use of this platform or reliance on its AI-generated insights. Use the service at your own risk.</p>
          </section>

          <section id="changes" aria-labelledby="changes-h">
            <h2 id="changes-h">7. Changes and Contact</h2>
            <p>We may change the service or these terms. When the terms change, we will update this page and the date at the top.</p>
            <p>For questions, please use our <a href="/contact">Contact page</a>.</p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default Terms;
