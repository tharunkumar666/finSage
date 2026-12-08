import { Skeleton } from '@/components/ui/skeleton';

const DashboardSkeleton = () => (
  <div role="status" className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
    <span className="sr-only">Loading your financial overview</span>
    <div className="mb-7 space-y-2 sm:mb-9">
      <Skeleton className="h-4 w-40 rounded-md" />
      <Skeleton className="h-8 w-64 max-w-full rounded-lg" />
      <Skeleton className="h-4 w-80 max-w-full rounded-md" />
    </div>

    <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,.85fr)] sm:gap-5">
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
    </div>

    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {[...Array(4)].map((_, index) => <Skeleton key={index} className="h-32 rounded-xl" />)}
    </div>

    <div className="mb-6 grid gap-5 lg:grid-cols-2 sm:gap-6">
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-72 rounded-xl" />
    </div>

    <div className="mb-6 grid gap-5 lg:grid-cols-2 sm:gap-6">
      <Skeleton className="h-72 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>

    <div className="grid gap-5 lg:grid-cols-2 sm:gap-6">
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  </div>
);

export default DashboardSkeleton;
