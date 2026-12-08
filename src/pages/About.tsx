import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Eye, Scale, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';

const values = [
  { icon: Eye, title: 'Make the picture clearer', description: 'Bring investments, savings goals, and debt into one view so it is easier to see how each part relates.' },
  { icon: Scale, title: 'Show the trade-offs', description: 'Use calculators and payoff scenarios to explore options. The choice stays yours.' },
  { icon: ShieldCheck, title: 'Be clear about limits', description: 'Market data and generated summaries can be incomplete or wrong. FinSage is an educational tool, not a financial adviser.' },
];

const About = () => (
  <div className="min-h-dvh bg-background">
    <Header />
    <PageTransition>
      <main id="main-content" className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <header className="max-w-3xl">
          <p className="mb-3 text-sm font-semibold text-primary">About FinSage</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-[-.05em] sm:text-5xl">Personal finance makes more sense in context.</h1>
          <p className="mt-6 text-lg leading-8 text-muted-foreground">FinSage is a workspace for keeping track of investments, goals, and debt. It helps students and early-career people organize the moving parts and explore their options at their own pace.</p>
        </header>

        <section className="mt-14 grid gap-4 md:grid-cols-3" aria-label="How FinSage works">
          {values.map(({ icon: Icon, title, description }) => (
            <article key={title} className="border-t-2 border-primary/25 pt-5">
              <Icon className="mb-5 h-5 w-5 text-primary" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </article>
          ))}
        </section>

        <section className="mt-16 grid gap-8 rounded-3xl bg-[#12243a] p-7 text-white sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#d9f36b] text-[#12243a]"><Compass className="h-5 w-5" aria-hidden="true" /></span>
            <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Start with the part you want to understand.</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70">Add a holding, set a goal, compare debt payoff methods, or read the market briefing. You can build your picture one step at a time.</p>
          </div>
          <Button asChild className="rounded-xl bg-[#d9f36b] text-[#12243a] hover:bg-[#e4f99a]"><Link to="/features">Explore the tools<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link></Button>
        </section>
      </main>
    </PageTransition>
    <Footer />
  </div>
);

export default About;
