import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Cpu,
  ShieldAlert,
  GitBranch,
  Key,
  HardDrive,
  Compass,
  X,
  Shield,
  Menu,
  Sparkles,
} from 'lucide-react';
import './SidebarNav.css';

export default function SidebarNav({ isOpen, onToggle, onClose, currentNav, onNavChange }) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const navItems = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      badge: null,
      desc: 'System health & telemetry metrics',
    },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: CheckSquare,
      badge: null,
      desc: 'Agent work items & execution traces',
    },
    {
      id: 'scenario',
      label: 'Agents',
      icon: Cpu,
      badge: null,
      desc: 'Autonomous agent instances & envelopes',
    },
    {
      id: 'incidents',
      label: 'Incidents',
      icon: ShieldAlert,
      badge: null,
      desc: 'Security invariant violation triage',
    },
    {
      id: 'github-studio',
      label: 'GitHub Studio',
      icon: GitBranch,
      badge: null,
      desc: 'Repository access & PR security',
    },
    {
      id: 'api-security',
      label: 'API Security',
      icon: Key,
      badge: null,
      desc: 'Scoped capability leases & vault',
    },
    {
      id: 'drive-studio',
      label: 'Google Drive',
      icon: HardDrive,
      badge: null,
      desc: 'Cloud document mediation sandbox',
    },
    {
      id: 'nexus',
      label: 'NEXUS Studio',
      icon: Compass,
      badge: 'PRO',
      desc: 'Autonomous threat graph & security time machine',
      isNexus: true,
    },
  ];

  const handleItemClick = (id) => {
    onNavChange(id);
    onClose();
  };

  const isNexusMode = currentNav === 'nexus';

  return (
    <>
      {/* 1. Sleek Floating Trigger Icon (Visible on Screen Edge) */}
      <button
        type="button"
        onClick={onToggle}
        className={`floating-sidebar-icon ${isOpen ? 'is-active' : ''} ${
          isNexusMode ? 'theme-nexus' : ''
        }`}
        title={isOpen ? 'Close Navigation Menu' : 'Open Navigation Menu (Access All Modules)'}
        aria-label="Toggle Navigation Sidebar"
      >
        <div className="floating-icon-inner">
          {isOpen ? <X size={20} /> : <Compass size={20} className="floating-compass" />}
        </div>
        <span className="floating-icon-label">MODULES</span>
      </button>

      {/* 2. Dimmed Backdrop Overlay (Closes drawer on outside click) */}
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* 3. Slideout Floating Sidebar Drawer */}
      <aside
        className={`sidebar-floating-drawer ${isOpen ? 'is-open' : 'is-closed'} ${
          isNexusMode ? 'drawer-nexus-theme' : ''
        }`}
        aria-label="Main Module Navigation"
      >
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-brand">
            <div className="drawer-brand-icon">
              <Shield size={18} />
            </div>
            <div>
              <div className="drawer-brand-title">AEGIS-AI</div>
              <div className="drawer-brand-subtitle">SECURITY OS MODULES</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="drawer-close-btn"
            title="Close Sidebar (Esc)"
            aria-label="Close Sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Current Active Location Pill */}
        <div className="drawer-current-bar">
          <span className="drawer-current-label">CURRENT VIEW:</span>
          <span className="drawer-current-value">
            {navItems.find((i) => i.id === currentNav)?.label || currentNav}
          </span>
        </div>

        {/* Navigation Items List */}
        <nav className="drawer-menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentNav === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItemClick(item.id)}
                className={`drawer-item ${isActive ? 'is-active' : ''} ${
                  item.isNexus ? 'item-nexus' : ''
                }`}
              >
                {isActive && <div className="drawer-active-bar" />}

                <div className="drawer-item-icon-box">
                  <Icon size={19} className="drawer-item-icon" />
                </div>

                <div className="drawer-item-info">
                  <div className="drawer-item-top">
                    <span className="drawer-item-name">{item.label}</span>
                    {item.badge && (
                      <span className="drawer-item-badge">
                        <Sparkles size={10} style={{ marginRight: '2px' }} />
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="drawer-item-desc">{item.desc}</span>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Drawer Footer */}
        <div className="drawer-footer">
          <div className="drawer-footer-text">
            <span>Press <kbd className="drawer-kbd">Esc</kbd> to close</span>
            <span className="drawer-footer-version">v2.4.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
