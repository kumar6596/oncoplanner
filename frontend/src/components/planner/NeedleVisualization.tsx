import { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import type { Needle } from '../../types';
import { useStore } from '../../stores/useStore';

interface Props {
  needle: Needle;
}

export function NeedleVisualization({ needle }: Props) {
  const activeNeedleId = useStore((s) => s.activeNeedleId);
  const setActiveNeedleId = useStore((s) => s.setActiveNeedleId);
  const isActive = activeNeedleId === needle.id;

  const hasCollision = needle.proximity.some((p) => p.is_collision);
  const hasWarning = needle.proximity.some((p) => !p.is_collision && p.distance_mm < 10);

  const needleColor = hasCollision ? '#ef4444' : hasWarning ? '#f97316' : needle.color;

  // Use preset diameter or default
  const radius = needle.diameter_mm ? Math.max(needle.diameter_mm / 2, 0.5) : 1;

  const { midpoint, length, quaternion } = useMemo(() => {
    const start = new THREE.Vector3(needle.entry.x, needle.entry.y, needle.entry.z);
    const end = new THREE.Vector3(needle.target.x, needle.target.y, needle.target.z);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const dir = end.clone().sub(start);
    const len = dir.length();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
    return { midpoint: mid, length: len, quaternion: quat };
  }, [needle.entry, needle.target]);

  return (
    <group onClick={() => setActiveNeedleId(needle.id)}>
      {/* Needle shaft */}
      <mesh position={[midpoint.x, midpoint.y, midpoint.z]} quaternion={quaternion}>
        <cylinderGeometry args={[radius, radius, length, 12]} />
        <meshStandardMaterial
          color={needleColor}
          emissive={needleColor}
          emissiveIntensity={isActive ? 0.6 : 0.2}
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>

      {/* Needle tip (cone) */}
      <mesh
        position={[needle.target.x, needle.target.y, needle.target.z]}
        quaternion={quaternion}
      >
        <coneGeometry args={[radius * 2, radius * 8, 12]} />
        <meshStandardMaterial
          color={needleColor}
          emissive={needleColor}
          emissiveIntensity={0.3}
          metalness={0.8}
          roughness={0.1}
        />
      </mesh>

      {/* Entry point marker (green) */}
      <mesh position={[needle.entry.x, needle.entry.y, needle.entry.z]}>
        <sphereGeometry args={[isActive ? 4 : 3, 16, 16]} />
        <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.5} />
      </mesh>

      {/* Target point marker (red) */}
      <mesh position={[needle.target.x, needle.target.y, needle.target.z]}>
        <sphereGeometry args={[isActive ? 4 : 3, 16, 16]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} />
      </mesh>

      {/* Selection glow */}
      {isActive && (
        <mesh position={[midpoint.x, midpoint.y, midpoint.z]} quaternion={quaternion}>
          <cylinderGeometry args={[radius * 3, radius * 3, length, 12, 1, true]} />
          <meshBasicMaterial color={needleColor} transparent opacity={0.1} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Label on hover/active */}
      {isActive && needle.presetName && (
        <Html position={[needle.entry.x, needle.entry.y + 8, needle.entry.z]} center>
          <div className="bg-gray-900/90 text-white text-xs px-2 py-0.5 rounded whitespace-nowrap border border-gray-700">
            {needle.presetName} {needle.gauge && `(${needle.gauge})`}
          </div>
        </Html>
      )}
    </group>
  );
}
