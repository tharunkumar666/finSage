import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import GrievanceContact from '@/components/legal/GrievanceContact';
import { LAST_UPDATED } from '@/lib/legal';
import '@/styles/landing.css';
import '@/styles/pages.css';

const sections = [
  { id: 'acceptance', title: '1. Acceptance of Terms' },
  { id: 'eligibility', title: '2. Who can use FinSage' },
  { id: 'description', title: '3. Description of Service' },
  { id: 'accounts', title: '4. User Accounts' },
  { id: 'acceptable-use', title: '5. Acceptable Use' },
  { id: 'disclaimers', title: '6. Disclaimers' },
  { id: 'liability', title: '7. Limitation of Liability' },
  { id: 'ending', title: '8. Ending your use' },
  { id: 'law', title: '9. Law and disputes' },
  { id: 'changes', title: '10. Changes and Contact' },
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
            <p>Our <a href="/privacy">Privacy Policy</a> explains how we handle your information.</p>
          </section>

          <section id="eligibility" aria-labelledby="eligibility-h">
            <h2 id="eligibility-h">2. Who can use FinSage</h2>
            <p>You must be 18 or older and able to enter into a contract under Indian law. FinSage is for your own personal, non-commercial use.</p>
          </section>

          <section id="description" aria-labelledby="description-h">
            <h2 id="description-h">3. Description of Service</h2>
            <p>FinSage is a personal-finance workspace for students and early-career people. It includes investment and debt tracking, savings goals, calculators, market headlines, and optional AI-generated educational summaries.</p>
            <p>Prices, exchange rates and headlines come from outside sources. They can be delayed, wrong or unavailable, so check them before you act. Payoff dates and other projections are estimates based on what you enter.</p>
            <p>FinSage is currently free. If paid features are ever added, you will see the price and agree to it first.</p>
          </section>

          <section id="accounts" aria-labelledby="accounts-h">
            <h2 id="accounts-h">4. User Accounts</h2>
            <p>You are responsible for maintaining the confidentiality of your account credentials. You must provide accurate information during registration and keep your account details up to date.</p>
            <p>You can delete your account at any time in Settings. Deletion happens straight away and cannot be undone.</p>
          </section>

          <section id="acceptable-use" aria-labelledby="acceptable-use-h">
            <h2 id="acceptable-use-h">5. Acceptable Use</h2>
            <p>You agree not to misuse the service, attempt to gain unauthorized access, or use automated tools to scrape or overload the platform. Any abusive behaviour may result in account suspension.</p>
          </section>

          <section id="disclaimers" aria-labelledby="disclaimers-h">
            <h2 id="disclaimers-h">6. Disclaimers</h2>
            <p><strong>FinSage does not provide real financial advice.</strong> All AI-generated recommendations are for informational and educational purposes only. They should not be considered as professional financial, investment, or tax advice. Always consult a SEBI-registered financial advisor before making investment decisions.</p>
            <p>FinSage is not registered with SEBI as an investment adviser or research analyst, and does not give investment advice, research recommendations, or tips on what to buy, sell or hold. It does not hold your money, place trades or sell financial products.</p>
            <p>AI explanations are written by a computer and can be wrong. They are labelled wherever they appear. Investments carry risk, including the loss of the money you put in, and past results do not show what will happen next.</p>
            <p>FinSage is not connected with or approved by SEBI, NSE, BSE, AMFI, Yahoo, Google or any company or fund shown in the app.</p>
          </section>

          <section id="liability" aria-labelledby="liability-h">
            <h2 id="liability-h">7. Limitation of Liability</h2>
            <p>FinSage and its creators shall not be liable for any financial losses, damages, or adverse outcomes resulting from the use of this platform or reliance on its AI-generated insights. Use the service at your own risk.</p>
            <p>This applies only as far as the law allows. Nothing in these terms takes away rights you have under Indian law, including the Consumer Protection Act, 2019 where it applies, or limits liability that cannot legally be limited.</p>
          </section>

          <section id="ending" aria-labelledby="ending-h">
            <h2 id="ending-h">8. Ending your use</h2>
            <p>You can stop using FinSage and delete your account at any time. We may suspend an account that breaks these terms or puts others at risk. Unless there is an urgent reason, we will tell you first and give you a chance to respond.</p>
          </section>

          <section id="law" aria-labelledby="law-h">
            <h2 id="law-h">9. Law and disputes</h2>
            <p>These terms are governed by the laws of India. Please contact us first so we can try to settle any problem. If we cannot, the courts and consumer commissions in India that have authority over the matter can decide it.</p>
          </section>

          <section id="changes" aria-labelledby="changes-h">
            <h2 id="changes-h">10. Changes and Contact</h2>
            <p>We may change the service or these terms. When the terms change, we will update this page and the date at the top. If a change matters to your rights, we will tell you in the app before it applies.</p>
            <GrievanceContact />
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default Terms;
