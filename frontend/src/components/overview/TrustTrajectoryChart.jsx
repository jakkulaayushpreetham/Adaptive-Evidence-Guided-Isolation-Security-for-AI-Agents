import React, { useState, useMemo } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { useStore } from '../../context/StoreContext';
import { formatMass, formatClockTime } from '../../utils/math';
import './TrustTrajectoryChart.css';

// Custom label for threshold lines with dark pill background
function ThresholdPillLabel({ viewBox, value, color }) {
  if (!viewBox) return null;
  const { x, y } = viewBox;
  const pillW = 140;
  const pillH = 18;
  return (
    <g transform={`translate(${x + 6}, ${y - 20})`}>
      <rect
        width={pillW}
        height={pillH}
        rx={3}
        fill="rgba(10, 16, 32, 0.90)"
        stroke={color}
        strokeWidth={0.8}
      />
      <text
        x={pillW / 2}
        y={12}
        textAnchor="middle"
        fill={color}
        fontSize={11}
        fontWeight={600}
        fontFamily="var(--font-mono)"
      >
        {value}
      </text>
    </g>
  );
}

// Custom event dot on the lines
function VerdictDot(props) {
  const { cx, cy, payload } = props;
  if (!cx || !cy || !payload || !payload.verdict) return null;
  const isDeny = payload.verdict === 'DENY';
  return (
    <circle
      cx={cx}
      cy={cy}
      r={3.5}
      fill={isDeny ? '#F87171' : '#34D399'}
      stroke="#FFFFFF"
      strokeWidth={1.5}
    />
  );
}

export default function TrustTrajectoryChart() {
  const { trustHistory, theme } = useStore();
  const [timeRange, setTimeRange] = useState('all');

  // Filter history points based on selected range — data is never reset
  const filteredHistory = useMemo(() => {
    if (!trustHistory || trustHistory.length === 0) return [];

    if (timeRange === 'all') return trustHistory;

    const now = Date.now();
    const windowMs = timeRange === '1m' ? 60 * 1000 : 5 * 60 * 1000;
    const cutoff = now - windowMs;

    const filtered = trustHistory.filter((pt) => {
      const t = pt.timestamp ? new Date(pt.timestamp).getTime() : now;
      return t >= cutoff;
    });

    return filtered.length > 0 ? filtered : trustHistory.slice(-10);
  }, [trustHistory, timeRange]);

  // Formatted data points for recharts with clamped values [0, 1]
  const data = useMemo(() => {
    return filteredHistory.map((pt, idx) => {
      const rawT = pt.m_T ?? 0.0;
      const rawU = pt.m_U ?? 0.0;
      const rawTheta = pt.m_Theta ?? Math.max(0, 1 - rawT - rawU);

      const t = Math.max(0, Math.min(1, rawT));
      const u = Math.max(0, Math.min(1, rawU));
      const theta = Math.max(0, Math.min(1, rawTheta));

      const timeStr = pt.timestamp ? formatClockTime(pt.timestamp) : `--:${idx}`;

      return {
        index: idx,
        displayTime: timeStr,
        timestamp: pt.timestamp,
        trust: Number(t.toFixed(4)),
        suspicion: Number(u.toFixed(4)),
        uncertainty: Number(theta.toFixed(4)),
        verdict: pt.verdict || (pt.isViolation ? 'DENY' : 'ALLOW'),
        operation: pt.operation || 'SYSCALL',
        resource: pt.resource || '',
        stateChange: pt.security_state || null,
      };
    });
  }, [filteredHistory]);

  const axisColor = theme === 'light' ? '#334155' : '#93A1BF';
  const gridColor = theme === 'light' ? 'rgba(30, 58, 138, 0.10)' : 'rgba(140, 170, 255, 0.08)';

  // Tooltip snapped to history point
  const renderTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const pt = payload[0].payload;

    return (
      <div className="trajectory-tooltip mono">
        <div className="tooltip-header">
          <span className="tooltip-time">{pt.displayTime}</span>
          <span className={`tooltip-verdict-chip chip-${pt.verdict.toLowerCase()}`}>
            {pt.verdict}
          </span>
        </div>
        <div className="tooltip-body">
          <div className="tooltip-row text-allow">
            <span>m(T) Trust:</span>
            <strong>{formatMass(pt.trust)}</strong>
          </div>
          <div className="tooltip-row text-deny">
            <span>m(U) Suspicion:</span>
            <strong>{formatMass(pt.suspicion)}</strong>
          </div>
          <div className="tooltip-row text-unknown">
            <span>m(Θ) Unknown:</span>
            <strong>{formatMass(pt.uncertainty)}</strong>
          </div>
        </div>
        <div className="tooltip-footer">
          <span className="tooltip-syscall">{pt.operation} {pt.resource}</span>
        </div>
        {pt.stateChange && (
          <div className="tooltip-state-trigger">
            Policy Transition: {pt.stateChange}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="trajectory-panel panel">
      {/* Header row */}
      <div className="trajectory-header">
        <div>
          <span className="eyebrow">DEMPSTER-SHAFER MASS EVOLUTION</span>
          <h3 className="card-title">Trust Trajectory & Threshold Bands</h3>
        </div>

        <div className="trajectory-controls">
          <div className="range-selector-strip mono">
            {['1m', '5m', 'all'].map((range) => (
              <button
                key={range}
                type="button"
                className={`range-pill-btn ${timeRange === range ? 'is-active' : ''}`}
                onClick={() => setTimeRange(range)}
              >
                {range.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="trajectory-legend mono">
            <span className="legend-dot-item dot-allow" title="m(T) Trust">m(T)</span>
            <span className="legend-dot-item dot-deny" title="m(U) Suspicion">m(U)</span>
            <span className="legend-dot-item dot-unknown" title="m(Θ) Uncertainty">m(Θ)</span>
          </div>
        </div>
      </div>

      {/* Chart fills remaining space — never clipped */}
      <div className="trajectory-chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 12, right: 20, bottom: 20, left: 28 }}>
            <defs>
              <linearGradient id="areaGradTrustHero" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34D399" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#34D399" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />

            <XAxis
              dataKey="displayTime"
              stroke={axisColor}
              tickLine={false}
              tick={{ fontSize: 11, fill: axisColor, fontFamily: 'var(--font-mono)' }}
            />
            <YAxis
              domain={[0, 1]}
              ticks={[0, 0.25, 0.5, 0.75, 1.0]}
              stroke={axisColor}
              tickLine={false}
              tick={{ fontSize: 11, fill: axisColor, fontFamily: 'var(--font-mono)' }}
              width={32}
            />

            {/* Shaded suspicion bands: >= 0.60 amber 8%, >= 0.85 red 10% */}
            <ReferenceArea y1={0.60} y2={0.85} fill="rgba(251, 191, 36, 0.08)" strokeOpacity={0} />
            <ReferenceArea y1={0.85} y2={1.0} fill="rgba(248, 113, 113, 0.10)" strokeOpacity={0} />

            {/* Threshold reference lines with INSIDE pill labels */}
            <ReferenceLine
              y={0.60}
              stroke="var(--state-restrict)"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={<ThresholdPillLabel value="Suspicion restrict 0.60" color="var(--state-restrict)" />}
            />

            <ReferenceLine
              y={0.85}
              stroke="var(--state-deny)"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              label={<ThresholdPillLabel value="Suspicion critical 0.85" color="var(--state-deny)" />}
            />

            {/* Gradient fill under m(T) */}
            <Area
              type="monotoneX"
              dataKey="trust"
              fill="url(#areaGradTrustHero)"
              stroke="none"
              isAnimationActive={false}
            />

            {/* Mass trajectory lines — 2.5px */}
            <Line
              type="monotoneX"
              dataKey="trust"
              name="Trust m(T)"
              stroke="#34D399"
              strokeWidth={2.5}
              dot={<VerdictDot />}
              isAnimationActive={false}
            />
            <Line
              type="monotoneX"
              dataKey="suspicion"
              name="Suspicion m(U)"
              stroke="#F87171"
              strokeWidth={2.5}
              dot={<VerdictDot />}
              isAnimationActive={false}
            />
            <Line
              type="monotoneX"
              dataKey="uncertainty"
              name="Unknown m(Θ)"
              stroke="#A78BFA"
              strokeWidth={2.5}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
            />

            <Tooltip content={renderTooltip} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
