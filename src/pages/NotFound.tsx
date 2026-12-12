import { useLocation, Link } from 'react-router-dom';
import { useEffect } from 'react';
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
        <div>
          <h1>Page not found</h1>
          <p>The page you’re looking for doesn’t exist or has been moved.</p>
          <div className="pg-hero__actions">
            <Link to="/" className="lp-btn pg-btn--seal">Go home</Link>
            <Link to="/dashboard" className="lp-link">Dashboard</Link>
          </div>
        </div>
        <p className="pg-lost__num"><span className="sr-only">Error </span>404</p>
      </main>
    </div>
  );
};

export default NotFound;
