import { useMemo } from 'react';
import * as THREE from 'three';
import { useStore } from '../../stores/useStore';

/**
 * Procedural demo anatomy model with improved rendering.
 * Represents simplified pelvic anatomy for brachytherapy planning.
 */
export function DemoModel() {
  const structures = useStore((s) => s.structures);
  const modelSource = useStore((s) => s.modelSource);

  if (modelSource !== 'builtin') return null;

  return (
    <group>
      {/* Body/Skin — multiple layers for depth effect */}
      {structures.find((s) => s.name === 'skin')?.visible && (
        <group>
          {/* Outer skin */}
          <mesh position={[0, 0, 0]} scale={[80, 60, 70]}>
            <sphereGeometry args={[1, 48, 48]} />
            <meshPhysicalMaterial
              color="#e8b89d"
              transparent
              opacity={0.12}
              roughness={0.8}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {/* Subcutaneous layer */}
          <mesh position={[0, 0, 0]} scale={[75, 56, 66]}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshPhysicalMaterial
              color="#d4956b"
              transparent
              opacity={0.08}
              roughness={0.6}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          {/* Muscle layer */}
          <mesh position={[0, 0, 0]} scale={[68, 50, 60]}>
            <sphereGeometry args={[1, 32, 32]} />
            <meshPhysicalMaterial
              color="#c0392b"
              transparent
              opacity={0.06}
              roughness={0.5}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Tumor — glowing, irregular */}
      {structures.find((s) => s.name === 'tumor')?.visible && (
        <group position={[5, -10, 0]}>
          <mesh>
            <sphereGeometry args={[15, 24, 24]} />
            <meshPhysicalMaterial
              color="#dc2626"
              transparent
              opacity={0.75}
              roughness={0.2}
              emissive="#dc2626"
              emissiveIntensity={0.2}
              clearcoat={0.3}
            />
          </mesh>
          {/* Tumor margin glow */}
          <mesh>
            <sphereGeometry args={[18, 16, 16]} />
            <meshBasicMaterial
              color="#ef4444"
              transparent
              opacity={0.08}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Bladder — more anatomical shape */}
      {structures.find((s) => s.name === 'bladder')?.visible && (
        <group position={[0, 10, 25]}>
          <mesh scale={[1, 0.85, 1]}>
            <sphereGeometry args={[20, 32, 32]} />
            <meshPhysicalMaterial
              color="#2563eb"
              transparent
              opacity={0.45}
              roughness={0.3}
              clearcoat={0.5}
              clearcoatRoughness={0.1}
            />
          </mesh>
          {/* Bladder wall */}
          <mesh scale={[1.05, 0.9, 1.05]}>
            <sphereGeometry args={[20, 24, 24]} />
            <meshPhysicalMaterial
              color="#1d4ed8"
              transparent
              opacity={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Rectum — cylindrical with better shape */}
      {structures.find((s) => s.name === 'rectum')?.visible && (
        <group position={[0, -10, -25]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[10, 12, 50, 32]} />
            <meshPhysicalMaterial
              color="#d97706"
              transparent
              opacity={0.5}
              roughness={0.4}
              clearcoat={0.3}
            />
          </mesh>
          {/* Rectal wall */}
          <mesh>
            <cylinderGeometry args={[11, 13, 52, 24]} />
            <meshPhysicalMaterial
              color="#b45309"
              transparent
              opacity={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Pelvic bone hints */}
      <mesh position={[-40, -20, 0]} rotation={[0, 0, 0.3]}>
        <boxGeometry args={[8, 60, 30]} />
        <meshPhysicalMaterial color="#f5f0e1" transparent opacity={0.15} roughness={0.9} />
      </mesh>
      <mesh position={[40, -20, 0]} rotation={[0, 0, -0.3]}>
        <boxGeometry args={[8, 60, 30]} />
        <meshPhysicalMaterial color="#f5f0e1" transparent opacity={0.15} roughness={0.9} />
      </mesh>

      <axesHelper args={[100]} />
    </group>
  );
}
