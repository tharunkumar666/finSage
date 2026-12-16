import { useLocation, Link } from 'react-router-dom';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import '@/styles/landing.css';
import '@/styles/pages.css';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <div className="pg">
      <main id="main-content" className="lp-container pg-lost">
        <div className="pg-settle">
          <h1>Page not found</h1>
          <p className="pg-lost__lead">The page you’re looking for doesn’t exist or has been moved.</p>
          <div className="pg-hero__actions">
            <Button asChild size="lg">
              <Link to="/">Go home</Link>
            </Button>
            <Link to="/dashboard" className="lp-link">Dashboard</Link>
          </div>
        </div>
        <div className="pg-lost__tile dose-plastic">
          <p className="pg-lost__num"><span className="sr-only">Error </span>404</p>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
