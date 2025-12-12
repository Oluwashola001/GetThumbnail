import React, { useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { Studio } from './components/Studio';
import { AppState } from './types';
import { AnimatePresence } from 'framer-motion';

const App: React.FC = () => {
  const [view, setView] = useState<AppState>(AppState.LANDING);

  return (
    <div className="w-full min-h-screen bg-black text-white">
      <AnimatePresence mode="wait">
        {view === AppState.LANDING ? (
          <LandingPage key="landing" onEnter={() => setView(AppState.STUDIO)} />
        ) : (
          <Studio key="studio" onBack={() => setView(AppState.LANDING)} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;