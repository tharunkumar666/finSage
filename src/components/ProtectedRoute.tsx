
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import '@/styles/pages.css';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// A still Dose skeleton of the shell (no pulse, no shimmer), shown only if the session check runs past 200ms.
const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-dvh bg-background" role="status" aria-live="polite">
        <span className="sr-only">Loading your workspace…</span>
        <div className="pg-wait" aria-hidden="true">
          <div className="flex h-16 items-center gap-3 border-b border-border px-4 sm:px-6 lg:px-16">
            <div className="h-10 w-10 rounded-control bg-muted" />
            <div className="h-4 w-24 rounded-control bg-muted" />
          </div>
          <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-16">
            <div className="h-9 w-56 max-w-full rounded-control bg-muted" />
            <div className="mt-4 h-4 w-80 max-w-full rounded-control bg-muted" />
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((card) => (
                <div key={card} className="rounded-card border border-border bg-card p-5">
                  <div className="h-4 w-24 rounded-control bg-muted" />
                  <div className="mt-6 h-7 w-32 rounded-control bg-muted" />
                </div>
              ))}
            </div>
            <div className="mt-8 rounded-card border border-border bg-card px-5">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="flex items-center justify-between gap-6 border-b border-border py-5 last:border-b-0">
                  <div className="h-4 w-40 rounded-control bg-muted" />
                  <div className="h-4 w-24 rounded-control bg-muted" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
