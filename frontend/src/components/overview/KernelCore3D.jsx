import React, { useRef, useMemo, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Float } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../../context/StoreContext';
import { formatMass } from '../../utils/math';
import KernelPipeline from './KernelPipeline';
import { Shield, Play, RotateCw } from 'lucide-react';
import './KernelCore3D.css';

// Central Hardware Kernel Sanctuary Node
function KernelHardwareNode({ isAllowedPulse }) {
  const meshRef = useRef();
  const innerRef = useRef();

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.25;
      meshRef.current.rotation.x += delta * 0.12;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.45;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.06;
      innerRef.current.scale.set(pulse, pulse, pulse);
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Outer Cage */}
      <mesh ref={meshRef}>
        <octahedronGeometry args={[0.85, 0]} />
        <meshStandardMaterial
          color="#1E293B"
          wireframe
          emissive="#3DD6F5"
          emissiveIntensity={0.5}
        />
      </mesh>

      {/* Inner Kernel CPU Core */}
      <mesh ref={innerRef}>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
        <meshStandardMaterial
          color="#0EA5E9"
          emissive="#3DD6F5"
          emissiveIntensity={0.9}
          roughness={0.1}
          metalness={0.8}
        />
      </mesh>

      <Text position={[0, -1.2, 0]} fontSize={0.24} color="#FFFFFF" anchorX="center" anchorY="top">
        KERNEL CORE
      </Text>
    </group>
  );
}

// Orbiting Agent Container Node
function OrbitingAgentNode({ angle }) {
  const meshRef = useRef();
  const radius = 2.8;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.5;
    }
  });

  return (
    <group position={[x, 0.1, z]}>
      <Float speed={2} rotationIntensity={0.3} floatIntensity={0.25}>
        <mesh ref={meshRef}>
          <dodecahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial
            color="#3DD6F5"
            emissive="#3DD6F5"
            emissiveIntensity={0.8}
            wireframe
          />
        </mesh>
      </Float>
      <Text position={[0, -0.85, 0]} fontSize={0.22} color="#3DD6F5" anchorX="center" anchorY="top">
        AGENT DISPATCH
      </Text>
    </group>
  );
}

// Orbiting Reference Monitor Gate Ring Node
function OrbitingRefMonitorGate({ angle, verdict }) {
  const ringRef = useRef();
  const radius = 2.8;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  useFrame((state, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.7;
      ringRef.current.rotation.y = angle + Math.PI / 2;
    }
  });

  const gateColor = verdict === 'DENY' ? '#F87171' : verdict === 'ALLOW' ? '#34D399' : '#3DD6F5';

  return (
    <group position={[x, 0.1, z]}>
      <mesh ref={ringRef}>
        <torusGeometry args={[0.65, 0.06, 16, 48]} />
        <meshStandardMaterial
          color={gateColor}
          emissive={gateColor}
          emissiveIntensity={1.1}
        />
      </mesh>
      <Text position={[0, -0.85, 0]} fontSize={0.22} color="#FFFFFF" anchorX="center" anchorY="top">
        REF MONITOR GATE
      </Text>
    </group>
  );
}

// Orbiting Dempster-Shafer Fusion Core Node
function OrbitingDsCore({ angle, trust }) {
  const sphereRef = useRef();
  const radius = 2.8;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  const coreColor = useMemo(() => {
    const r = (trust.m_U ?? 0) * 1.0;
    const g = (trust.m_T ?? 0) * 0.9 + 0.1;
    const b = (trust.m_Theta ?? 1) * 0.8 + 0.2;
    return new THREE.Color(r, g, b);
  }, [trust.m_T, trust.m_U, trust.m_Theta]);

  useFrame((state, delta) => {
    if (sphereRef.current) {
      sphereRef.current.rotation.y += delta * 0.6;
      const kPulsing = 1 + Math.sin(state.clock.elapsedTime * (2.5 + (trust.conflict_K || 0) * 5)) * 0.07;
      sphereRef.current.scale.set(kPulsing, kPulsing, kPulsing);
    }
  });

  return (
    <group position={[x, 0.1, z]}>
      <mesh ref={sphereRef}>
        <sphereGeometry args={[0.52, 32, 32]} />
        <meshStandardMaterial
          color={coreColor}
          emissive={coreColor}
          emissiveIntensity={0.8}
          roughness={0.2}
        />
      </mesh>
      <Text position={[0, -0.85, 0]} fontSize={0.22} color="#A78BFA" anchorX="center" anchorY="top">
        D-S FUSION CORE
      </Text>
    </group>
  );
}

// Orbiting Policy Engine Node
function OrbitingPolicyEngine({ angle, state }) {
  const meshRef = useRef();
  const radius = 2.8;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  const stateColor = state === 'CRITICAL' ? '#F87171' : state === 'RESTRICTED' ? '#FBBF24' : '#34D399';

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.35;
    }
  });

  return (
    <group position={[x, 0.1, z]}>
      <mesh ref={meshRef}>
        <cylinderGeometry args={[0.5, 0.5, 0.22, 24]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive={stateColor}
          emissiveIntensity={0.7}
          roughness={0.3}
        />
      </mesh>
      <Text position={[0, -0.85, 0]} fontSize={0.22} color="#FFFFFF" anchorX="center" anchorY="top">
        POLICY ENGINE
      </Text>
    </group>
  );
}

// Shatter Spark Particles Generator for Denied Syscalls
function ShatterParticles({ active, position }) {
  const pointsRef = useRef();
  const particleCount = 50;

  const [particles] = useState(() => {
    const pos = new Float32Array(particleCount * 3);
    const vel = [];
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = position[0];
      pos[i * 3 + 1] = position[1];
      pos[i * 3 + 2] = position[2];
      vel.push({
        x: (Math.random() - 0.5) * 2.8,
        y: (Math.random() - 0.5) * 2.8,
        z: (Math.random() - 0.5) * 2.8,
      });
    }
    return { pos, vel };
  });

  useFrame((_, delta) => {
    if (pointsRef.current && active) {
      const positions = pointsRef.current.geometry.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] += particles.vel[i].x * delta;
        positions[i * 3 + 1] += particles.vel[i].y * delta;
        positions[i * 3 + 2] += particles.vel[i].z * delta;
      }
      pointsRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  if (!active) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[particles.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.07} color="#F87171" transparent opacity={0.9} />
    </points>
  );
}

// Light pulse traversing between nodes
function SyscallLightPulse({ packet, nodeAngles }) {
  const radius = 2.8;
  const [progress, setProgress] = useState(0);
  const isDeny = packet?.verdict === 'DENY';

  useFrame((_, delta) => {
    if (!packet) return;
    setProgress((prev) => (prev >= 1 ? 0 : prev + delta * 1.4));
  });

  const pulsePos = useMemo(() => {
    if (!packet) return [-10, -10, -10];

    const agentA = nodeAngles.agent;
    const monitorA = nodeAngles.monitor;

    if (progress < 0.45) {
      const t = progress / 0.45;
      const angle = THREE.MathUtils.lerp(agentA, monitorA, t);
      return [Math.cos(angle) * radius, 0.1, Math.sin(angle) * radius];
    } else if (progress < 0.55 && isDeny) {
      return [Math.cos(monitorA) * radius, 0.1, Math.sin(monitorA) * radius];
    } else {
      const t = (progress - 0.45) / 0.55;
      const startX = Math.cos(monitorA) * radius;
      const startZ = Math.sin(monitorA) * radius;
      return [
        THREE.MathUtils.lerp(startX, 0, t),
        0.1,
        THREE.MathUtils.lerp(startZ, 0, t),
      ];
    }
  }, [progress, packet, nodeAngles, isDeny]);

  const pulseColor = isDeny ? '#F87171' : '#34D399';

  return (
    <>
      <mesh position={pulsePos}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color={pulseColor}
          emissive={pulseColor}
          emissiveIntensity={2.2}
        />
      </mesh>

      {isDeny && progress > 0.45 && progress < 0.85 && (
        <ShatterParticles
          active={true}
          position={[Math.cos(nodeAngles.monitor) * radius, 0.1, Math.sin(nodeAngles.monitor) * radius]}
        />
      )}
    </>
  );
}

function OrbitalTrack() {
  return (
    <group position={[0, -0.05, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.76, 2.84, 64]} />
        <meshBasicMaterial color="#3DD6F5" transparent opacity={0.2} side={THREE.DoubleSide} />
      </mesh>
      <gridHelper args={[18, 24, '#3DD6F5', 'rgba(148, 180, 255, 0.05)']} position={[0, -1.3, 0]} />
    </group>
  );
}

// Slow Camera Orbit Drift
function SlowOrbitCamera() {
  useFrame((state) => {
    const t = state.clock.elapsedTime * 0.12;
    state.camera.position.x = Math.sin(t) * 0.5;
    state.camera.position.y = 2.6 + Math.cos(t * 0.6) * 0.2;
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function KernelCore3D() {
  const {
    pipelinePacket,
    trust,
    securityState,
    performanceMode,
    togglePerformanceMode,
    dispatchPipelinePacket,
  } = useStore();

  const nodeAngles = useMemo(() => ({
    agent: -Math.PI * 0.8,
    monitor: -Math.PI * 0.3,
    dsCore: Math.PI * 0.2,
    policy: Math.PI * 0.7,
  }), []);

  if (performanceMode) {
    return <KernelPipeline />;
  }

  return (
    <div className="kernel-core-3d-panel panel">
      <div className="core-3d-header">
        <div>
          <span className="eyebrow">KERNEL TELEMETRY TOPOLOGY</span>
          <h3 className="card-title">Kernel Core Reference Monitor (3D)</h3>
          <p className="card-subtitle">
            Live reference monitor 3D node topology mediating agent syscalls
          </p>
        </div>

        <div className="core-3d-controls">
          <button
            type="button"
            onClick={() => dispatchPipelinePacket('READ_FILE', '/workspace/input/cloudtrail_events.json', true)}
            className="pulse-test-btn mono"
            title="Simulate authorized syscall pulse"
          >
            <Play size={12} fill="currentColor" />
            <span>Test Allow</span>
          </button>

          <button
            type="button"
            onClick={() => dispatchPipelinePacket('WRITE_FILE', '/etc/shadow', false)}
            className="pulse-test-btn pulse-test-deny mono"
            title="Simulate denied unauthorized syscall pulse (Shatter)"
          >
            <Play size={12} fill="currentColor" />
            <span>Test Deny</span>
          </button>

          <button
            type="button"
            onClick={togglePerformanceMode}
            className="perf-mode-btn mono"
            title="Switch to 2D SVG circuit view"
          >
            2D SVG
          </button>
        </div>
      </div>

      <div className="core-3d-canvas-wrap">
        <Canvas camera={{ position: [0, 2.8, 5.4], fov: 46 }}>
          <ambientLight intensity={0.5} />
          <pointLight position={[6, 9, 6]} intensity={1.0} color="#3DD6F5" />
          <pointLight position={[-6, -4, -6]} intensity={0.4} color="#A78BFA" />

          <Suspense fallback={null}>
            <KernelHardwareNode isAllowedPulse={pipelinePacket?.verdict === 'ALLOW'} />
            <OrbitingAgentNode angle={nodeAngles.agent} />
            <OrbitingRefMonitorGate angle={nodeAngles.monitor} verdict={pipelinePacket?.verdict} />
            <OrbitingDsCore angle={nodeAngles.dsCore} trust={trust} />
            <OrbitingPolicyEngine angle={nodeAngles.policy} state={securityState} />
            <OrbitalTrack />
            <SyscallLightPulse packet={pipelinePacket} nodeAngles={nodeAngles} />
            <SlowOrbitCamera />
          </Suspense>

          <OrbitControls
            enablePan={false}
            enableZoom={false}
            maxPolarAngle={Math.PI / 2 + 0.15}
            minPolarAngle={Math.PI / 4}
          />
        </Canvas>

        {/* Legend Overlay Strip */}
        <div className="core-3d-legend-strip mono">
          <span className="legend-chip"><span className="chip-dot dot-cyan" /> Agent</span>
          <span className="legend-chip"><span className="chip-dot dot-allow" /> Ref Monitor Gate</span>
          <span className="legend-chip"><span className="chip-dot dot-core" /> Kernel Core</span>
          <span className="legend-chip"><span className="chip-dot dot-ds" /> D-S Fusion</span>
          <span className="legend-chip"><span className="chip-dot dot-policy" /> Policy State</span>
        </div>
      </div>
    </div>
  );
}
