import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import {
  Shield,
  Activity,
  Play,
  RotateCcw,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Gauge,
  Lock,
  Search,
  BookOpen,
  Terminal,
  GitBranch,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import './CommandPalette.css';

export default function CommandPalette({ onNavigate }) {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    theme,
    toggleTheme,
    soundEnabled,
    toggleSound,
    performanceMode,
    togglePerformanceMode,
    explainMode,
    setExplainMode,
    runDemoTour,
    runPresentationMode,
    setSecurityState,
    setStateReason,
    addToast,
  } = useStore();

  if (!commandPaletteOpen) return null;

  const handleAction = (callback) => {
    callback();
    setCommandPaletteOpen(false);
  };

  return (
    <div className="command-palette-backdrop" onClick={() => setCommandPaletteOpen(false)}>
      <div
        className="command-palette-modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setCommandPaletteOpen(false);
        }}
      >
        <Command label="AEGIS Command Palette">
          <div className="command-search-row">
            <Search size={16} className="command-search-icon" />
            <Command.Input
              placeholder="Type an action, command, or search security telemetry..."
              className="command-input mono"
              autoFocus
            />
            <kbd className="command-kbd mono">ESC</kbd>
          </div>

          <Command.List className="command-list">
            <Command.Empty className="command-empty mono">No commands or objects matched.</Command.Empty>

            <Command.Group heading="Navigation">
              <Command.Item
                onSelect={() => handleAction(() => onNavigate('overview'))}
                className="command-item"
              >
                <Gauge size={15} />
                <span>Command Center Overview</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => onNavigate('tasks'))}
                className="command-item"
              >
                <Terminal size={15} />
                <span>Task Composer & Execution DAG</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => onNavigate('scenario'))}
                className="command-item"
              >
                <Activity size={15} />
                <span>Scenario Attack Lab</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => onNavigate('incidents'))}
                className="command-item"
              >
                <Shield size={15} />
                <span>Forensic Incidents & Quarantine</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => onNavigate('github-studio'))}
                className="command-item"
              >
                <GitBranch size={15} />
                <span>GitHub Security Execution Studio</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => onNavigate('nexus'))}
                className="command-item"
              >
                <Shield size={15} color="#06b6d4" />
                <span>NEXUS — Threat Intelligence Graph & Causal Forensics</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Actions & Walkthroughs">
              <Command.Item
                onSelect={() => handleAction(() => runDemoTour())}
                className="command-item"
              >
                <Play size={15} className="text-accent" />
                <span>Run 60-Second Demo Tour</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => runPresentationMode())}
                className="command-item"
              >
                <BookOpen size={15} className="text-accent" />
                <span>Launch 90-Second Presentation Mode</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => setExplainMode(!explainMode))}
                className="command-item"
              >
                <BookOpen size={15} />
                <span>Toggle Explain Mode Callouts ({explainMode ? 'ON' : 'OFF'})</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Kernel State Overrides">
              <Command.Item
                onSelect={() =>
                  handleAction(() => {
                    setSecurityState('NORMAL');
                    setStateReason('Manual operator override: restored to NORMAL.');
                    addToast('Security state set to NORMAL', 'trust');
                  })
                }
                className="command-item"
              >
                <Shield size={15} className="text-trust" />
                <span>Force Security State: NORMAL</span>
              </Command.Item>
              <Command.Item
                onSelect={() =>
                  handleAction(() => {
                    setSecurityState('RESTRICTED');
                    setStateReason('Manual operator override: simulated RESTRICTED.');
                    addToast('Security state set to RESTRICTED', 'caution');
                  })
                }
                className="command-item"
              >
                <Lock size={15} className="text-caution" />
                <span>Force Security State: RESTRICTED</span>
              </Command.Item>
              <Command.Item
                onSelect={() =>
                  handleAction(() => {
                    setSecurityState('CRITICAL');
                    setStateReason('Manual operator override: simulated CRITICAL SIGSTOP freeze.');
                    addToast('Security state set to CRITICAL (Frozen)', 'danger');
                  })
                }
                className="command-item"
              >
                <Lock size={15} className="text-danger" />
                <span>Force Security State: CRITICAL (Freeze)</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Preferences & Display">
              <Command.Item
                onSelect={() => handleAction(() => toggleTheme())}
                className="command-item"
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span>Toggle Theme ({theme === 'dark' ? 'Light' : 'Dark'})</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => toggleSound())}
                className="command-item"
              >
                {soundEnabled ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>Synthetic UI Sounds ({soundEnabled ? 'Disable' : 'Enable'})</span>
              </Command.Item>
              <Command.Item
                onSelect={() => handleAction(() => togglePerformanceMode())}
                className="command-item"
              >
                <Activity size={15} />
                <span>Performance Mode 2D Fallback ({performanceMode ? 'Disable' : 'Enable'})</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
