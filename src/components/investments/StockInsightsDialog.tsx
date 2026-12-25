import type { ReactNode } from 'react';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DeltaPill } from '@/components/ui/delta-pill';
import { inr } from '@/components/investments/figures';
import { dayLabel, type StockInsights, type StockSnapshot } from '@/hooks/useNseSnapshots';

interface StockInsightsDialogProps {
  name: string;
  snapshot?: StockSnapshot;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const Figure = ({ children }: { children: ReactNode }) => <span className="font-figure text-foreground">{children}</span>;

const Row = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="border-t border-border py-4">
    <dt className="text-foreground">{title}</dt>
    <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">{children}</dd>
  </div>
);

const averageLine = (close: number, average: number, days: number) => (
  <li key={days}>{close >= average ? 'Above' : 'Below'} its {days}-day average of <Figure>{inr(average)}</Figure></li>
);

const Figures = ({ data }: { data: StockInsights }) => {
  const { close, changePercent, range, year, average50, average200, volume, events } = data;
  const position = range && range.high > range.low ? Math.min(100, Math.max(0, ((close - range.low) / (range.high - range.low)) * 100)) : 0;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-4">
        <span className="font-figure text-2xl text-foreground">{inr(close)}</span>
        {changePercent !== undefined && <DeltaPill value={changePercent} format="percent" />}
      </div>
      <dl>
        {range && (
          <Row title="Past year’s range">
            <span className="relative my-2 block h-2 rounded-pill bg-muted" aria-hidden="true">
              <span className="absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-foreground" style={{ left: `${position}%` }} />
            </span>
            <span className="flex justify-between gap-4">
              <span>Low <Figure>{inr(range.low)}</Figure><span className="block">{dayLabel(range.lowDate)}</span></span>
              <span className="text-right">High <Figure>{inr(range.high)}</Figure><span className="block">{dayLabel(range.highDate)}</span></span>
            </span>
          </Row>
        )}
        {year && (
          <Row title="Compared with the Nifty 50">
            <span className="flex flex-wrap gap-x-5 gap-y-1.5">
              <span className="inline-flex items-center gap-2 whitespace-nowrap">This stock <DeltaPill value={year.stock} format="percent" fractionDigits={1} /></span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">Nifty 50 <DeltaPill value={year.nifty} format="percent" fractionDigits={1} /></span>
            </span>
            <span className="mt-1 block">From {dayLabel(year.from)} to {dayLabel(year.to)}, without dividends.</span>
          </Row>
        )}
        {average50 !== undefined && (
          <Row title="Against its average price">
            <ul>{averageLine(close, average50, 50)}{average200 !== undefined && averageLine(close, average200, 200)}</ul>
          </Row>
        )}
        {volume && (
          <Row title="Shares traded">
            <Figure>{volume.latest.toLocaleString('en-IN')}</Figure>, which is <Figure>{(volume.latest / volume.usual).toFixed(1)}</Figure> times its usual day.
          </Row>
        )}
        <Row title="Dividends, splits and bonuses">
          {events.length ? (
            <ul className="space-y-1">
              {events.map((event) => (
                <li key={event.date + event.text} className="flex flex-wrap justify-between gap-x-4">
                  <span className="text-foreground">{event.text}</span>
                  <span>{event.date > today ? 'Coming up, ' : ''}{dayLabel(event.date)}</span>
                </li>
              ))}
            </ul>
          ) : 'None in the past year.'}
        </Row>
      </dl>
      {data.reshaped && <p className="mb-4 rounded-control bg-secondary p-3 text-sm text-foreground">This company had a rights issue, demerger or similar change in the past year. The figures above are not adjusted for it, so older prices may not compare fairly.</p>}
    </>
  );
};

const StockInsightsDialog = ({ name, snapshot, open, onOpenChange }: StockInsightsDialogProps) => {
  const data = snapshot?.data;
  const message = !data
    ? 'NSE figures for this stock are not here yet. They are collected on weekday evenings, so check again tomorrow.'
    : data.unavailable === 'price-jump'
      ? 'NSE’s prices for this stock jump in a way we cannot explain, so the figures are left out instead of showing something wrong.'
      : data.unavailable ? 'NSE has no end-of-day figures for this stock.' : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sections>
        <DialogHeader>
          <DialogTitle className="leading-snug">{name}</DialogTitle>
          <DialogDescription>{snapshot?.asOf && !message ? `At the close on ${dayLabel(snapshot.asOf)}. Source: NSE India.` : 'Stock insights from NSE India'}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {message || !data ? <p className="text-sm leading-6 text-foreground">{message}</p> : <Figures data={data} />}
          <p className="mt-2 text-sm text-muted-foreground">For learning only, not financial advice. The price in your holdings comes from Yahoo Finance and can differ.</p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};

export default StockInsightsDialog;
