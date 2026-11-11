import React, { useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../../context/StoreContext';
import { formatMass } from '../../utils/math';
import BeliefTriangle from './BeliefTriangle';
import './BeliefSpace3D.css';

/**
 * Maps Dempster-Shafer masses (m_T, m_U, m_Theta) to 3D Cartesian coordinates.
 * Larger simplex triangle vertices in 3D:
 * Top (Theta): [0, 1.6, 0]
 * Bottom-Left (Trust): [-1.7, -1.15, 0]
 * Bottom-Right (Suspicion): [1.7, -1.15, 0]
 */
function getSimplexCoords3D(mT, mU, mTheta) {
  const top = new THREE.Vector3(0, 1.6, 0);
  const left = new THREE.Vector3(-1.7, -1.15, 0);
  const right = new THREE.Vector3(1.7, -1.15, 0);

  const total = (mT + mU + mTheta) || 1;
  const normT = (mT || 0) / total;
  const normU = (mU || 0) / total;
  const normTheta = (mTheta ?? 1) / total;

  return new THREE.Vector3()
    .addScaledVector(left, normT)
    .addScaledVector(right, normU)
    .addScaledVector(top, normTheta);
}

// 3D Simplex Frame with Luminous Vertices
function SimplexTriangleWire() {
  const trianglePoints = useMemo(() => [
    [-1.7, -1.15, 0],
    [1.7, -1.15, 0],
    [0, 1.6, 0],
    [-1.7, -1.15, 0],
  ], []);

  return (
    <group>
      <Line
        points={trianglePoints}
        color="#3DD6F5"
        lineWidth={2}
        transparent
        opacity={0.45}
      />
      {/* Vertices Spheres */}
      <mesh position={[-1.7, -1.15, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#34D399" />
      </mesh>
      <mesh position={[1.7, -1.15, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#F87171" />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color="#A78BFA" />
      </mesh>

      {/* Axis Labels (Crisp and readable) */}
      <Text position={[-1.7, -1.45, 0]} fontSize={0.22} color="#34D399" anchorX="center">
        m(T) Trust [1,0,0]
      </Text>
      <Text position={[1.7, -1.45, 0]} fontSize={0.22} color="#F87171" anchorX="center">
        m(U) Suspicion [0,1,0]
      </Text>
      <Text position={[0, 1.85, 0]} fontSize={0.22} color="#A78BFA" anchorX="center">
        m(Θ) Uncertainty [0,0,1]
      </Text>
    </group>
  );
}

// Agent Comet with Fading Trail
function AgentComet({ trust, history }) {
  const cometRef = useRef();
  const shockRingRef = useRef();

  const currentPos = useMemo(() => {
    return getSimplexCoords3D(trust.m_T, trust.m_U, trust.m_Theta);
  }, [trust.m_T, trust.m_U, trust.m_Theta]);

  const trailPoints = useMemo(() => {
    const pts = (history || []).slice(-45);
    if (pts.length < 2) return [];
    return pts.map((p) => {
      const v = getSimplexCoords3D(Number(p.m_T || 0), Number(p.m_U || 0), Number(p.m_Theta ?? 1));
      return [v.x, v.y, v.z];
    });
  }, [history]);

  useFrame((state, delta) => {
    if (cometRef.current) {
      cometRef.current.position.lerp(currentPos, 0.15);
    }
    if (shockRingRef.current) {
      shockRingRef.current.rotation.z += delta * 1.6;
      const kScale = 1 + (trust.conflict_K || 0) * 2;
      shockRingRef.current.scale.set(kScale, kScale, 1);
    }
  });

  return (
    <group>
      {/* Comet Trail Line */}
      {trailPoints.length > 1 && (
        <Line
          points={trailPoints}
          color="#3DD6F5"
          lineWidth={2}
          transparent
          opacity={0.6}
        />
      )}

      {/* Current State Comet Head */}
      <group ref={cometRef} position={[currentPos.x, currentPos.y, currentPos.z]}>
        <mesh>
          <sphereGeometry args={[0.11, 20, 20]} />
          <meshStandardMaterial
            color="#3DD6F5"
            emissive="#3DD6F5"
            emissiveIntensity={2.0}
          />
        </mesh>

        {/* Conflict K Shockwave Ring */}
        {(trust.conflict_K || 0) > 0.05 && (
          <mesh ref={shockRingRef}>
            <ringGeometry args={[0.14, 0.20, 28]} />
            <meshBasicMaterial
              color="#FBBF24"
              transparent
              opacity={Math.min(0.9, (trust.conflict_K || 0) * 1.6)}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>
    </group>
  );
}

export default function BeliefSpace3D() {
  const {
    trust,
    trustHistory,
    performanceMode,
    togglePerformanceMode,
  } = useStore();

  if (performanceMode) {
    return <BeliefTriangle />;
  }

  return (
    <div className="belief-space-panel panel">
      <div className="belief-header">
        <div>
          <span className="eyebrow">DEMPSTER-SHAFER GEOMETRY</span>
          <h3 className="card-title">Belief Simplex (3D Comet)</h3>
          <p className="card-subtitle">
            Barycentric trajectory of evidence masses across trust, suspicion, and uncertainty
          </p>
        </div>

        <button
          type="button"
          onClick={togglePerformanceMode}
          className="perf-mode-btn mono"
          title="Switch to 2D SVG simplex"
        >
          2D SVG
        </button>
      </div>

      <div className="belief-canvas-wrap">
        <Canvas camera={{ position: [0, 0, 4.2], fov: 46 }}>
          <ambientLight intensity={0.6} />
          <pointLight position={[5, 6, 5]} intensity={0.9} color="#3DD6F5" />

          <Suspense fallback={null}>
            <SimplexTriangleWire />
            <AgentComet trust={trust} history={trustHistory} />
          </Suspense>

          <OrbitControls
            enablePan={false}
            enableZoom={false}
            maxPolarAngle={Math.PI / 2 + 0.15}
            minPolarAngle={Math.PI / 4}
          />
        </Canvas>

        {/* Live Coordinate Overlay */}
        <div className="belief-stats-overlay mono">
          <span className="coord-chip text-allow" title="m(T) Trust mass">
            m(T): {formatMass(trust.m_T)}
          </span>
          <span className="coord-chip text-deny" title="m(U) Suspicion mass">
            m(U): {formatMass(trust.m_U)}
          </span>
          <span className="coord-chip text-unknown" title="m(Θ) Uncertainty mass">
            m(Θ): {formatMass(trust.m_Theta)}
          </span>
        </div>
      </div>
    </div>
  );
}
