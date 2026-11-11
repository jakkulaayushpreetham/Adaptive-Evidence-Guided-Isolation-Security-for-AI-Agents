import React, { useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import TopBar from './components/layout/TopBar';
import Dashboard from './pages/Dashboard';
import TasksPage from './pages/TasksPage';
import ScenarioLab from './pages/ScenarioLab';
import IncidentsPage from './pages/IncidentsPage';
import GitHubStudioPage from './pages/GitHubStudioPage';
import ApiSecurityPage from './pages/ApiSecurityPage';
import AtlasPage from './pages/AtlasPage';
import Toast from './components/ui/Toast';
import BootSequence from './components/ui/BootSequence';
import CommandPalette from './components/ui/CommandPalette';
import ContainmentFreezeModal from './components/ui/ContainmentFreezeModal';
import PresentationOverlay from './components/ui/PresentationOverlay';
import GuidedTourOverlay from './components/ui/GuidedTourOverlay';
import TimeMachine from './components/overview/TimeMachine';

import { Trash2 } from 'lucide-react';

function AppContent() {
  const getInitialNav = () => {
    const hash = window.location.hash.replace('#', '');
    if (['overview', 'tasks', 'scenario', 'incidents', 'github-studio', 'api-security', 'analytics'].includes(hash)) {
      return hash;
    }
    return 'api-security';
  };

  const [currentNav, setCurrentNav] = useState(getInitialNav);

  React.useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = '#api-security';
    }
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (['overview', 'tasks', 'scenario', 'incidents', 'github-studio', 'api-security', 'analytics'].includes(hash)) {
        setCurrentNav(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavChange = (nav) => {
    setCurrentNav(nav);
    localStorage.setItem('aegis_last_nav', nav);
    window.location.hash = nav;
  };

  const {
    toasts,
    removeToast,
    clearAllToasts,
    bootComplete,
    presentationMode,
  } = useStore();

  return (
    <div className={`app-container ${presentationMode ? 'presentation-mode' : ''}`}>
      {/* 3.5s Skippable Cinematic Boot Sequence on initial load */}
      {!bootComplete && <BootSequence />}

      {/* Global Command Palette (Ctrl+K) */}
      <CommandPalette onNavigate={handleNavChange} />

      {/* Critical Zero-Trust Containment Freeze Modal */}
      <ContainmentFreezeModal />

      {/* 90-Second Presentation Mode Caption Overlay */}
      <PresentationOverlay />

      {/* 5-Step Exhibition Guided Tour Spotlight Overlay */}
      <GuidedTourOverlay />

      <TopBar currentNav={currentNav} onNavChange={handleNavChange} />

      <main className="main-content">
        {currentNav === 'overview' && <Dashboard onNavigate={handleNavChange} />}
        {currentNav === 'tasks' && <TasksPage />}
        {currentNav === 'scenario' && <ScenarioLab />}
        {currentNav === 'incidents' && <IncidentsPage />}
        {currentNav === 'github-studio' && <GitHubStudioPage />}
        {currentNav === 'api-security' && <ApiSecurityPage />}
        {currentNav === 'analytics' && <AtlasPage />}
      </main>


      {/* State Change Toasts with Single-Click Clear All & Slide-Right to Dismiss */}
      {toasts.length > 0 && (
        <div className="toast-viewport">
          <div className="toast-header-bar mono">
            <span className="toast-count">
              NOTIFICATIONS ({toasts.length})
            </span>
            <button
              type="button"
              className="toast-clear-all-btn mono"
              onClick={clearAllToasts}
              title="Clear all notifications with a single click"
            >
              <Trash2 size={11} />
              <span>Clear All</span>
            </button>
          </div>
          {toasts.map((t) => (
            <Toast
              key={t.id}
              message={t.message}
              type={t.type}
              onClose={() => removeToast(t.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
}
