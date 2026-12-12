import { Skeleton } from '@/components/ui/skeleton';

// Shaped like the dashboard it stands in for: title row, figure strip, holdings chart and goals, briefing well.
const bone = 'motion-reduce:animate-none';

const DashboardSkeleton = () => (
  <div role="status" className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-16">
    <span className="sr-only">Loading your financial overview</span>

    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
      <Skeleton className={`h-8 w-56 max-w-full rounded-lg ${bone}`} />
      <Skeleton className={`h-4 w-40 rounded-md ${bone}`} />
    </div>

    <div className="grid grid-cols-2 border-y border-border sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="col-span-2 space-y-3 py-4 sm:col-span-1 sm:py-5 sm:pr-6">
        <Skeleton className={`h-4 w-28 rounded-md ${bone}`} />
        <Skeleton className={`h-10 w-52 max-w-full rounded-lg ${bone}`} />
        <Skeleton className={`h-4 w-44 max-w-full rounded-md ${bone}`} />
      </div>
      {[0, 1].map((index) => (
        <div
          key={index}
          className={`space-y-3 border-t border-border py-4 sm:border-t-0 sm:border-l sm:px-6 sm:py-5 ${index === 0 ? 'pr-4' : 'border-l pl-4'}`}
        >
          <Skeleton className={`h-4 w-24 rounded-md ${bone}`} />
          <Skeleton className={`h-7 w-32 max-w-full rounded-lg ${bone}`} />
          <Skeleton className={`h-4 w-36 max-w-full rounded-md ${bone}`} />
        </div>
      ))}
    </div>

    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:gap-12">
      <div className="grid content-start gap-10">
        <div className="space-y-4">
          <Skeleton className={`h-5 w-40 rounded-md ${bone}`} />
          <div className="space-y-3">
            {[92, 74, 58, 44, 30].map((width) => (
              <div key={width} className="flex items-center gap-3">
                <Skeleton className={`h-4 w-16 shrink-0 rounded-md ${bone}`} />
                <Skeleton className={`h-5 rounded-sm ${bone}`} style={{ width: `${width}%` }} />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-5 border-t border-border pt-6">
          <Skeleton className={`h-5 w-36 rounded-md ${bone}`} />
          {[0, 1, 2].map((index) => (
            <div key={index} className="space-y-2">
              <Skeleton className={`h-4 w-48 max-w-full rounded-md ${bone}`} />
              <Skeleton className={`h-1.5 w-full rounded-full ${bone}`} />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-4 rounded-xl bg-secondary p-5">
        <Skeleton className={`h-5 w-36 rounded-md ${bone}`} />
        <Skeleton className={`h-4 w-full rounded-md ${bone}`} />
        <Skeleton className={`h-4 w-11/12 rounded-md ${bone}`} />
        <Skeleton className={`h-4 w-4/5 rounded-md ${bone}`} />
        <div className="space-y-4 border-t border-border pt-4">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className={`h-4 w-full rounded-md ${bone}`} />
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default DashboardSkeleton;
