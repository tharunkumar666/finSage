import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import '@/styles/landing.css';
import '@/styles/pages.css';

const LAST_UPDATED = '22 December 2026';

const sections = [
  { id: 'information-collection', title: '1. Information we keep' },
  { id: 'data-usage', title: '2. How we use it' },
  { id: 'data-storage', title: '3. Where it is kept' },
  { id: 'third-party-services', title: '4. Services we use' },
  { id: 'user-rights', title: '5. Your choices and deletion' },
  { id: 'contact', title: '6. Changes and contact' },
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
          <p>Last updated: {LAST_UPDATED}</p>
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
            <h2 id="information-collection-h">1. Information we keep</h2>
            <p>We keep what you enter: your name, email address, country and currency, investments, debts, goals, saved plans, risk profile, settings, and your answers to goal questions. If you add them, we also keep an emergency contact and a bank name with the last four digits of the account number.</p>
            <p>We record sign-ins and the changes you make, so you can see them on your History page. Our sign-in provider also records when you signed in, your IP address and your browser type. We do not track which pages you visit, and we do not use advertising or analytics trackers.</p>
          </section>

          <section id="data-usage" aria-labelledby="data-usage-h">
            <h2 id="data-usage-h">2. How we use it</h2>
            <p>We use your information to run the features you choose: tracking, reports, calculations, goals and optional AI explanations. We do not sell your personal data.</p>
          </section>

          <section id="data-storage" aria-labelledby="data-storage-h">
            <h2 id="data-storage-h">3. Where it is kept</h2>
            <p>Your records are stored in the FinSage database, run by Supabase, and are set up so that other FinSage users cannot open them. Some things stay on your own device: your sign-in, your theme, and recent market and AI summaries, kept for up to 24 hours.</p>
            <p>FinSage does not connect to bank accounts. Do not enter bank passwords, full account numbers or other credentials into the app.</p>
          </section>

          <section id="third-party-services" aria-labelledby="third-party-services-h">
            <h2 id="third-party-services-h">4. Services we use</h2>
            <ul>
              <li><strong>Supabase</strong>: sign-in, database and server functions.</li>
              <li><strong>Vercel</strong>: hosting for the website.</li>
              <li><strong>Google Gemini and OpenRouter</strong>: AI explanations. A portfolio review sends your holdings as percentages, without their names, and your risk profile. Stock notes send details of the stock you picked, and the budget if you enter one. We do not send your name or email. Each provider handles requests under its own terms.</li>
              <li><strong>Yahoo Finance</strong>: stock prices, exchange rates and headlines. It receives the name or code being looked up, not who you are.</li>
              <li><strong>AMFI and Google News</strong>: Indian mutual fund prices and headlines. We download these without sending any of your information.</li>
            </ul>
            <p>Links to other sites, such as Moneycontrol, Sensibull and Google Finance, follow those sites’ own policies.</p>
          </section>

          <section id="user-rights" aria-labelledby="user-rights-h">
            <h2 id="user-rights-h">5. Your choices and deletion</h2>
            <p>You can view and change your information in the app at any time, and print a report or save it as a PDF from Reports.</p>
            <p>You can delete your account in Settings, under Account. After you confirm with your password, your sign-in and everything saved in your account are removed from our live database straight away. This cannot be undone. Copies in our database provider’s routine backups, where they exist, are removed as those backups expire.</p>
          </section>

          <section id="contact" aria-labelledby="contact-h">
            <h2 id="contact-h">6. Changes and contact</h2>
            <p>If this policy changes, we will update this page and the date at the top.</p>
            <p>For privacy questions, please use our <a href="/contact">Contact page</a>.</p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
