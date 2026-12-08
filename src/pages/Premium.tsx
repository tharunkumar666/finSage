import { Link } from 'react-router-dom';
import { ArrowRight, CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const Premium = () => (
  <div className="min-h-dvh bg-background">
    <Header />
    <main id="main-content" className="mx-auto flex min-h-[55dvh] max-w-3xl flex-col justify-center px-5 py-16 sm:px-8">
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><CircleHelp className="h-6 w-6" aria-hidden="true" /></span>
      <p className="mb-3 text-sm font-semibold text-primary">FinSage Premium</p>
      <h1 className="font-display text-4xl font-semibold tracking-[-.05em] sm:text-5xl">Subscriptions aren’t available yet.</h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">Premium plans and payments are still in development. No subscription is required to explore the tools currently available in FinSage.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild className="rounded-xl"><Link to="/features">See available tools<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link></Button>
        <Button asChild variant="outline" className="rounded-xl"><Link to="/help">Read help</Link></Button>
      </div>
    </main>
    <Footer />
  </div>
);

export default Premium;
