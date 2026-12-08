import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Calculator, CircleDollarSign, Compass, Newspaper, Target } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';

const features = [
  { icon: BarChart3, title: 'Track investments', description: 'Record holdings and review their value in one place.', href: '/investments' },
  { icon: Target, title: 'Plan goals', description: 'Set a target, add contributions, and follow your progress.', href: '/goals' },
  { icon: CircleDollarSign, title: 'Plan debt repayment', description: 'Compare snowball and avalanche payoff approaches.', href: '/debt' },
  { icon: Calculator, title: 'Run the numbers', description: 'Explore savings, investment, and repayment scenarios with calculators.', href: '/calculators' },
  { icon: Compass, title: 'Explore your risk profile', description: 'Use a short questionnaire to reflect on how you view investment risk.', href: '/quiz' },
  { icon: Newspaper, title: 'Read market briefings', description: 'Review India and US market headlines from Google News and Yahoo Finance, refreshed every 30 minutes.', href: '/dashboard' },
];

const Features = () => (
  <div className="min-h-dvh bg-background">
    <Header />
    <PageTransition>
      <main id="main-content" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <header className="mb-12 max-w-3xl">
          <p className="mb-3 text-sm font-semibold text-primary">The FinSage workspace</p>
          <h1 className="font-display text-4xl font-semibold tracking-[-.05em] text-foreground sm:text-5xl">The tools for your next money decision.</h1>
          <p className="mt-5 max-w-2xl text-lg leading-7 text-muted-foreground">Keep track of what you own, what you owe, and what you’re saving for. Use each tool when it helps you make the next decision.</p>
        </header>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description, href }) => (
            <Card key={title} className="rounded-2xl border-border shadow-none">
              <CardHeader>
                <span className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                <CardTitle className="font-display text-xl">{title}</CardTitle>
                <CardDescription className="leading-6">{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link to={href} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Explore {title.toLowerCase()} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <aside className="mt-10 rounded-2xl border border-border bg-muted/50 p-5 sm:p-6">
          <p className="text-sm leading-6 text-muted-foreground">FinSage helps organize information and explore scenarios. Market data can be delayed or incomplete, and generated insights are educational—they are not personalized financial, investment, or tax advice.</p>
          <Button asChild className="mt-4 rounded-xl"><Link to="/auth/register">Create your account</Link></Button>
        </aside>
      </main>
    </PageTransition>
    <Footer />
  </div>
);

export default Features;
