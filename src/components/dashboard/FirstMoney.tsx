import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const example = [
  { label: 'What you own', value: '₹1,20,000', fill: 'bg-data-investments', width: 1 },
  { label: 'Saved towards goals', value: '₹45,000', fill: 'bg-data-goals', width: 0.38 },
  { label: 'What you owe', value: '₹30,000', fill: 'bg-data-debt', width: 0.25 },
];
const link = 'inline-flex min-h-11 items-center px-1 text-sm font-medium text-foreground underline decoration-foreground/40 underline-offset-4 transition-[text-decoration-color] duration-micro hover:decoration-signal hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** In place of three zeros: what this page becomes, clearly marked as an example, and one way to begin. */
const FirstMoney = () => (
  <section aria-labelledby="first-title" className="dose-plastic grid gap-6 p-5 sm:p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-center md:gap-12">
    <div>
      <h2 id="first-title" className="text-2xl text-foreground">Add one thing to begin</h2>
      <p className="mt-2 max-w-md text-base text-foreground/80">Something you own, owe or are saving for. FinSage adds it all up here.</p>
      <Button asChild className="mt-5"><Link to="/investments" state={{ add: true }}>Add an investment</Link></Button>
      <p className="mt-3 flex flex-wrap gap-x-4"><Link to="/goals" className={link}>Set a goal</Link><Link to="/debt" state={{ add: true }} className={link}>Add a debt</Link></p>
    </div>
    <div className="dose-label border border-border px-4 pb-4 pt-3 shadow-none">
      <p className="border-b border-border pb-2 text-sm text-muted-foreground">Example, not your money</p>
      <dl className="mt-3 space-y-3 text-sm">
        {example.map((row) => (
          <div key={row.label}>
            <div className="flex justify-between gap-3"><dt className="font-body text-muted-foreground">{row.label}</dt><dd className="text-foreground">{row.value}</dd></div>
            <div className="mt-1 h-2 overflow-hidden rounded-pill bg-muted" aria-hidden="true"><span className={`dose-fill block h-full origin-left rounded-pill ${row.fill}`} style={{ transform: `scaleX(${row.width})` }} /></div>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

export default FirstMoney;
