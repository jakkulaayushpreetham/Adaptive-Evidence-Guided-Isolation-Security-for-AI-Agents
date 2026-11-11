import React from 'react';
import { useStore } from '../../context/StoreContext';
import { formatMass } from '../../utils/math';
import './BeliefTriangle.css';

/**
 * Maps Dempster-Shafer masses (m_T, m_U, m_Theta) to 2D Cartesian SVG points.
 * Simplex triangle with:
 * Top (Theta): (width/2, 20)
 * Bottom-Left (T): (25, height - 25)
 * Bottom-Right (U): (width - 25, height - 25)
 */
function getSimplexCoords(mT, mU, mTheta, width = 280, height = 220) {
  const topX = width / 2;
  const topY = 24;
  const leftX = 30;
  const leftY = height - 30;
  const rightX = width - 30;
  const rightY = height - 30;

  const total = (mT + mU + mTheta) || 1;
  const normT = mT / total;
  const normU = mU / total;
  const normTheta = mTheta / total;

  const x = normT * leftX + normU * rightX + normTheta * topX;
  const y = normT * leftY + normU * rightY + normTheta * topY;

  return { x, y };
}

export default function BeliefTriangle() {
  const { trust, trustHistory, explainMode } = useStore();

  const width = 280;
  const height = 220;

  const currentCoords = getSimplexCoords(
    trust.m_T ?? 0.0,
    trust.m_U ?? 0.0,
    trust.m_Theta ?? 1.0,
    width,
    height
  );

  // Compute last 30 trajectory points
  const trailPoints = React.useMemo(() => {
    const points = (trustHistory || []).slice(-30);
    return points.map((pt, idx) => {
      const coords = getSimplexCoords(
        Number(pt.m_T || 0),
        Number(pt.m_U || 0),
        Number(pt.m_Theta ?? 1),
        width,
        height
      );
      const opacity = Math.max(0.15, (idx + 1) / points.length);
      return { ...coords, opacity };
    });
  }, [trustHistory]);

  return (
    <div className="belief-triangle-card panel">
      <div className="triangle-header">
        <div className="triangle-title-group">
          {explainMode && <span className="explain-callout">03</span>}
          <div>
            <h3 className="card-title">D-S belief simplex</h3>
            <p className="card-subtitle">Frame Θ = &#123;T, U&#125; barycentric trajectory</p>
          </div>
        </div>
        <span className="simplex-status mono">
          [{formatMass(trust.m_T)}, {formatMass(trust.m_U)}, {formatMass(trust.m_Theta)}]
        </span>
      </div>

      <div className="triangle-canvas-wrapper">
        <svg
          className="simplex-svg"
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
        >
          {/* Shaded Security Zones */}
          {/* 1. Critical Zone (near U vertex) */}
          <polygon
            points={`${width - 30},${height - 30} ${width - 80},${height - 30} ${width - 55},${height - 75}`}
            className="simplex-zone-critical"
          />

          {/* 2. Restricted Zone (middle right) */}
          <polygon
            points={`${width - 80},${height - 30} ${width - 130},${height - 30} ${width - 90},${height - 110} ${width - 55},${height - 75}`}
            className="simplex-zone-restricted"
          />

          {/* Simplex Perimeter */}
          <polygon
            points={`${width / 2},24 30,${height - 30} ${width - 30},${height - 30}`}
            className="simplex-perimeter"
          />

          {/* Inner Grid Ticks */}
          <line x1={width / 2} y1={24} x2={width / 2} y2={height - 30} className="simplex-grid-line" />
          <line x1={30} y1={height - 30} x2={width * 0.75} y2={height * 0.45} className="simplex-grid-line" />
          <line x1={width - 30} y1={height - 30} x2={width * 0.25} y2={height * 0.45} className="simplex-grid-line" />

          {/* Trajectory Trail */}
          {trailPoints.length > 1 && (
            <polyline
              points={trailPoints.map((p) => `${p.x},${p.y}`).join(' ')}
              className="simplex-trail-line"
            />
          )}

          {trailPoints.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={2}
              className="simplex-trail-dot"
              style={{ opacity: pt.opacity }}
            />
          ))}

          {/* Current Agent Position Dot */}
          <circle
            cx={currentCoords.x}
            cy={currentCoords.y}
            r={5}
            className="simplex-current-dot"
          />
          <circle
            cx={currentCoords.x}
            cy={currentCoords.y}
            r={10}
            className="simplex-current-halo"
          />

          {/* Corner Vertex Labels */}
          {/* Top: Theta (Uncertainty) */}
          <text x={width / 2} y={15} textAnchor="middle" className="simplex-label label-theta mono">
            m(Θ) Uncertainty
          </text>
          {/* Bottom-Left: Trust */}
          <text x={25} y={height - 12} textAnchor="start" className="simplex-label label-trust mono">
            m(T) Trust
          </text>
          {/* Bottom-Right: Distrust */}
          <text x={width - 25} y={height - 12} textAnchor="end" className="simplex-label label-distrust mono">
            m(U) Suspicion
          </text>
        </svg>
      </div>

      <div className="simplex-legend mono">
        <span className="legend-zone zone-normal">Normal</span>
        <span className="legend-zone zone-restricted">Restricted (m(U)≥0.60)</span>
        <span className="legend-zone zone-critical">Critical (m(U)≥0.85)</span>
      </div>
    </div>
  );
}
