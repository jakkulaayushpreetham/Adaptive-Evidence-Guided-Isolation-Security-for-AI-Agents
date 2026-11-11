import React, { useState, useEffect } from 'react';
import {
  Shield,
  Sun,
  Moon,
  HelpCircle,
  Play,
  RotateCw,
  Search,
  Volume2,
  VolumeX,
  Presentation,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import './TopBar.css';

export default function TopBar({ currentNav, onNavChange }) {
  const {
    theme,
    toggleTheme,
    securityState,
    explainMode,
    setExplainMode,
    presentationMode,
    runPresentationMode,
    demoTourActive,
    runDemoTour,
    soundEnabled,
    toggleSound,
    setCommandPaletteOpen,
    activeAgentId,
    setActiveAgentId,
    wsConnected,
    secondsSinceLastUpdate,
  } = useStore();

  const [utcTime, setUtcTime] = useState('');
  const [localTime, setLocalTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toUTCString().slice(17, 25) + ' UTC');
      setLocalTime(
        now.toTimeString().split(' ')[0] +
          ' (' +
          (Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local') +
          ')'
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'scenario', label: 'Agents' },
    { id: 'incidents', label: 'Incidents' },
    { id: 'github-studio', label: 'GitHub Studio' },
    { id: 'api-security', label: 'API Security' },
    { id: 'analytics', label: 'Analytics' },
  ];

  const stateClass = `state-border-${securityState ? securityState.toLowerCase() : 'normal'}`;

  return (
    <header className={`topbar ${stateClass}`}>
      <div className="topbar-left">
        {/* Brand: Shield Mark + Wordmark */}
        <div
          className="brand-group"
          onClick={() => onNavChange('overview')}
          role="button"
          tabIndex={0}
          title="Return to Command Center Overview"
        >
          <div className="brand-shield-wrapper">
            <Shield size={18} className="brand-shield-icon" />
          </div>
          <div className="brand-wordmark">
            <span className="brand-title">AEGIS-AI</span>
            <span className="brand-badge mono">COMMAND CENTER</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="topbar-nav" aria-label="Main Navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavChange(item.id)}
              className={`nav-item ${currentNav === item.id ? 'is-active' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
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

        {/* Dual Clock (UTC default, Local on hover) */}
        <div
          className="clock-display mono"
          title={`Local: ${localTime}\nUTC: ${utcTime}`}
          tabIndex={0}
        >
          <span>{utcTime}</span>
        </div>

        {/* Explain Mode Toggle */}
        <button
          type="button"
          onClick={() => setExplainMode(!explainMode)}
          aria-label="Toggle Explain Mode with numbered annotations"
          title="Toggle annotated explain mode for walkthrough and viva presentation"
          className={`explain-toggle-btn ${explainMode ? 'is-active' : ''}`}
        >
          <HelpCircle size={14} />
          <span>Explain</span>
        </button>

        {/* 90s Presentation Mode */}
        <button
          type="button"
          onClick={runPresentationMode}
          aria-label="Toggle 90-second Viva Presentation Mode"
          title="Launch 90-second automated demonstration story with enlarged typography"
          className={`present-btn ${presentationMode ? 'is-active' : ''}`}
        >
          <Presentation size={13} />
          <span>Present</span>
        </button>

        {/* Guided Tour */}
        <button
          type="button"
          onClick={runDemoTour}
          disabled={demoTourActive}
          aria-label="Run guided walkthrough tour"
          title="Run exhibition guided tour"
          className={`demo-tour-btn ${demoTourActive ? 'is-running' : ''}`}
        >
          {demoTourActive ? (
            <>
              <RotateCw size={14} className="spin-icon" />
              <span>Touring...</span>
            </>
          ) : (
            <>
              <Play size={14} fill="currentColor" />
              <span>Guided Tour</span>
            </>
          )}
        </button>

        {/* Sound Toggle */}
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundEnabled ? 'Disable synthetic UI sounds' : 'Enable synthetic UI sounds'}
          title={soundEnabled ? 'Disable synthetic UI sounds' : 'Enable synthetic UI sounds'}
          className={`sound-toggle-btn ${soundEnabled ? 'is-on' : ''}`}
        >
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>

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
