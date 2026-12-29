import { useEffect, useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import GrievanceContact from '@/components/legal/GrievanceContact';
import { LAST_UPDATED } from '@/lib/legal';
import '@/styles/landing.css';
import '@/styles/pages.css';

const sections = [
  { id: 'who', title: '1. Who this covers' },
  { id: 'information-collection', title: '2. Information we keep' },
  { id: 'data-usage', title: '3. Why we use it, and your consent' },
  { id: 'third-party-services', title: '4. Services that help us' },
  { id: 'data-storage', title: '5. Where it is kept' },
  { id: 'retention', title: '6. How long we keep it' },
  { id: 'security', title: '7. How we protect it' },
  { id: 'user-rights', title: '8. Your rights' },
  { id: 'contact', title: '9. Complaints and contact' },
  { id: 'changes', title: '10. Changes' },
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
          <section id="who" aria-labelledby="who-h">
            <h2 id="who-h">1. Who this covers</h2>
            <p>This policy explains how FinSage handles personal information. It is written to follow India’s Information Technology Act, 2000 and its 2011 rules on sensitive personal data, and to prepare for the Digital Personal Data Protection Act, 2023, whose main duties are due to apply from May 2027.</p>
            <p>FinSage is only for people aged 18 or over. If we learn that an account belongs to someone younger, we will delete it.</p>
          </section>

          <section id="information-collection" aria-labelledby="information-collection-h">
            <h2 id="information-collection-h">2. Information we keep</h2>
            <ul>
              <li><strong>Account:</strong> your name, email address, country and currency. Your password is stored only in scrambled form.</li>
              <li><strong>Financial details you enter:</strong> investments and the buys and sells you record for them, debts, goals, saved plans and risk profile, plus a daily total of what your investments were worth, worked out from them for a performance chart.</li>
              <li><strong>Optional details:</strong> an emergency contact, and a bank name with the last four digits of the account number. If you add someone else’s details, please make sure they are happy with that.</li>
              <li><strong>Use of your account:</strong> sign-ins, the changes you make, your settings, and your answers to goal questions. Our sign-in provider also records your IP address and browser type.</li>
              <li><strong>Messages you send us:</strong> your name, email address and what you write in the Contact form.</li>
              <li><strong>Your agreement:</strong> which version of these pages you accepted, and when.</li>
            </ul>
            <p>Some of this, such as financial details and passwords, can be sensitive personal data under Indian law. We do not track which pages you visit, and we do not use advertising or analytics trackers.</p>
          </section>

          <section id="data-usage" aria-labelledby="data-usage-h">
            <h2 id="data-usage-h">3. Why we use it, and your consent</h2>
            <p>We use your information only to run the features you choose: tracking, reports, calculations, goals, optional AI explanations, and keeping your account safe. We do not sell it or use it for advertising.</p>
            <p>We rely on the consent you give when you create an account. You do not have to add financial or optional details, but the features that need them will not work without them. You can take back your consent at any time by deleting the details or your account in Settings. That does not affect what was done before.</p>
          </section>

          <section id="third-party-services" aria-labelledby="third-party-services-h">
            <h2 id="third-party-services-h">4. Services that help us</h2>
            <ul>
              <li><strong>Supabase:</strong> sign-in, database and server functions.</li>
              <li><strong>Vercel:</strong> hosting for the website.</li>
              <li><strong>Google Gemini, Groq, Cerebras and OpenRouter:</strong> AI explanations, only when you ask for one. Gemini answers first; the others step in only if it is busy or down. A portfolio review sends your holdings as percentages, without their names. It includes your risk profile only if you turn that on in Settings. Stock notes send details of the stock you picked, and the budget if you enter one. We do not send your name or email. Each provider handles requests under its own terms.</li>
              <li><strong>Gmail (Google):</strong> delivers account emails, such as confirming your address or resetting your password. It handles your email address and the message.</li>
              <li><strong>Resend:</strong> delivers messages from our Contact form to our inbox. It handles the name, email address and message you type there.</li>
              <li><strong>Yahoo Finance:</strong> stock prices, exchange rates and headlines. It receives the name or code being looked up, not who you are.</li>
              <li><strong>NSE India:</strong> end-of-day stock and market figures. It receives only a combined list of stock codes held by everyone using FinSage, not who holds them.</li>
              <li><strong>AMFI and Google News:</strong> Indian mutual fund prices and headlines. We download these without sending any of your information.</li>
            </ul>
            <p>We share information with anyone else only if the law requires it. Links to other sites, such as Moneycontrol, Sensibull and Google Finance, follow those sites’ own policies.</p>
          </section>

          <section id="data-storage" aria-labelledby="data-storage-h">
            <h2 id="data-storage-h">5. Where it is kept</h2>
            <p>Your records are stored in our Supabase database in Sydney, Australia, so they are kept outside India. The website and AI services may also handle information in other countries. By creating an account you agree to this transfer. We will follow any limits the Government of India sets on it.</p>
            <p>Your sign-in, your theme, and recent market and AI summaries stay on your own device. The summaries are kept for up to 24 hours.</p>
          </section>

          <section id="retention" aria-labelledby="retention-h">
            <h2 id="retention-h">6. How long we keep it</h2>
            <p>We keep your information while you have an account. When you delete something, it is removed from our live database straight away. When you delete your account in Settings, your sign-in and everything saved in the account go with it, and this cannot be undone.</p>
            <p>Alerts are kept for 90 days. Contact messages are not part of your account: we keep them for up to one year, and you can ask us to delete them sooner.</p>
            <p>Copies in our database provider’s routine backups, where they exist, are removed as those backups expire. If a law requires us to keep a particular record for longer, we will keep only that record, only for that time.</p>
          </section>

          <section id="security" aria-labelledby="security-h">
            <h2 id="security-h">7. How we protect it</h2>
            <p>Connections are encrypted, database rules stop other FinSage users from opening your records, and Settings shows the devices signed in to your account. No service can promise perfect security.</p>
            <p>If a security incident affects your information, we will tell you what happened and what you can do, and report it to the authorities as the law requires. FinSage does not connect to bank accounts. Never enter bank passwords, PINs, OTPs or full account numbers in the app.</p>
          </section>

          <section id="user-rights" aria-labelledby="user-rights-h">
            <h2 id="user-rights-h">8. Your rights</h2>
            <p>You can:</p>
            <ul>
              <li>see and correct your information in the app at any time, or ask us for a summary of what we hold and who it was shared with;</li>
              <li>delete any of it, or your whole account;</li>
              <li>take back your consent;</li>
              <li>name someone to use these rights for you if you die or become unable to;</li>
              <li>complain to us, and get an answer.</li>
            </ul>
            <p>For anything you cannot do in the app, write to our Grievance Officer below. We will reply within one month.</p>
          </section>

          <section id="contact" aria-labelledby="contact-h">
            <h2 id="contact-h">9. Complaints and contact</h2>
            <GrievanceContact />
            <p>These details are also on our <a href="/contact">Contact page</a>. Please write to us first, so we can put things right. If you are not satisfied, you can complain to the Data Protection Board of India once its complaint process applies to your case, or use any other remedy the law gives you.</p>
          </section>

          <section id="changes" aria-labelledby="changes-h">
            <h2 id="changes-h">10. Changes</h2>
            <p>If this policy changes, we will update this page and the date at the top. If we want to use your information for something new, we will ask you first.</p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
