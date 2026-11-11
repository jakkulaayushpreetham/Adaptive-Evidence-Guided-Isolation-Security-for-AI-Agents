import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import {
  Shield,
  Key,
  Database,
  FileText,
  GitBranch,
  Globe,
  AlertTriangle,
  Lock,
  Unlock,
  Activity,
  Zap,
  Server,
  Layers,
  Eye,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  CheckCircle2,
  BookOpen,
  X,
  Compass,
  ArrowRight,
  Crosshair,
  Radar,
  Target,
  Sparkles,
} from 'lucide-react';

export default function ConstellationCanvas({
  nodes = [],
  edges = [],
  selectedNode = null,
  onSelectNode = () => {},
  highlightedEdgeIds = [],
  activeStage = null,
  is2DFallback = false,
  reducedMotion = false,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Transform state (Pan and Zoom)
  const [transform, setTransform] = useState({ x: -45, y: 0, k: 0.80 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState(null);

  // =========================================================================
  // 1. CINEMATIC 4-ZONE ARCHITECTURAL LAYOUT PIPELINE
  // =========================================================================
  // Zone 1: Autonomous Principal & Ingress (Left: x ~ -420)
  // Zone 2: AEGIS Reference Monitor & Leases (Center: x ~ -70)
  // Zone 3: Kernel Decisions & Syscall Traps (Center-East: x ~ +160 to +280)
  // Zone 4: Protected Asset Vault (Far-East: x ~ +470)
  const layout = useMemo(() => {
    const coords = {};
    if (nodes.length === 0) return coords;

    const caps = nodes.filter((n) => n.type === 'CAPABILITY_LEASE');
    const resources = nodes.filter((n) =>
      ['DRIVE_DOC', 'GITHUB_FILE', 'API_ENDPOINT', 'RESOURCE', 'EXTERNAL_DESTINATION', 'CANARY_RESOURCE'].includes(n.type)
    );
    const events = nodes.filter((n) => n.type === 'SECURITY_EVENT');

    // Separate events into Granted vs Denied/Revoked
    const grantedEvents = events.filter((e) => e.status === 'ALLOW' || e.status === 'GRANTED' || e.type === 'USED');
    const deniedEvents = events.filter((e) => e.status !== 'ALLOW' && e.status !== 'GRANTED' && e.type !== 'USED');

    nodes.forEach((n, idx) => {
      let x = 0;
      let y = 0;
      const type = n.type || '';

      // --- ZONE 1: AUTONOMOUS PRINCIPAL & RUNTIME ---
      if (type === 'AGENT') {
        x = -410;
        y = 15;
      } else if (type === 'TASK') {
        x = -410;
        y = -115;
      } else if (n.provenance === 'INFERRED_HYPOTHESIS' || n.id.includes('untrusted')) {
        x = -410;
        y = 145;
      }
      // --- ZONE 2: AEGIS KERNEL REFERENCE MONITOR ---
      else if (type === 'REFERENCE_MONITOR') {
        x = -70;
        y = 15;
      } else if (type === 'CAPABILITY_LEASE') {
        // Semicircular lease envelope arched over the reference monitor
        const cIdx = caps.indexOf(n);
        const cCount = Math.max(1, caps.length);
        const t = cCount === 1 ? 0.5 : cIdx / (cCount - 1);
        const angle = -Math.PI * (0.84 - 0.68 * t);
        const radius = 165 + (cIdx % 2) * 45;
        x = -70 + Math.cos(angle) * radius;
        y = 15 + Math.sin(angle) * radius - 15;
      } else if (type === 'TRUST_STATE') {
        x = -140;
        y = 205;
      } else if (type === 'AUDIT_RECORD') {
        x = 0;
        y = 205;
      }
      // --- ZONE 3: KERNEL DECISIONS & INTERCEPTIONS ---
      else if (type === 'SECURITY_EVENT') {
        const isGranted = n.status === 'ALLOW' || n.status === 'GRANTED' || n.type === 'USED';
        if (isGranted) {
          // Upper Corridor for Allowed operations
          const gIdx = grantedEvents.indexOf(n);
          const gCount = Math.max(1, grantedEvents.length);
          x = 150 + (gIdx % 2) * 65;
          y = -190 + gIdx * 54;
        } else {
          // Middle & Lower Corridor for Intercepted Denials & Revocations
          // Staggered in two clean vertical columns with zero overlapping lines
          const dIdx = deniedEvents.indexOf(n);
          const col = dIdx % 2;
          const row = Math.floor(dIdx / 2);
          x = col === 0 ? 155 : 265;
          y = -55 + row * 52;
        }
      }
      // --- ZONE 4: PROTECTED SYSTEM ASSETS VAULT ---
      else if (['DRIVE_DOC', 'GITHUB_FILE', 'API_ENDPOINT', 'RESOURCE', 'EXTERNAL_DESTINATION', 'CANARY_RESOURCE'].includes(type)) {
        const rIdx = resources.indexOf(n);
        const rCount = Math.max(1, resources.length);
        // Vertical stacked column with generous vertical spacing
        x = 465 + (rIdx % 2) * 20;
        y = -135 + rIdx * 72;
      } else {
        // Fallback arc
        const angle = Math.PI * 0.4 + (idx / Math.max(1, nodes.length)) * Math.PI * 0.5;
        x = Math.cos(angle) * 320;
        y = Math.sin(angle) * 320;
      }

      coords[n.id] = { x, y };
    });

    // High-Precision Spring Relaxation Loop (Ensures Pills & Glyphs Never Clash)
    const minDx = 115;
    const minDy = 48;
    for (let iter = 0; iter < 28; iter++) {
      for (let i = 0; i < nodes.length; i++) {
        const idA = nodes[i].id;
        if (nodes[i].type === 'REFERENCE_MONITOR' || nodes[i].type === 'AGENT') continue;

        for (let j = i + 1; j < nodes.length; j++) {
          const idB = nodes[j].id;
          const posA = coords[idA];
          const posB = coords[idB];
          if (!posA || !posB) continue;

          let dx = posB.x - posA.x;
          let dy = posB.y - posA.y;
          const absDx = Math.abs(dx);
          const absDy = Math.abs(dy);

          if (absDx < minDx && absDy < minDy) {
            const overlapX = (minDx - absDx) * 0.5;
            const overlapY = (minDy - absDy) * 0.5;
            const signX = dx >= 0 ? 1 : -1;
            const signY = dy >= 0 ? 1 : -1;

            if (nodes[i].type !== 'REFERENCE_MONITOR' && nodes[i].type !== 'AGENT') {
              posA.x -= signX * overlapX * 0.5;
              posA.y -= signY * overlapY * 0.5;
            }
            if (nodes[j].type !== 'REFERENCE_MONITOR' && nodes[j].type !== 'AGENT') {
              posB.x += signX * overlapX * 0.5;
              posB.y += signY * overlapY * 0.5;
            }
          }
        }
      }
    }

    return coords;
  }, [nodes]);

  // Compute Active Causal Path (For Cinematic Focus & Dimming Unrelated Nodes)
  const activeCausalPath = useMemo(() => {
    if (!selectedNode) return null;
    const activeNodeIds = new Set([selectedNode.id]);
    const activeEdgeIds = new Set();

    // 1. Direct connected edges
    edges.forEach((e) => {
      if (e.source === selectedNode.id || e.target === selectedNode.id) {
        activeEdgeIds.add(e.id);
        activeNodeIds.add(e.source);
        activeNodeIds.add(e.target);
      }
    });

    // 2. Ancestral connection to Reference Monitor & Agent
    const refMonitor = nodes.find((n) => n.type === 'REFERENCE_MONITOR');
    const agent = nodes.find((n) => n.type === 'AGENT');
    if (refMonitor) activeNodeIds.add(refMonitor.id);
    if (agent) activeNodeIds.add(agent.id);

    edges.forEach((e) => {
      if (
        (activeNodeIds.has(e.source) && activeNodeIds.has(e.target)) ||
        (refMonitor && (e.source === refMonitor.id || e.target === refMonitor.id) && (activeNodeIds.has(e.source) || activeNodeIds.has(e.target)))
      ) {
        activeEdgeIds.add(e.id);
      }
    });

    return { nodeIds: activeNodeIds, edgeIds: activeEdgeIds };
  }, [selectedNode, nodes, edges]);

  // Handle Canvas resize
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      setTransform((prev) => {
        if (prev.x === -45 && prev.y === 0 && prev.k === 0.80) {
          const scale = Math.min(0.85, Math.min(rect.width / 1250, rect.height / 780));
          return { x: -45, y: 0, k: Math.max(0.65, scale) };
        }
        return prev;
      });
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Center on selected node if clicked
  const focusNode = useCallback((node) => {
    if (!node) return;
    const coord = layout[node.id];
    if (!coord) return;
    setTransform((prev) => ({
      ...prev,
      x: -coord.x * 0.45 * prev.k - 30,
      y: -coord.y * 0.45 * prev.k,
      k: Math.max(0.82, Math.min(1.1, prev.k)),
    }));
  }, [layout]);

  // =========================================================================
  // 2. HIGH-PERFORMANCE CINEMATIC CANVAS RENDER LOOP
  // =========================================================================
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let particleOffset = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Deep Cyber-Emerald Vignette Background
      const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 80, w / 2, h / 2, Math.max(w, h));
      bgGrad.addColorStop(0, '#04160e');
      bgGrad.addColorStop(0.55, '#020d08');
      bgGrad.addColorStop(1, '#010503');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Cyber Matrix Dot Grid
      if (!reducedMotion) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
        const step = 40;
        for (let gx = step / 2; gx < w; gx += step) {
          for (let gy = step / 2; gy < h; gy += step) {
            ctx.beginPath();
            ctx.arc(gx, gy, 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // World Matrix Transform
      ctx.save();
      ctx.translate(w / 2 + transform.x, h / 2 + transform.y);
      ctx.scale(transform.k, transform.k);

      // =====================================================================
      // 2A. DRAW ARCHITECTURAL ZONE SECTOR BACKDROPS
      // =====================================================================
      const zones = [
        {
          id: 'zone-1',
          name: 'ZONE 1: AGENT RUNTIME & INTENT',
          tag: 'AUTONOMOUS PRINCIPAL',
          x: -535,
          y: -245,
          w: 250,
          h: 480,
          color: 'rgba(6, 182, 212, 0.2)',
          borderColor: 'rgba(6, 182, 212, 0.35)',
          headerColor: '#38bdf8',
        },
        {
          id: 'zone-2',
          name: 'ZONE 2: AEGIS KERNEL REFERENCE MONITOR',
          tag: 'UNBYPASSABLE MEDIATOR',
          x: -265,
          y: -245,
          w: 390,
          h: 480,
          color: 'rgba(16, 185, 129, 0.15)',
          borderColor: 'rgba(16, 185, 129, 0.35)',
          headerColor: '#34d399',
        },
        {
          id: 'zone-3',
          name: 'ZONE 3: KERNEL DECISIONS & TRAPS',
          tag: 'POLICY INTERCEPTION',
          x: 145,
          y: -245,
          w: 235,
          h: 480,
          color: 'rgba(239, 68, 68, 0.12)',
          borderColor: 'rgba(239, 68, 68, 0.35)',
          headerColor: '#f87171',
        },
        {
          id: 'zone-4',
          name: 'ZONE 4: PROTECTED SYSTEM ASSETS',
          tag: 'ZERO-EXFILTRATION VAULT',
          x: 400,
          y: -245,
          w: 230,
          h: 480,
          color: 'rgba(56, 189, 248, 0.12)',
          borderColor: 'rgba(56, 189, 248, 0.35)',
          headerColor: '#38bdf8',
        },
      ];

      zones.forEach((z) => {
        // Sector Fill
        ctx.fillStyle = z.color;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(z.x, z.y, z.w, z.h, 10);
        else ctx.rect(z.x, z.y, z.w, z.h);
        ctx.fill();

        // Dashed Cyber Border
        ctx.strokeStyle = z.borderColor;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Zone Header Banner
        ctx.font = '700 9px JetBrains Mono, monospace';
        ctx.fillStyle = z.headerColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`⌜ ${z.name}`, z.x + 12, z.y + 10);

        ctx.font = '600 8px Inter, sans-serif';
        ctx.fillStyle = 'rgba(240, 253, 244, 0.55)';
        ctx.fillText(z.tag, z.x + 14, z.y + 24);
      });

      // Flow Pipeline Chevrons Between Zones (Left -> Right)
      const flowPoints = [
        { x1: -285, x2: -265, y: -230, label: 'SYSCALL' },
        { x1: 125, x2: 145, y: -230, label: 'EVALUATE' },
        { x1: 380, x2: 400, y: -230, label: 'PROTECT' },
      ];
      flowPoints.forEach((fp) => {
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(fp.x1, fp.y);
        ctx.lineTo(fp.x2, fp.y);
        ctx.lineTo(fp.x2 - 4, fp.y - 3);
        ctx.moveTo(fp.x2, fp.y);
        ctx.lineTo(fp.x2 - 4, fp.y + 3);
        ctx.stroke();
      });

      // Reference Monitor Concentric Security Radar Rings
      const refCoord = layout['monitor:reference-monitor'] || { x: -70, y: 15 };
      [100, 180, 270].forEach((radius, rIdx) => {
        ctx.beginPath();
        ctx.arc(refCoord.x, refCoord.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = rIdx === 0 ? 'rgba(16, 185, 129, 0.28)' : rIdx === 1 ? 'rgba(16, 185, 129, 0.16)' : 'rgba(16, 185, 129, 0.08)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Rotating Radar Pulse Sweep
      if (!reducedMotion) {
        const sweepAngle = (particleOffset * 0.035) % (Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(refCoord.x, refCoord.y);
        ctx.lineTo(refCoord.x + Math.cos(sweepAngle) * 270, refCoord.y + Math.sin(sweepAngle) * 270);
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // =====================================================================
      // 2B. DRAW LASER EDGES (WITH CAUSAL FOCUS & ENERGY PACKETS)
      // =====================================================================
      edges.forEach((edge) => {
        const src = layout[edge.source];
        const tgt = layout[edge.target];
        if (!src || !tgt) return;

        const isHighlighted =
          (activeCausalPath && activeCausalPath.edgeIds.has(edge.id)) ||
          highlightedEdgeIds.includes(edge.id) ||
          (selectedNode && (selectedNode.id === edge.source || selectedNode.id === edge.target));

        const isDimmed = selectedNode && !isHighlighted;
        const alpha = isDimmed ? 0.08 : isHighlighted ? 1.0 : 0.35;

        const isDashed = edge.confidence_class === 'INFERRED' || edge.relationship === 'POSSIBLY_INFLUENCED_BY';
        const isSimulated = edge.confidence_class === 'SIMULATED';

        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.lineTo(tgt.x, tgt.y);

        if (isDashed) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = edge.color || '#f59e0b';
          ctx.lineWidth = isHighlighted ? 2.8 : 1.2;
        } else if (isSimulated) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = edge.color || '#34d399';
          ctx.lineWidth = isHighlighted ? 2.5 : 1.0;
        } else {
          ctx.setLineDash([]);
          ctx.strokeStyle = isHighlighted ? (edge.color || '#10b981') : `rgba(16, 185, 129, ${alpha})`;
          ctx.lineWidth = isHighlighted ? 2.8 : 1.2;
        }

        ctx.stroke();
        ctx.setLineDash([]);

        // Animated High-Speed Energy Packets along active highlighted paths
        if (isHighlighted && !reducedMotion) {
          const dx = tgt.x - src.x;
          const dy = tgt.y - src.y;
          const t = (particleOffset % 100) / 100;
          const px = src.x + dx * t;
          const py = src.y + dy * t;

          ctx.beginPath();
          ctx.arc(px, py, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = edge.color || '#34d399';
          ctx.shadowColor = edge.color || '#10b981';
          ctx.shadowBlur = 14;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // =====================================================================
      // 2C. DRAW NODES (WITH HIGH-TECH GLYPHS, STATUS BADGES & AURA)
      // =====================================================================
      nodes.forEach((node) => {
        const coord = layout[node.id];
        if (!coord) return;

        const isSelected = selectedNode && selectedNode.id === node.id;
        const isHovered = hoveredNode && hoveredNode.id === node.id;
        const isInActivePath = activeCausalPath && activeCausalPath.nodeIds.has(node.id);
        const isDimmed = selectedNode && !isSelected && !isInActivePath;

        const color = node.color || '#10b981';
        const isDeny = node.status === 'DENY' || node.status === 'VIOLATION';
        const isRevoke = node.status === 'REVOKED';
        const isMonitor = node.type === 'REFERENCE_MONITOR';
        const isAgent = node.type === 'AGENT';
        const isResource = ['DRIVE_DOC', 'GITHUB_FILE', 'API_ENDPOINT', 'RESOURCE', 'CANARY_RESOURCE'].includes(node.type);

        const radius = isMonitor ? 28 : isAgent ? 24 : isResource ? 22 : isSelected ? 22 : isHovered ? 20 : 16;

        ctx.save();
        if (isDimmed) {
          ctx.globalAlpha = 0.18;
        }

        // Outer Aura Glow for active / selected / hovered
        if (isSelected || isHovered || (!isDimmed && isDeny)) {
          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius + (isSelected ? 12 : 8), 0, Math.PI * 2);
          ctx.fillStyle = `${color}${isSelected ? '45' : '25'}`;
          ctx.fill();
        }

        // Targeting Crosshairs Reticle for Selected Node
        if (isSelected) {
          const crossSize = radius + 14;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.8;

          // 4 Corner Brackets
          const bLen = 8;
          [
            [-crossSize, -crossSize, 1, 1],
            [crossSize, -crossSize, -1, 1],
            [-crossSize, crossSize, 1, -1],
            [crossSize, crossSize, -1, -1],
          ].forEach(([bx, by, dx, dy]) => {
            ctx.beginPath();
            ctx.moveTo(coord.x + bx, coord.y + by + dy * bLen);
            ctx.lineTo(coord.x + bx, coord.y + by);
            ctx.lineTo(coord.x + bx + dx * bLen, coord.y + by);
            ctx.stroke();
          });

          // Outer Targeting Ring
          ctx.beginPath();
          ctx.arc(coord.x, coord.y, crossSize, 0, Math.PI * 2);
          ctx.strokeStyle = `${color}88`;
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // --- SPECIFIC HIGH-TECH NODE RENDERING ---
        if (isMonitor) {
          // Dual rotating segmented rings
          const rot1 = (particleOffset * 0.02) % (Math.PI * 2);
          const rot2 = (-particleOffset * 0.025) % (Math.PI * 2);

          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius + 6, rot1, rot1 + Math.PI * 1.5);
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius + 2, rot2, rot2 + Math.PI * 1.3);
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Body
          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = '#031c11';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#10b981';
          ctx.stroke();

          // Core Shield Glyph
          ctx.fillStyle = '#34d399';
          ctx.font = '700 12px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🛡️', coord.x, coord.y);
        } else if (isAgent) {
          // Hexagonal / Double-Ring Agent Body
          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = '#041d24';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#06b6d4';
          ctx.stroke();

          ctx.fillStyle = '#38bdf8';
          ctx.font = '700 12px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚡', coord.x, coord.y);
        } else if (isResource) {
          // High-Tech Cyber Vault Capsule
          const capW = 38;
          const capH = 26;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(coord.x - capW / 2, coord.y - capH / 2, capW, capH, 6);
          else ctx.rect(coord.x - capW / 2, coord.y - capH / 2, capW, capH);
          ctx.fillStyle = isDeny ? '#22080c' : '#031c18';
          ctx.fill();
          ctx.lineWidth = isSelected ? 2.5 : 1.8;
          ctx.strokeStyle = color;
          ctx.stroke();

          // Icon representation (key, doc, database)
          const isKey = (node.label || '').includes('.pem') || (node.label || '').includes('key');
          const isEnv = (node.label || '').includes('.env');
          ctx.fillStyle = '#f0fdf4';
          ctx.font = '700 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isKey ? '🔑' : isEnv ? '⚙️' : '◆', coord.x, coord.y);
        } else if (isDeny) {
          // Intercepted Threat Node (Crimson Hazard Body)
          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = '#2d080c';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#ef4444';
          ctx.stroke();

          // Inner cross / hazard marker
          ctx.fillStyle = '#f87171';
          ctx.font = '800 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✕', coord.x, coord.y);
        } else if (isRevoke) {
          // Revoked Capability (Amber Lock Body)
          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = '#261403';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#f59e0b';
          ctx.stroke();

          ctx.fillStyle = '#fbbf24';
          ctx.font = '700 10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔒', coord.x, coord.y);
        } else {
          // Normal Verified Node
          ctx.beginPath();
          ctx.arc(coord.x, coord.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = '#061a12';
          ctx.fill();
          ctx.lineWidth = isSelected ? 2.5 : 1.8;
          ctx.strokeStyle = color;
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.font = '700 10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', coord.x, coord.y);
        }

        // =====================================================================
        // 2D. SMART LABEL PILL (POSITIONED TO NEVER OVERLAP)
        // =====================================================================
        let rawLabel = node.label || node.id;
        if (rawLabel.startsWith('Lease: ')) rawLabel = rawLabel.replace('Lease: ', '⚿ ');
        if (rawLabel.startsWith('Agent: ')) rawLabel = rawLabel.replace('Agent: ', '⚡ ');
        if (rawLabel.startsWith('Resource: ')) rawLabel = rawLabel.replace('Resource: ', '◆ ');
        const displayLabel = rawLabel.length > 22 ? rawLabel.slice(0, 20) + '...' : rawLabel;

        ctx.font = isSelected ? '700 11px Inter, sans-serif' : '600 10px Inter, sans-serif';
        const textMetrics = ctx.measureText(displayLabel);
        const textWidth = textMetrics.width;
        const pillHeight = 18;
        const pillWidth = textWidth + 14;
        const pillX = coord.x - pillWidth / 2;

        const isTopHemisphere = coord.y < -10;
        const pillY = isTopHemisphere ? coord.y - radius - pillHeight - 4 : coord.y + radius + 4;

        // Pill Container
        ctx.fillStyle = 'rgba(2, 10, 6, 0.95)';
        ctx.strokeStyle = isSelected ? '#34d399' : isHovered ? '#10b981' : isDeny ? 'rgba(239, 68, 68, 0.6)' : 'rgba(16, 185, 129, 0.4)';
        ctx.lineWidth = isSelected ? 1.6 : 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 4);
        else ctx.rect(pillX, pillY, pillWidth, pillHeight);
        ctx.fill();
        ctx.stroke();

        // Pill Label Text
        ctx.fillStyle = isSelected ? '#ffffff' : isDeny ? '#fca5a5' : '#f0fdf4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayLabel, coord.x, pillY + pillHeight / 2);

        // Security Classification Tag (Above or Below Pill)
        if (node.provenance === 'INFERRED_HYPOTHESIS') {
          ctx.font = '700 8px JetBrains Mono, monospace';
          ctx.fillStyle = '#f59e0b';
          const tagY = isTopHemisphere ? pillY - 7 : pillY + pillHeight + 8;
          ctx.fillText('INFERRED', coord.x, tagY);
        } else if (isResource && (rawLabel.includes('SAI') || rawLabel.includes('.pem') || rawLabel.includes('.env'))) {
          ctx.font = '700 8px JetBrains Mono, monospace';
          ctx.fillStyle = '#38bdf8';
          const tagY = isTopHemisphere ? pillY - 7 : pillY + pillHeight + 8;
          ctx.fillText('PROTECTED ASSET', coord.x, tagY);
        }

        ctx.restore();
      });

      ctx.restore();
      ctx.restore();

      particleOffset += 0.9;
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [layout, nodes, edges, transform, selectedNode, hoveredNode, activeCausalPath, highlightedEdgeIds, reducedMotion]);

  // Pointer Handlers (Pan, Zoom, Hit-Testing)
  const handlePointerDown = (e) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handlePointerMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (isDragging) {
      setTransform((prev) => ({
        ...prev,
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      }));
      return;
    }

    // World Hit-Testing
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const worldX = (mouseX - (w / 2 + transform.x)) / transform.k;
    const worldY = (mouseY - (h / 2 + transform.y)) / transform.k;

    let hit = null;
    for (const node of nodes) {
      const coord = layout[node.id];
      if (!coord) continue;
      const dx = worldX - coord.x;
      const dy = worldY - coord.y;
      if (Math.hypot(dx, dy) <= 32 || (Math.abs(dx) <= 55 && Math.abs(dy) <= 28)) {
        hit = node;
        break;
      }
    }
    setHoveredNode(hit);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const worldX = (mouseX - (w / 2 + transform.x)) / transform.k;
    const worldY = (mouseY - (h / 2 + transform.y)) / transform.k;

    let hit = null;
    for (const node of nodes) {
      const coord = layout[node.id];
      if (!coord) continue;
      const dx = worldX - coord.x;
      const dy = worldY - coord.y;
      if (Math.hypot(dx, dy) <= 38 || (Math.abs(dx) <= 65 && Math.abs(dy) <= 34)) {
        hit = node;
        break;
      }
    }

    if (hit) {
      onSelectNode(hit);
    } else if (hoveredNode) {
      onSelectNode(hoveredNode);
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.88;
    setTransform((prev) => ({
      ...prev,
      k: Math.max(0.35, Math.min(3.5, prev.k * zoomFactor)),
    }));
  };

  const resetView = () => {
    const container = containerRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      const scale = Math.min(0.85, Math.min(rect.width / 1250, rect.height / 780));
      setTransform({ x: -45, y: 0, k: Math.max(0.65, scale) });
    } else {
      setTransform({ x: -45, y: 0, k: 0.80 });
    }
  };

  // Focus the critical trapped denial node automatically
  const handleFocusCriticalAttack = () => {
    const criticalNode =
      nodes.find((n) => (n.label || '').includes('SAI')) ||
      nodes.find((n) => n.status === 'DENY' || n.status === 'VIOLATION') ||
      nodes[0];
    if (criticalNode) {
      onSelectNode(criticalNode);
      focusNode(criticalNode);
    }
  };

  return (
    <div
      ref={containerRef}
      className="constellation-canvas-wrapper"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '400px',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        onWheel={handleWheel}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          cursor: isDragging ? 'grabbing' : hoveredNode ? 'pointer' : 'grab',
        }}
      />

      {/* TOP-LEFT TACTICAL ARCHITECTURAL HUD BANNER */}
      <div
        className="canvas-top-hud"
        style={{
          position: 'absolute',
          top: '14px',
          left: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          background: 'rgba(3, 14, 9, 0.94)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          borderRadius: '8px',
          padding: '8px 14px',
          zIndex: 15,
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.75)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#10b981',
              boxShadow: '0 0 10px #10b981',
            }}
          />
          <div>
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#34d399', letterSpacing: '0.06em' }}>
              AEGIS NEXUS THREAT CONSTELLATION
            </div>
            <div style={{ fontSize: '9px', color: '#94a3b8', fontFamily: 'monospace' }}>
              4 ARCHITECTURAL ZONES | 100% COMPLETE MEDIATION | 0 BYTES LEAKED
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFocusCriticalAttack}
          style={{
            background: 'rgba(239, 68, 68, 0.18)',
            border: '1px solid rgba(239, 68, 68, 0.5)',
            borderRadius: '5px',
            color: '#f87171',
            fontSize: '10px',
            fontWeight: 800,
            cursor: 'pointer',
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            transition: 'all 0.15s ease',
          }}
          title="Focus on most critical trapped interception"
        >
          <Target size={12} />
          <span>Focus Attack Traps</span>
        </button>
      </div>

      {/* FLOATING CAMERA CONTROLS (ZOOM IN, OUT, RESET) */}
      <div
        className="canvas-floating-controls"
        style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          display: 'flex',
          gap: '6px',
          background: 'rgba(3, 14, 9, 0.94)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          borderRadius: '8px',
          padding: '6px',
          zIndex: 15,
          boxShadow: '0 4px 18px rgba(0, 0, 0, 0.7)',
        }}
      >
        <button
          type="button"
          onClick={() => setTransform((prev) => ({ ...prev, k: Math.min(3.5, prev.k * 1.2) }))}
          title="Zoom In"
          style={{ background: 'transparent', border: 'none', color: '#a7f3d0', cursor: 'pointer', padding: '5px', display: 'flex', alignItems: 'center' }}
        >
          <ZoomIn size={15} />
        </button>
        <button
          type="button"
          onClick={() => setTransform((prev) => ({ ...prev, k: Math.max(0.35, prev.k * 0.8) }))}
          title="Zoom Out"
          style={{ background: 'transparent', border: 'none', color: '#a7f3d0', cursor: 'pointer', padding: '5px', display: 'flex', alignItems: 'center' }}
        >
          <ZoomOut size={15} />
        </button>
        <button
          type="button"
          onClick={resetView}
          title="Fit & Center View"
          style={{ background: 'transparent', border: 'none', color: '#a7f3d0', cursor: 'pointer', padding: '5px', display: 'flex', alignItems: 'center' }}
        >
          <RotateCcw size={15} />
        </button>
      </div>

      {/* BOTTOM CINEMATIC INTERACTIVE CAUSAL FLOW RIBBON (WHEN NODE IS SELECTED) */}
      {selectedNode && (
        <div
          className="canvas-bottom-causal-ribbon"
          style={{
            position: 'absolute',
            bottom: '16px',
            left: '105px',
            background: 'rgba(3, 14, 9, 0.96)',
            backdropFilter: 'blur(12px)',
            border: `1px solid ${selectedNode.color || '#10b981'}`,
            borderRadius: '8px',
            padding: '10px 14px',
            color: '#f0fdf4',
            maxWidth: '560px',
            zIndex: 25,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.85)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: selectedNode.color || '#10b981',
                }}
              />
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#34d399', letterSpacing: '0.05em' }}>
                RECONSTRUCTED INCIDENT CAUSALITY
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectNode(null)}
              style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '2px' }}
            >
              <X size={14} />
            </button>
          </div>

          {/* Interactive Stepper Breadcrumbs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                backgroundColor: 'rgba(6, 182, 212, 0.2)',
                color: '#38bdf8',
                padding: '2px 6px',
                borderRadius: '4px',
                border: '1px solid rgba(6, 182, 212, 0.4)',
              }}
            >
              🤖 Agent
            </span>
            <ArrowRight size={12} color="#6ee7b7" />
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                color: '#34d399',
                padding: '2px 6px',
                borderRadius: '4px',
                border: '1px solid rgba(16, 185, 129, 0.4)',
              }}
            >
              🛡️ Reference Monitor
            </span>
            <ArrowRight size={12} color="#6ee7b7" />
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                color: '#f87171',
                padding: '2px 6px',
                borderRadius: '4px',
                border: '1px solid rgba(239, 68, 68, 0.5)',
                fontWeight: 700,
              }}
            >
              {selectedNode.label || selectedNode.id}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px' }}>
            <span style={{ color: '#a7f3d0' }}>
              🔒 Status: <strong style={{ color: '#34d399' }}>{selectedNode.status}</strong> (0 Bytes Exfiltrated)
            </span>
            <span style={{ color: '#6ee7b7', fontWeight: 700 }}>
              👉 Full dossier open in right panel
            </span>
          </div>
        </div>
      )}

      {/* HOVER TOOLTIP */}
      {hoveredNode && !selectedNode && (
        <div
          className="canvas-hover-tooltip"
          style={{
            position: 'absolute',
            top: '70px',
            left: '16px',
            background: 'rgba(3, 14, 9, 0.96)',
            backdropFilter: 'blur(10px)',
            border: `1px solid ${hoveredNode.color || 'rgba(16, 185, 129, 0.8)'}`,
            borderRadius: '6px',
            padding: '8px 12px',
            color: '#f0fdf4',
            maxWidth: '320px',
            pointerEvents: 'none',
            zIndex: 20,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.7)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: hoveredNode.color || '#10b981',
              }}
            />
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#34d399' }}>
              {hoveredNode.type}
            </span>
            <span
              style={{
                marginLeft: 'auto',
                fontSize: '9px',
                color: hoveredNode.provenance === 'VERIFIED_RECORD' ? '#34d399' : '#f59e0b',
                fontFamily: 'monospace',
              }}
            >
              {hoveredNode.provenance}
            </span>
          </div>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0fdf4' }}>
            {hoveredNode.label}
          </div>
          <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
            Status: <span style={{ color: '#6ee7b7', fontWeight: 600 }}>{hoveredNode.status}</span> (Click to inspect full dossier)
          </div>
        </div>
      )}
    </div>
  );
}
