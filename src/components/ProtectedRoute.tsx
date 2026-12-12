
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import '@/styles/pages.css';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// A still skeleton of the shell (no pulse), shown only if the session check runs past 200ms.
const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-dvh bg-background" role="status" aria-live="polite">
        <span className="sr-only">Loading your workspace…</span>
        <div className="pg-wait" aria-hidden="true">
          <div className="h-16 border-b border-border" />
          <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-16">
            <div className="h-8 w-56 rounded-lg bg-muted" />
            <div className="mt-3 h-4 w-80 max-w-full rounded bg-muted" />
            <div className="mt-10 border-t border-border">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="flex items-center justify-between gap-6 border-b border-border py-5">
                  <div className="h-4 w-40 rounded bg-muted" />
                  <div className="h-4 w-24 rounded bg-muted" />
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
