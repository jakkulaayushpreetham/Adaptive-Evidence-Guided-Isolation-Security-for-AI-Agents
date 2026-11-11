import React from 'react';
import {
  Shield,
  Sun,
  Moon,
  Search,
  Compass,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import './TopBar.css';

export default function TopBar({ currentNav, onNavChange, onToggleSidebar }) {
  const {
    theme,
    toggleTheme,
    securityState,
    setCommandPaletteOpen,
    activeAgentId,
    setActiveAgentId,
    wsConnected,
    secondsSinceLastUpdate,
  } = useStore();

  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'scenario', label: 'Agents' },
    { id: 'incidents', label: 'Incidents' },
    { id: 'github-studio', label: 'GitHub Studio' },
    { id: 'api-security', label: 'API Security' },
    { id: 'drive-studio', label: 'Google Drive' },
    { id: 'nexus', label: 'NEXUS', title: 'NEXUS — Threat Intelligence Graph' },
  ];

  const isNexusNav = currentNav === 'nexus';
  const stateClass = `state-border-${securityState ? securityState.toLowerCase() : 'normal'} ${isNexusNav ? 'topbar-nexus-theme' : ''}`;

  return (
    <header className={`topbar ${stateClass}`}>
      <div className="topbar-left">
        {/* Brand: Shield Mark + Wordmark (Click to toggle navigation) */}
        <div
          className="brand-group"
          onClick={onToggleSidebar}
          role="button"
          tabIndex={0}
          title="Toggle Module Navigation Menu"
        >
          <div className="brand-shield-wrapper">
            <Shield size={18} className="brand-shield-icon" />
          </div>
          <div className="brand-wordmark">
            <span className="brand-title">AEGIS-AI</span>
            <span className="brand-badge mono">COMMAND CENTER</span>
          </div>
        </div>

        {/* Floating Sidebar Trigger Button in TopBar */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="topbar-modules-trigger"
          title="Open Module Navigation (Overview, Tasks, Agents, Incidents, GitHub, API, Drive, NEXUS)"
          aria-label="Open Module Navigation"
        >
          <Compass size={15} className="modules-trigger-icon" />
          <span>Modules</span>
          <span className="modules-trigger-badge mono">{currentNav.replace('-studio', '').toUpperCase()}</span>
        </button>
      </div>

      <div className="topbar-right">
        {/* Command Palette Launcher Search Bar */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="cmdk-hint-btn mono"
          title="Open universal command palette (Ctrl+K / Cmd+K)"
          aria-label="Search telemetry and commands"
        >
          <Search size={14} className="cmdk-search-icon" />
          <span className="cmdk-search-placeholder">Search telemetry, syscalls...</span>
          <kbd className="cmdk-kbd">⌘K</kbd>
        </button>

        {/* Agent Selector */}
        <div className="agent-select-wrapper" title="Active agent principal">
          <label htmlFor="agent-selector" className="sr-only">
            Select Agent
          </label>
          <select
            id="agent-selector"
            value={activeAgentId}
            onChange={(e) => setActiveAgentId(e.target.value)}
            className="agent-select mono"
          >
            <option value="AGT-1E8668B8">AGT-1E8668B8</option>
            <option value="AGT-AUDIT902">AGT-AUDIT902</option>
          </select>
        </div>

        {/* Connection Status */}
        <div
          className={`connection-status ${wsConnected ? 'is-live' : 'is-reconnecting'}`}
          title={
            wsConnected
              ? 'WebSocket Telemetry Live'
              : `Telemetry connection interrupted. Last received ${secondsSinceLastUpdate}s ago`
          }
        >
          <span className="status-dot" aria-hidden="true" />
          <span className="status-text mono">
            {wsConnected ? 'LIVE' : `RECONNECTING (${secondsSinceLastUpdate}s)`}
          </span>
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="theme-toggle-btn"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  );
}
