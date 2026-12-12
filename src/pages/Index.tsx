import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CircleDollarSign,
  ShieldCheck,
} from 'lucide-react';
import { Hub } from '@lucasmarkes/hairline/react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const Index = () => {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const primaryHref = user ? '/dashboard' : '/auth/register';

  return (
    <div className="min-h-dvh overflow-hidden bg-background text-foreground">
      <Header />
      <main id="main-content">
        <section className="border-b border-border bg-muted/40">
          <div className="mx-auto grid max-w-7xl items-center gap-7 px-5 py-9 sm:px-8 sm:py-12 lg:min-h-[560px] lg:grid-cols-[1fr_.9fr] lg:gap-12 lg:px-12 lg:py-14">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-w-2xl"
            >
              <h1 className="max-w-[12ch] break-words font-display text-[clamp(2.75rem,5.4vw,4.75rem)] font-semibold leading-[1.02] tracking-[-.055em] text-foreground">
                One view for your next money decision.
              </h1>
              <p className="mt-5 max-w-[36rem] text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                See investments, debt, and goals together before choosing your next step.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button asChild size="lg" className="h-12 rounded-xl px-6 text-base font-semibold shadow-none">
                  <Link to={primaryHref}>
                    {user ? 'Open your overview' : 'Start your plan'}
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Link to="/features" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Explore the workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-6 flex items-center gap-2 text-sm leading-6 text-muted-foreground">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                Your information stays yours. Market context is educational, not advice.
              </p>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-full max-w-[490px] min-w-0 lg:ml-auto"
            >
              <div className="overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <p className="font-semibold text-foreground">Your financial picture</p>
                    <p className="mt-1 text-sm text-muted-foreground">Investments, goals, and debt in one place</p>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">FinSage</span>
                </div>
                <div className="py-3" aria-label="Illustration of connected financial areas">
                  <Hub className="mx-auto w-full" intensity={0.45} label="Connected map of investments, goals, and debt" />
                </div>
                <div className="grid grid-cols-3 border-t border-border pt-3 text-center text-sm font-medium text-foreground">
                  <span>Investments</span><span>Goals</span><span>Debt</span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[.82fr_1.18fr] lg:gap-16 lg:px-12 lg:py-20" aria-labelledby="plan-heading">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="plan-heading" className="max-w-[12ch] font-display text-4xl font-semibold leading-[1.05] tracking-[-.055em] sm:text-5xl">
              Money decisions happen together.
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-muted-foreground">
              Saving for something, growing investments, and paying down debt all draw from the same life. FinSage helps you see the trade-offs before you choose a next step.
            </p>
            <Link to={user ? '/dashboard' : '/auth/register'} className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {user ? 'Open your overview' : 'Bring your plan together'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="divide-y divide-border border-y border-border">
            <PlanRow icon={<BarChart3 className="h-5 w-5" />} category="Investments" title="Know what you own" description="Keep your holdings together and understand how your portfolio is changing." href="/investments" tone="blue" />
            <PlanRow icon={<CircleDollarSign className="h-5 w-5" />} category="Goals" title="Give your goals a route" description="Set a target, track your progress, and adjust the path as life changes." href="/goals" tone="lime" />
            <PlanRow icon={<ArrowDownRight className="h-5 w-5" />} category="Debt payoff" title="Choose how to pay down debt" description="Compare snowball and avalanche methods to see which approach fits you." href="/debt" tone="coral" />
          </div>
        </section>

        <section className="bg-secondary/45" aria-labelledby="signals-heading">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 sm:py-14 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-16 lg:px-12 lg:py-16">
            <div>
              <h2 id="signals-heading" className="max-w-[13ch] font-display text-4xl font-semibold leading-[1.05] tracking-[-.055em] sm:text-5xl">Market context, without the noise.</h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">
                Follow a concise briefing for India and US markets, with Google News and Yahoo Finance headlines refreshed every 30 minutes. Investment lookups show an indicative Yahoo Finance quote you can cross-check on Google Finance.
              </p>
              <p className="mt-4 flex max-w-lg items-start gap-2 text-xs leading-5 text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                Headlines help you explore what is happening. They are not recommendations to buy or sell.
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="text-base font-semibold">Your market briefing</p>
                  <p className="mt-1 text-sm text-muted-foreground">A starting point for your own research</p>
                </div>
                <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">Every 30 min</span>
              </div>
              <div className="grid gap-0 pt-2 sm:grid-cols-2 sm:gap-6">
                <div className="py-4 sm:pr-4">
                  <span className="text-sm text-muted-foreground">India</span>
                  <h3 className="mt-3 text-xl font-semibold">NSE &amp; BSE</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">News and themes shaping the Indian market.</p>
                  <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-sm font-medium">Google News <ArrowUpRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" /></div>
                </div>
                <div className="border-t border-border py-4 sm:border-l sm:border-t-0 sm:pl-6">
                  <span className="text-sm text-muted-foreground">United States</span>
                  <h3 className="mt-3 text-xl font-semibold">NYSE &amp; Nasdaq</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">Headlines that put US market moves in context.</p>
                  <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-sm font-medium">Yahoo Finance <ArrowUpRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" /></div>
                </div>
              </div>
              <div className="mt-1 flex flex-col gap-3 border-t border-border pt-4 text-sm leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span>Quote lookups use Yahoo Finance. Confirm prices before acting.</span>
                <a href="https://www.google.com/finance/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 self-start rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:self-auto">
                  Check Google Finance <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          <div className="grid items-end gap-6 border-b border-border pb-8 sm:grid-cols-[1fr_auto]">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-[-.05em] sm:text-5xl">From overview to next step.</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">A useful plan starts with where you are, not where someone else says you should be.</p>
          </div>
          <div className="grid gap-8 pt-8 sm:grid-cols-3 sm:gap-10">
            <ProcessStep number="1" title="Bring it together" description="Add your investments, goals, and debts to your private workspace." />
            <ProcessStep number="2" title="See the trade-offs" description="Review how each part fits, and use tools built for the decision in front of you." />
            <ProcessStep number="3" title="Check in as life changes" description="Return to your overview, track what moved, and adjust your plan." />
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-16">
          <div className="relative mx-auto flex max-w-7xl flex-col gap-6 overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8 lg:flex-row lg:items-end lg:justify-between lg:p-10">
            <div className="relative max-w-2xl">
              <h2 className="font-display text-3xl font-semibold leading-[1.08] tracking-[-.04em] sm:text-4xl">Start with the full picture.</h2>
              <p className="mt-3 max-w-xl text-base leading-7 text-primary-foreground/80">Build a practical view of what you have, what you owe, and where you want to go.</p>
            </div>
            <Button asChild size="lg" variant="secondary" className="relative h-12 shrink-0 rounded-xl px-6 text-base">
              <Link to={primaryHref}>{user ? 'Open FinSage' : 'Create your free account'}<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

function PlanRow({ icon, category, title, description, href, tone }: { icon: React.ReactNode; category: string; title: string; description: string; href: string; tone: 'blue' | 'lime' | 'coral' }) {
  const { user } = useAuth();
  const toneClass = { blue: 'text-info bg-info/10', lime: 'text-success bg-success/10', coral: 'text-destructive bg-destructive/10' }[tone];
  return (
    <article className="group grid gap-4 py-6 sm:grid-cols-[56px_1fr_auto] sm:items-center sm:gap-6 sm:py-8">
      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toneClass}`}>{icon}</span>
      <div>
        <p className="mb-1 text-sm text-muted-foreground">{category}</p>
        <h3 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">{title}</h3>
        <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      <Link to={user ? href : '/auth/register'} aria-label={`${user ? 'Explore' : 'Get started with'} ${title}`} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border text-foreground transition-[background-color,border-color,transform] duration-200 group-hover:translate-x-1 group-hover:border-primary/30 group-hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </article>
  );
}

function ProcessStep({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <article className="relative border-l border-border pl-5 sm:pl-6">
      <span className="mb-5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{number}</span>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
    </article>
  );
}

export default Index;
