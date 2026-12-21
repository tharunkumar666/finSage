// Shaped like the dashboard it stands in for: title row, figure strip, holdings and goals cards, briefing card.
// Still bars on the track tint: no pulse, so nothing loops while the data loads.
const bar = 'rounded-md bg-muted';
const card = 'rounded-card border border-border bg-card p-4 sm:p-6';

const DashboardSkeleton = () => (
  <div role="status" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-16">
    <span className="sr-only">Loading your financial overview</span>

    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
      <div className={`h-8 w-56 max-w-full ${bar}`} />
      <div className={`h-4 w-40 ${bar}`} />
    </div>

    <div className="grid grid-cols-2 border-y border-border sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="col-span-2 space-y-3 py-5 sm:col-span-1 sm:pr-6">
        <div className={`h-4 w-28 ${bar}`} />
        <div className={`h-10 w-52 max-w-full ${bar}`} />
        <div className={`h-4 w-44 max-w-full ${bar}`} />
      </div>
      {[0, 1].map((index) => (
        <div
          key={index}
          className={`space-y-3 border-t border-border py-5 sm:border-t-0 sm:border-l sm:px-6 ${index === 0 ? 'pr-4' : 'border-l pl-4'}`}
        >
          <div className={`h-4 w-24 ${bar}`} />
          <div className={`h-7 w-32 max-w-full ${bar}`} />
          <div className={`h-5 w-36 max-w-full ${bar}`} />
        </div>
      ))}
    </div>

    <div className="mt-8 grid gap-6 lg:gap-8">
      <div className="grid gap-6 lg:grid-cols-[repeat(2,minmax(0,1fr))] lg:gap-8">
        <div className={`space-y-5 ${card}`}>
          <div className="flex justify-between gap-4">
            <div className={`h-6 w-44 ${bar}`} />
            <div className={`h-6 w-28 ${bar}`} />
          </div>
          <div className="flex h-60 items-end justify-around gap-3">
            {[92, 74, 58, 44, 30].map((height) => (
              <div key={height} className="w-14 rounded-t bg-muted" style={{ height: `${height}%` }} />
            ))}
          </div>
        </div>
        <div className={`space-y-5 ${card}`}>
          <div className={`h-6 w-40 ${bar}`} />
          {[0, 1, 2].map((index) => (
            <div key={index} className="space-y-2">
              <div className={`h-4 w-48 max-w-full ${bar}`} />
              <div className="h-2 w-full rounded-pill bg-muted" />
            </div>
          ))}
        </div>
      </div>
      <div className={`space-y-4 ${card}`}>
        <div className={`h-6 w-40 ${bar}`} />
        <div className="grid gap-5 lg:grid-cols-[repeat(2,minmax(0,1fr))] lg:gap-8">
          <div className="space-y-2.5 rounded-control bg-secondary p-4">
            <div className={`h-4 w-full ${bar}`} />
            <div className={`h-4 w-11/12 ${bar}`} />
            <div className={`h-4 w-4/5 ${bar}`} />
          </div>
          <div className="space-y-4 border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className={`h-4 w-full ${bar}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

export default DashboardSkeleton;
