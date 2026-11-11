import React, { useState } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import TopBar from './components/layout/TopBar';
import SidebarNav from './components/layout/SidebarNav';
import Dashboard from './pages/Dashboard';
import TasksPage from './pages/TasksPage';
import ScenarioLab from './pages/ScenarioLab';
import IncidentsPage from './pages/IncidentsPage';
import GitHubStudioPage from './pages/GitHubStudioPage';
import ApiSecurityPage from './pages/ApiSecurityPage';
import DriveStudioPage from './pages/DriveStudioPage';
import NexusPage from './pages/NexusPage';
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
    if (['overview', 'tasks', 'scenario', 'incidents', 'github-studio', 'api-security', 'drive-studio', 'nexus'].includes(hash)) {
      return hash;
    }
    if (['analytics', 'atlas-x', 'atlas'].includes(hash)) {
      return 'nexus';
    }
    return 'drive-studio';
  };

  const [currentNav, setCurrentNav] = useState(getInitialNav);

  React.useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = '#drive-studio';
    }
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (['overview', 'tasks', 'scenario', 'incidents', 'github-studio', 'api-security', 'drive-studio', 'nexus'].includes(hash)) {
        setCurrentNav(hash);
      } else if (['analytics', 'atlas-x', 'atlas'].includes(hash)) {
        setCurrentNav('nexus');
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

  const [sidebarOpen, setSidebarOpen] = useState(false);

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

      <TopBar
        currentNav={currentNav}
        onNavChange={handleNavChange}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      {/* Floating Slideout Sidebar (Invisible by default, opens on floating icon click) */}
      <SidebarNav
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((prev) => !prev)}
        onClose={() => setSidebarOpen(false)}
        currentNav={currentNav}
        onNavChange={handleNavChange}
      />

      <div className="app-body">
        <main className={`main-content ${currentNav === 'nexus' ? 'nexus-fullscreen-flush' : ''}`}>
          {currentNav === 'overview' && <Dashboard onNavigate={handleNavChange} />}
          {currentNav === 'tasks' && <TasksPage />}
          {currentNav === 'scenario' && <ScenarioLab />}
          {currentNav === 'incidents' && <IncidentsPage />}
          {currentNav === 'github-studio' && <GitHubStudioPage />}
          {currentNav === 'api-security' && <ApiSecurityPage />}
          {currentNav === 'drive-studio' && <DriveStudioPage onNavigate={handleNavChange} />}
          {currentNav === 'nexus' && <NexusPage onNavigate={handleNavChange} />}
        </main>
      </div>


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
