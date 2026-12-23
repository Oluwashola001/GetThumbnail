import React, { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';

const Studio = lazy(() => import('./components/Studio').then((m) => ({ default: m.Studio })));

const isStudio = () => window.location.hash === '#studio';

/** The studio lives at #studio, so the browser's back button and shared links work. */
const App: React.FC = () => {
  const [studio, setStudio] = useState(isStudio);

  useEffect(() => {
    const onHashChange = () => setStudio(isStudio());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useLayoutEffect(() => {
    if (studio) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [studio]);

  if (!studio) return <LandingPage />;
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Studio />
    </Suspense>
  );
};

export default App;
