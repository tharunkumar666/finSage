import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import '@/styles/landing.css';
import '@/styles/pages.css';

const sections = [
  { id: 'information-collection', title: '1. Information Collection' },
  { id: 'data-usage', title: '2. Data Usage' },
  { id: 'data-storage', title: '3. Data Storage' },
  { id: 'third-party-services', title: '4. Third-Party Services' },
  { id: 'user-rights', title: '5. User Rights' },
  { id: 'contact', title: '6. Contact' },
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

const Privacy = () => {
  const current = useCurrentSection(sectionIds);

  return (
    <div className="pg min-h-dvh">
      <Header />
      <main id="main-content" className="lp-container pg-doc">
        <header className="pg-doc__head">
          <h1>Privacy Policy</h1>
          <p>Last updated: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </header>

        <nav className="pg-doc__toc" aria-label="Privacy Policy sections">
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
          <section id="information-collection" aria-labelledby="information-collection-h">
            <h2 id="information-collection-h">1. Information Collection</h2>
            <p>We collect information you provide directly, including your name, email address, financial data (investments, debts, goals), and risk profile preferences. We also collect usage data such as pages visited and features used.</p>
          </section>

          <section id="data-usage" aria-labelledby="data-usage-h">
            <h2 id="data-usage-h">2. Data Usage</h2>
            <p>Your data is used to provide the features you choose, such as investment and debt tracking, goals, calculations, and optional AI-generated educational summaries. Information included in an AI request may be sent to the model provider described below. We do not sell your personal data to third parties.</p>
          </section>

          <section id="data-storage" aria-labelledby="data-storage-h">
            <h2 id="data-storage-h">3. Data Storage</h2>
            <p>Account, investment, goal, debt, and activity records are stored in the FinSage Supabase database and associated with your account. FinSage does not connect to bank accounts. Do not enter bank passwords or other account credentials into the app or an AI prompt.</p>
          </section>

          <section id="third-party-services" aria-labelledby="third-party-services-h">
            <h2 id="third-party-services-h">4. Third-Party Services</h2>
            <p>We use the following third-party services:</p>
            <ul>
              <li><strong>Supabase</strong>: Authentication, database, and backend infrastructure</li>
              <li><strong>OpenRouter</strong>: AI responses. A request can include the investment context shown in the feature you choose to use.</li>
              <li><strong>Google News and Yahoo Finance</strong>: Market headlines and related information for the briefing. Availability and timing can vary.</li>
            </ul>
          </section>

          <section id="user-rights" aria-labelledby="user-rights-h">
            <h2 id="user-rights-h">5. User Rights</h2>
            <p>You have the right to access, update, or delete your personal data at any time through your account settings. You can export your data or request complete account deletion. We will respond to all data requests within 30 days.</p>
          </section>

          <section id="contact" aria-labelledby="contact-h">
            <h2 id="contact-h">6. Contact</h2>
            <p>For privacy-related questions or concerns, please reach out through our <a href="/contact">Contact page</a>.</p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
