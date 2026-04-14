import { useCallback } from 'react';
import * as THREE from 'three';
import { useStore } from '../../stores/useStore';

let nextNeedleId = 1;

const NEEDLE_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

export function ClickHandler() {
  const pendingEntry = useStore((s) => s.pendingEntry);
  const setPendingEntry = useStore((s) => s.setPendingEntry);
  const addNeedle = useStore((s) => s.addNeedle);
  const needles = useStore((s) => s.needles);

  const handleClick = useCallback(
    (event: THREE.Event & { point: THREE.Vector3 }) => {
      const point = {
        x: event.point.x,
        y: event.point.y,
        z: event.point.z,
      };

      if (!pendingEntry) {
        // First click: set entry point
        setPendingEntry(point);
      } else {
        // Second click: set target and create needle
        const entry = pendingEntry;
        const target = point;
        const dx = target.x - entry.x;
        const dy = target.y - entry.y;
        const dz = target.z - entry.z;
        const depth = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const angle = depth > 0
          ? Math.acos(Math.abs(dz) / depth) * (180 / Math.PI)
          : 0;

        const color = NEEDLE_COLORS[needles.length % NEEDLE_COLORS.length];

        addNeedle({
          id: `needle-${nextNeedleId++}`,
          entry,
          target,
          depth_mm: Math.round(depth * 10) / 10,
          angle_deg: Math.round(angle * 10) / 10,
          proximity: [],
          color,
        });
      }
    },
    [pendingEntry, setPendingEntry, addNeedle, needles.length]
  );

  return (
    <mesh
      visible={false}
      position={[0, 0, 0]}
      onClick={handleClick}
    >
      <sphereGeometry args={[1000, 32, 32]} />
      <meshBasicMaterial side={THREE.BackSide} />
    </mesh>
  );
}
