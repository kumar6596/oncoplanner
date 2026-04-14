import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, GizmoHelper, GizmoViewport, Grid, ContactShadows } from '@react-three/drei';
import { useStore } from '../../stores/useStore';
import { DemoModel } from './DemoModel';
import { StructureMesh } from './StructureMesh';
import { NeedleVisualization } from '../planner/NeedleVisualization';
import { ClickHandler } from '../planner/ClickHandler';

export function AnatomyViewer() {
  const structures = useStore((s) => s.structures);
  const needles = useStore((s) => s.needles);
  const activeTool = useStore((s) => s.activeTool);
  const pendingEntry = useStore((s) => s.pendingEntry);
  const modelSource = useStore((s) => s.modelSource);

  return (
    <div className="w-full h-full bg-gray-900 overflow-hidden">
      <Canvas
        camera={{ position: [0, 150, 250], fov: 45, near: 0.1, far: 5000 }}
        gl={{ antialias: true, toneMapping: 3 }}
      >
        {/* Improved lighting for medical visualization */}
        <ambientLight intensity={0.5} color="#e8e8ff" />
        <directionalLight position={[150, 200, 100]} intensity={1.0} color="#ffffff" castShadow />
        <directionalLight position={[-100, 100, -50]} intensity={0.4} color="#a0c0ff" />
        <directionalLight position={[0, -100, 100]} intensity={0.2} color="#ffd0a0" />
        <hemisphereLight color="#b0d0ff" groundColor="#2a1a0a" intensity={0.3} />

        {/* Background gradient feel */}
        <fog attach="fog" args={['#111827', 300, 800]} />

        {/* Demo model (procedural shapes) */}
        <DemoModel />

        {/* Loaded glTF anatomy meshes (from DICOM or imported) */}
        <Suspense fallback={null}>
          {modelSource !== 'builtin' &&
            structures
              .filter((s) => s.visible && s.meshUrl)
              .map((structure) => (
                <StructureMesh key={structure.name} structure={structure} />
              ))}
        </Suspense>

        {/* Needle visualizations */}
        {needles.map((needle) => (
          <NeedleVisualization key={needle.id} needle={needle} />
        ))}

        {/* Pending entry point marker */}
        {pendingEntry && (
          <group position={[pendingEntry.x, pendingEntry.y, pendingEntry.z]}>
            <mesh>
              <sphereGeometry args={[3, 16, 16]} />
              <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.5} />
            </mesh>
            {/* Pulsing ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[5, 6, 32]} />
              <meshBasicMaterial color="#3b82f6" transparent opacity={0.4} side={2} />
            </mesh>
          </group>
        )}

        {/* Click handler for needle placement */}
        {activeTool === 'needle' && <ClickHandler />}

        {/* Ground grid */}
        <Grid
          args={[500, 500]}
          cellSize={10}
          cellColor="#1a2332"
          sectionSize={50}
          sectionColor="#283848"
          fadeDistance={350}
          position={[0, -100, 0]}
        />

        {/* Contact shadows for depth perception */}
        <ContactShadows
          position={[0, -99, 0]}
          opacity={0.3}
          scale={300}
          blur={2}
          far={200}
        />

        <OrbitControls
          makeDefault
          enablePan={true}
          enableRotate={true}
          enableZoom={true}
          minDistance={50}
          maxDistance={600}
        />

        <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
          <GizmoViewport labelColor="white" axisHeadScale={1} />
        </GizmoHelper>
      </Canvas>
    </div>
  );
}
