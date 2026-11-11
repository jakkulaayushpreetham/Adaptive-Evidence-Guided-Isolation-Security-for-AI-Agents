import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Sparkles, X, ChevronRight, Play } from 'lucide-react';
import './GuidedTourOverlay.css';

const TOUR_STEPS = [
  {
    step: 1,
    title: 'Security Posture & Trust Gauge',
    desc: 'The central hero gauge tracks verified trust m(T), suspicion m(U), and epistemic uncertainty m(Θ) with a 4-strike compliance streak bar.',
    targetClass: 'col-hero',
  },
  {
    step: 2,
    title: 'Concentric Protection Rings',
    desc: 'Visualizes x86/ARM OS rings. The untrusted AI agent runs in Ring 3 (User Space); the Ring 2 Reference Monitor intercepts every syscall before hardware execution.',
    targetClass: 'col-pipeline',
  },
  {
    step: 3,
    title: 'Trust Trajectory & Threshold Bands',
    desc: 'Time-series telemetry graph showing evidence evolution. Explicit suspicion bands mark RESTRICT (0.60) probation and CRITICAL (0.85) quarantine.',
    targetClass: 'col-trajectory',
  },
  {
    step: 4,
    title: 'Dempster-Shafer Belief Map',
    desc: '2D barycentric simplex triangle. Agents enter at UNKNOWN and migrate toward TRUSTED with approved work or SUSPICIOUS upon violations.',
    targetClass: 'col-simplex',
  },
  {
    step: 5,
    title: 'Tamper-Evident SHA-256 Audit Chain',
    desc: 'Cryptographically linked hash chain securing every mediation verdict. Anyone can click "Verify Chain" to confirm mathematical integrity.',
    targetClass: 'col-activity',
  },
];

export default function GuidedTourOverlay() {
  const { demoTourActive, demoTourStep, setDemoTourActive, setDemoTourStep } = useStore();

  if (!demoTourActive) return null;

  const currentStep = TOUR_STEPS.find((s) => s.step === demoTourStep) || TOUR_STEPS[0];

  const handleSkip = () => {
    setDemoTourActive(false);
    setDemoTourStep(0);
  };

  return (
    <div className="guided-tour-dock">
      <div className="tour-card panel">
        <div className="tour-card-header">
          <div className="tour-badge mono">
            <Sparkles size={13} className="text-cyan" />
            <span>EXHIBITION TOUR · STEP {currentStep.step} OF 5</span>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="tour-close-btn"
            title="Exit Guided Tour"
            aria-label="Exit Guided Tour"
          >
            <X size={14} />
          </button>
        </div>

        <div className="tour-card-content">
          <h4 className="tour-step-title">{currentStep.title}</h4>
          <p className="tour-step-desc">{currentStep.desc}</p>
        </div>

        <div className="tour-card-footer">
          <div className="tour-step-dots">
            {TOUR_STEPS.map((s) => (
              <span
                key={s.step}
                className={`tour-dot ${s.step === currentStep.step ? 'is-active' : ''} ${
                  s.step < currentStep.step ? 'is-passed' : ''
                }`}
              />
            ))}
          </div>
          <button type="button" onClick={handleSkip} className="tour-skip-text-btn">
            Close Tour
          </button>
        </div>
      </div>
    </div>
  );
}
