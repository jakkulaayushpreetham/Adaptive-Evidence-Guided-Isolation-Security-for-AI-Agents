import React, { useState, useEffect } from 'react';
import StateHeroGauge from '../components/overview/StateHeroGauge';
import ProtectionRings from '../components/overview/ProtectionRings';
import TrustTrajectoryChart from '../components/overview/TrustTrajectoryChart';
import BeliefMap from '../components/belief-map/BeliefMap';
import { useTrustStore, useStore } from '../context/StoreContext';
import CapabilityLeaseBoard from '../components/overview/CapabilityLeaseBoard';
import ActivityTable from '../components/overview/ActivityTable';
import {
  Shield,
  Download,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import './Dashboard.css';

// Flagship Operating System Reference Monitor Dashboard
export default function Dashboard({ onNavigate }) {
  const { masses, history, posture } = useTrustStore();
  const [showKernelModal, setShowKernelModal] = useState(false);
  const [reportSummary, setReportSummary] = useState(null);

  // Fetch latest post-execution forensic report summary
  useEffect(() => {
    let isMounted = true;
    const fetchLatestReport = async () => {
      try {
        const res = await fetch('/api/reports/latest');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setReportSummary(data);
        }
      } catch (err) {
        // Fallback default if backend is unavailable
      }
    };

    fetchLatestReport();
    const interval = setInterval(fetchLatestReport, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleDownloadReport = () => {
    window.open('/api/reports/download', '_blank');
  };

  return (
    <div className="command-center-overview">
      {/* Top Controls Bar with Clean Post-Execution Forensic Summary & Download Button */}
      <div className="overview-top-bar">
        {reportSummary && (
          <div className="report-summary-pill-strip mono" title="Live Capability Ledger Status">
            <span className="summary-pill-label">
              <FileText size={12} className="text-cyan" />
              <span>FORENSIC LEDGER:</span>
            </span>
            <span className="summary-pill-item">
              Total: <strong>{reportSummary.total_capabilities}</strong>
            </span>
            <span className="summary-pill-item text-deny">
              Revoked: <strong>{reportSummary.revoked_count}</strong>
            </span>
            <span className="summary-pill-item text-allow">
              Retained: <strong>{reportSummary.retained_count}</strong>
            </span>
            {reportSummary.denied_count > 0 && (
              <span className="summary-pill-item text-caution">
                Denied: <strong>{reportSummary.denied_count}</strong>
              </span>
            )}
            <span className={`summary-pill-verdict ${reportSummary.verdict === 'SECURE' ? 'is-secure' : 'is-contained'}`}>
              {reportSummary.verdict}
            </span>
          </div>
        )}

        <div className="top-bar-buttons-group">
          <button
            type="button"
            onClick={handleDownloadReport}
            className="download-report-btn mono"
            title="Download Post-Execution Forensic HTML Report"
          >
            <Download size={13} className="btn-icon" />
            <span>Download Report</span>
          </button>

          <button
            type="button"
            onClick={() => setShowKernelModal(true)}
            className="kernel-arch-screen-btn mono"
            title="Open Concentric Protection Rings & Syscall Mediation Architecture"
          >
            <Shield size={14} className="kernel-btn-icon" />
            <span>Kernel Architecture</span>
          </button>
        </div>
      </div>

      {/* Row 1: Security Posture Hero (380px) | Trust Trajectory Chart (1fr) */}
      <section className="overview-row overview-row-1" aria-label="Security Posture and Trust Trajectory">
        <div className="col-hero min-h-0 min-w-0">
          <StateHeroGauge />
        </div>
        <div className="col-trajectory min-h-0 min-w-0">
          <TrustTrajectoryChart />
        </div>
      </section>

      {/* Row 2: Belief Simplex (440px) | Capability Vault (1fr) */}
      <section className="overview-row overview-row-2" aria-label="Belief Space and Capability Leases">
        <div className="col-simplex min-h-0 min-w-0">
          <BeliefMap
            masses={{ T: masses.T, U: masses.U, Theta: masses.Theta }}
            history={history}
            posture={posture}
            restrict={0.60}
            critical={0.85}
          />
        </div>
        <div className="col-leases min-h-0 min-w-0">
          <CapabilityLeaseBoard />
        </div>
      </section>

      {/* Row 3: Linked Audit Chain */}
      <section className="overview-row overview-row-3" aria-label="Active Capability Leases and Audit Stream">
        <div className="col-activity min-h-0 min-w-0" style={{ gridColumn: '1 / -1' }}>
          <ActivityTable />
        </div>
      </section>

      {/* Kernel Architecture Concentric Protection Rings Modal Popup */}
      {showKernelModal && (
        <div className="kernel-arch-modal-backdrop" onClick={() => setShowKernelModal(false)}>
          <div className="kernel-arch-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <ProtectionRings onClose={() => setShowKernelModal(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
