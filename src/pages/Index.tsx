import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  CircleDollarSign,
  Compass,
  MoveUpRight,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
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
        <section className="relative isolate overflow-hidden bg-[#12243a] text-white">
          <div className="pointer-events-none absolute inset-0 opacity-[0.09] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:64px_64px]" />
          <div className="pointer-events-none absolute -right-40 -top-48 h-[34rem] w-[34rem] rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-16 -top-24 h-[26rem] w-[26rem] rounded-full border border-white/10" />

          <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:min-h-[690px] lg:grid-cols-[1.05fr_.95fr] lg:gap-8 lg:px-16 lg:pb-24 lg:pt-24">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 max-w-[690px]"
            >
              <p className="mb-7 flex items-center gap-3 text-sm font-medium text-[#d7e1ed]">
                <span className="h-px w-8 bg-[#d9f36b]" />
                A clearer way to manage your money
              </p>
              <h1 className="max-w-[11ch] font-display text-[clamp(3.4rem,7.5vw,7rem)] font-semibold leading-[.97] tracking-[-.07em] text-white">
                See the whole picture.
              </h1>
              <p className="mt-7 max-w-[35rem] text-lg leading-8 text-[#c0ccda] sm:text-xl">
                Investments, goals, and debt belong in the same conversation. FinSage brings them together, so your next move starts with context.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button asChild size="lg" className="h-12 rounded-xl bg-[#d9f36b] px-6 text-base font-semibold text-[#14243a] shadow-none hover:bg-[#e4f99a]">
                  <Link to={primaryHref}>
                    {user ? 'Go to your overview' : 'Start your money map'}
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Link to="/features" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9f36b]">
                  Explore the workspace <MoveUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <p className="mt-7 flex items-center gap-2 text-xs leading-5 text-[#a9b7c7] sm:text-sm">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#d9f36b]" aria-hidden="true" />
                Your information stays yours. Market context is educational, not advice.
              </p>
            </motion.div>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, x: 22, rotate: 1.5 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto w-full max-w-[560px] lg:ml-auto"
            >
              <div className="absolute -right-3 -top-4 z-20 flex items-center gap-2 rounded-full border border-white/10 bg-[#1b3049] px-3 py-2 text-xs font-medium text-[#d7e1ed] shadow-xl sm:-right-5 sm:top-8">
                <span className="h-2 w-2 rounded-full bg-[#d9f36b]" /> One connected view
              </div>
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#182d46]/95 p-5 shadow-[0_32px_90px_-38px_rgba(0,0,0,.75)] backdrop-blur sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">Your money map</p>
                    <p className="mt-1 text-xs text-[#a9b7c7]">Three parts of one plan</p>
                  </div>
                  <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-[#b8c5d4]">Workspace preview</span>
                </div>

                <div className="relative mt-7 grid gap-3 sm:grid-cols-[1fr_72px_1fr] sm:items-center">
                  <div className="space-y-3">
                    <PreviewNode icon={<Wallet className="h-4 w-4" />} title="Investments" detail="What you own" color="blue" />
                    <PreviewNode icon={<CircleDollarSign className="h-4 w-4" />} title="Goals" detail="Where you’re headed" color="lime" />
                    <PreviewNode icon={<ArrowDownRight className="h-4 w-4" />} title="Debt" detail="What you’re paying down" color="coral" />
                  </div>
                  <div className="hidden h-full items-center justify-center sm:flex" aria-hidden="true">
                    <svg viewBox="0 0 72 208" className="h-full w-full overflow-visible">
                      <motion.path d="M0 34 C34 34 26 104 72 104 M0 104 H72 M0 174 C34 174 26 104 72 104" fill="none" stroke="rgba(217,243,107,.62)" strokeWidth="1.5" strokeDasharray="4 5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduceMotion ? 0 : 1.2, delay: 0.45 }} />
                      <motion.circle cx="39" cy="104" r="6" fill="#d9f36b" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.1, type: 'spring', stiffness: 280, damping: 18 }} />
                    </svg>
                  </div>
                  <div className="relative overflow-hidden rounded-2xl border border-[#d9f36b]/35 bg-[#d9f36b] p-5 text-[#14243a] sm:p-6">
                    <div className="absolute -right-6 -top-7 h-24 w-24 rounded-full border border-[#14243a]/10" />
                    <div className="relative">
                      <Compass className="h-5 w-5" aria-hidden="true" />
                      <p className="mt-9 text-xs font-medium text-[#364b25]">One next step</p>
                      <p className="mt-1 text-lg font-semibold leading-6">Grounded in your bigger picture.</p>
                      <div className="mt-5 flex items-center gap-2 border-t border-[#14243a]/15 pt-3 text-xs font-semibold">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Your plan, your pace
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-[#a9b7c7]">
                  <span>Built for real-life decisions</span>
                  <span className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[#81c8e8]" /> India + US market context</span>
                </div>
              </div>
              <motion.div
                aria-hidden="true"
                className="absolute -bottom-5 -left-5 -z-10 h-24 w-24 rounded-[1.5rem] border border-[#d9f36b]/30"
                animate={reduceMotion ? undefined : { y: [0, -5, 0], rotate: [0, 3, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>
          </div>

          <div className="relative border-t border-white/10">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-4 text-xs text-[#b4c1d0] sm:px-8 lg:px-16">
              <span>Investments <span className="ml-2 text-[#d9f36b]">↗</span></span>
              <span>Goals <span className="ml-2 text-[#d9f36b]">◎</span></span>
              <span>Debt <span className="ml-2 text-[#d9f36b]">↘</span></span>
              <span>Market briefings <span className="ml-2 text-[#d9f36b]">◌</span></span>
              <span className="text-[#d9f36b]">All in one place</span>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1440px] gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[.82fr_1.18fr] lg:gap-20 lg:px-16 lg:py-32" aria-labelledby="plan-heading">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="mb-4 text-sm font-semibold text-primary">A plan that holds together</p>
            <h2 id="plan-heading" className="max-w-[12ch] font-display text-4xl font-semibold leading-[1.05] tracking-[-.055em] sm:text-5xl">
              Money decisions don’t happen in silos.
            </h2>
            <p className="mt-5 max-w-md text-base leading-7 text-muted-foreground">
              Saving for something, growing investments, and paying down debt all draw from the same life. FinSage helps you see the trade-offs before you choose a next step.
            </p>
            <Link to={user ? '/dashboard' : '/auth/register'} className="mt-7 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {user ? 'Open your overview' : 'Bring your plan together'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="divide-y divide-border border-y border-border">
            <PlanRow icon={<BarChart3 className="h-5 w-5" />} index="01" title="Know what you own" description="Keep your holdings together and understand how your portfolio is changing." href="/investments" tone="blue" />
            <PlanRow icon={<CircleDollarSign className="h-5 w-5" />} index="02" title="Give your goals a route" description="Set a target, track your progress, and adjust the path as life changes." href="/goals" tone="lime" />
            <PlanRow icon={<ArrowDownRight className="h-5 w-5" />} index="03" title="Choose how to pay down debt" description="Compare snowball and avalanche methods to see which approach fits you." href="/debt" tone="coral" />
          </div>
        </section>

        <section className="bg-[#e7edf1] dark:bg-[#101f30]" aria-labelledby="signals-heading">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:gap-20 lg:px-16 lg:py-24">
            <div>
              <p className="mb-4 text-sm font-semibold text-primary">The world moves. Stay oriented.</p>
              <h2 id="signals-heading" className="max-w-[13ch] font-display text-4xl font-semibold leading-[1.05] tracking-[-.055em] sm:text-5xl">Market context, without the noise.</h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground">
                Follow a concise briefing for India and US markets, with Google News and Yahoo Finance headlines refreshed every 30 minutes. Investment lookups show an indicative Yahoo Finance quote you can cross-check on Google Finance.
              </p>
              <p className="mt-4 flex max-w-lg items-start gap-2 text-xs leading-5 text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                Headlines help you explore what is happening. They are not recommendations to buy or sell.
              </p>
            </div>
            <div className="relative overflow-hidden rounded-[1.5rem] bg-[#12243a] p-6 text-white shadow-[0_24px_60px_-36px_rgba(18,36,58,.6)] sm:p-9">
              <div className="absolute -right-10 -top-14 h-56 w-56 rounded-full border border-white/10" />
              <div className="absolute -right-2 -top-6 h-40 w-40 rounded-full border border-white/10" />
              <div className="relative flex items-center justify-between gap-3 border-b border-white/15 pb-5">
                <div>
                  <p className="text-sm font-semibold">Your market briefing</p>
                  <p className="mt-1 text-xs text-[#a9b7c7]">A starting point for your own research</p>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-[#d9f36b]">Every 30 min</span>
              </div>
              <div className="relative grid gap-0 pt-3 sm:grid-cols-2 sm:gap-7">
                <div className="py-4 sm:pr-5">
                  <span className="inline-flex items-center gap-2 text-xs text-[#b7c8da]"><span className="h-2 w-2 rounded-full bg-[#81c8e8]" /> India</span>
                  <h3 className="mt-3 text-xl font-semibold">NSE &amp; BSE</h3>
                  <p className="mt-2 text-sm leading-6 text-[#afbdcd]">News and themes shaping the Indian market.</p>
                  <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-[#d7e1ed]">Google News <ArrowUpRight className="h-3.5 w-3.5 text-[#81c8e8]" aria-hidden="true" /></div>
                </div>
                <div className="border-t border-white/10 py-4 sm:border-l sm:border-t-0 sm:pl-7">
                  <span className="inline-flex items-center gap-2 text-xs text-[#b7c8da]"><span className="h-2 w-2 rounded-full bg-[#d9f36b]" /> United States</span>
                  <h3 className="mt-3 text-xl font-semibold">NYSE &amp; Nasdaq</h3>
                  <p className="mt-2 text-sm leading-6 text-[#afbdcd]">Headlines that put US market moves in context.</p>
                  <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-[#d7e1ed]">Yahoo Finance <ArrowUpRight className="h-3.5 w-3.5 text-[#d9f36b]" aria-hidden="true" /></div>
                </div>
              </div>
              <div className="relative mt-2 flex flex-col gap-3 border-t border-white/10 pt-4 text-xs leading-5 text-[#b7c8da] sm:flex-row sm:items-center sm:justify-between">
                <span>Quote lookups use Yahoo Finance. Confirm prices before acting.</span>
                <a href="https://www.google.com/finance/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 self-start rounded-sm font-medium text-[#d9f36b] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9f36b] sm:self-auto">
                  Check Google Finance <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 sm:py-24 lg:px-16 lg:py-28">
          <div className="grid items-end gap-6 border-b border-border pb-8 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="mb-3 text-sm font-semibold text-primary">A simple rhythm</p>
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
          <div className="relative mx-auto flex max-w-[1312px] flex-col gap-7 overflow-hidden rounded-[1.75rem] bg-[#d9f36b] p-7 text-[#14243a] sm:p-10 lg:flex-row lg:items-end lg:justify-between lg:p-14">
            <div className="pointer-events-none absolute -right-12 -top-36 h-80 w-80 rounded-full border border-[#14243a]/10" />
            <div className="relative max-w-2xl">
              <p className="mb-3 text-sm font-semibold text-[#40552b]">Your money. Your direction.</p>
              <h2 className="font-display text-4xl font-semibold leading-[1.02] tracking-[-.055em] sm:text-5xl">Start with the full picture.</h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-[#435536]">Build a practical view of what you have, what you owe, and where you want to go.</p>
            </div>
            <Button asChild size="lg" className="relative h-12 shrink-0 rounded-xl bg-[#14243a] px-6 text-base text-white hover:bg-[#223c5b]">
              <Link to={primaryHref}>{user ? 'Open FinSage' : 'Create your free account'}<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

function PreviewNode({ icon, title, detail, color }: { icon: React.ReactNode; title: string; detail: string; color: 'blue' | 'lime' | 'coral' }) {
  const tone = {
    blue: 'bg-[#81c8e8]/15 text-[#81c8e8]',
    lime: 'bg-[#d9f36b]/15 text-[#d9f36b]',
    coral: 'bg-[#f18b76]/15 text-[#f18b76]',
  }[color];

  return (
    <div className="relative flex min-h-[66px] items-center gap-3 rounded-xl border border-white/10 bg-white/[.045] px-3.5 py-3">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-white">{title}</span>
        <span className="mt-0.5 block text-xs text-[#a9b7c7]">{detail}</span>
      </span>
    </div>
  );
}

function PlanRow({ icon, index, title, description, href, tone }: { icon: React.ReactNode; index: string; title: string; description: string; href: string; tone: 'blue' | 'lime' | 'coral' }) {
  const { user } = useAuth();
  const toneClass = { blue: 'text-[#347b9a] bg-[#dff0f7] dark:text-[#81c8e8] dark:bg-[#81c8e8]/10', lime: 'text-[#607d22] bg-[#edf5d6] dark:text-[#d9f36b] dark:bg-[#d9f36b]/10', coral: 'text-[#ac5142] bg-[#fae7e2] dark:text-[#f18b76] dark:bg-[#f18b76]/10' }[tone];
  return (
    <article className="group grid gap-4 py-6 sm:grid-cols-[56px_1fr_auto] sm:items-center sm:gap-6 sm:py-8">
      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toneClass}`}>{icon}</span>
      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">{index} / Your money map</p>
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
      <span className="mb-5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#d9f36b] text-sm font-bold text-[#14243a]">{number}</span>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
    </article>
  );
}

export default Index;
