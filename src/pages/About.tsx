import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import { Button } from '@/components/ui/button';
import '@/styles/landing.css';
import '@/styles/pages.css';

const values = [
  { title: 'Make the picture clearer', description: 'Bring investments, savings goals, and debt into one view so it is easier to see how each part relates.' },
  { title: 'Show the trade-offs', description: 'Use calculators and payoff scenarios to explore options. The choice stays yours.' },
  { title: 'Be clear about limits', description: 'Market data and generated summaries can be incomplete or wrong. FinSage is an educational tool, not a financial adviser.' },
];

const About = () => (
  <div className="pg min-h-dvh">
    <Header />
    <PageTransition>
      <main id="main-content">
        <section className="pg-hero pg-hero--fill" aria-labelledby="about-heading">
          <div className="lp-container pg-hero__grid">
            <div>
              <h1 id="about-heading">Personal finance makes more sense in context.</h1>
              <p className="pg-hero__lead">A workspace for keeping track of investments, goals, and debt.</p>
            </div>
            <div className="pg-tray dose-plastic">
              <dl className="pg-facts">
                <div><dt>Made for</dt><dd>Students and early-career people</dd></div>
                <div><dt>Helps you</dt><dd>Organize the moving parts and explore your options</dd></div>
                <div><dt>Pace</dt><dd>Your own</dd></div>
              </dl>
            </div>
          </div>
        </section>

        <section className="pg-section" aria-labelledby="works-heading">
          <div className="lp-container lp-rows-wrap">
            <div className="lp-head pg-sticky">
              <h2 id="works-heading">How FinSage works</h2>
            </div>
            <ol className="pg-rows">
              {values.map(({ title, description }) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="pg-section" aria-labelledby="start-heading">
          <div className="lp-container pg-close">
            <div>
              <h2 id="start-heading">Start with the part you want to understand.</h2>
              <p>Add a holding, set a goal, compare debt payoff methods, or read the market briefing. You can build your picture one step at a time.</p>
            </div>
            <Button asChild size="lg">
              <Link to="/features">
                Explore the tools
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

export default About;
