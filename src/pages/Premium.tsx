import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import '@/styles/landing.css';
import '@/styles/pages.css';

const Premium = () => (
  <div className="pg min-h-dvh">
    <Header />
    <main id="main-content">
      <section className="pg-hero pg-hero--quiet" aria-labelledby="premium-heading">
        <div className="lp-container">
          <h1 id="premium-heading">Subscriptions aren’t available yet.</h1>
          <p className="pg-hero__lead">Premium plans and payments are still in development. No subscription is required to explore the tools currently available in FinSage.</p>
          <div className="pg-hero__actions">
            <Button asChild size="lg">
              <Link to="/features">See available tools<ArrowRight aria-hidden="true" /></Link>
            </Button>
            <Link to="/help" className="lp-link">Read help</Link>
          </div>
        </div>
      </section>
    </main>
    <Footer />
  </div>
);

export default Premium;
