export interface Alert {
  id: string;
  kind: string;
  item: string;
  data: unknown;
  created_at: string;
  read_at: string | null;
}

const rupees = (value: number) => `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** What an alert says and where it leads. */
export function alertText({ kind, item, data }: Pick<Alert, 'kind' | 'item' | 'data'>): { title: string; detail: string; href: string } {
  const facts = (data ?? {}) as Record<string, unknown>;
  if (kind === 'debt_due') {
    const due = new Date(`${String(facts.due)}T00:00:00`);
    const minimum = Number(facts.minimum) || 0;
    return {
      title: `${item} payment is due on ${due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
      detail: minimum > 0 ? `Minimum payment ${rupees(minimum)}` : 'No minimum payment entered',
      href: '/debt',
    };
  }
  const from = Number(facts.from);
  const to = Number(facts.to);
  const change = (to / from - 1) * 100;
  return { title: `${item} is ${change < 0 ? 'down' : 'up'} ${Math.abs(change).toFixed(1)}%`, detail: `From ${rupees(from)} to ${rupees(to)}`, href: '/investments' };
}
