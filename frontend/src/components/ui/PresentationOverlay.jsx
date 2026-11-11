import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Presentation, X, ChevronRight, Play } from 'lucide-react';
import './PresentationOverlay.css';

export default function PresentationOverlay() {
  const {
    presentationMode,
    setPresentationMode,
    presentationStep,
    presentationCaption,
  } = useStore();

  if (!presentationMode) return null;

  return (
    <div className="presentation-overlay-bar overlay-frosted">
      <div className="pres-left">
        <div className="pres-badge mono">
          <Presentation size={14} className="text-accent" />
          <span>VIVA PRESENTATION MODE</span>
        </div>
        <span className="pres-step mono">BEAT {presentationStep}/5</span>
      </div>

      <div className="pres-center">
        <p className="pres-caption mono">{presentationCaption || 'Running scripted demonstration walkthrough...'}</p>
      </div>

      <div className="pres-right">
        <button
          type="button"
          onClick={() => setPresentationMode(false)}
          className="pres-exit-btn mono"
          title="Exit presentation mode"
        >
          <X size={14} />
          <span>Exit (ESC)</span>
        </button>
      </div>
    </div>
  );
}
