import { useEffect, useRef } from 'react';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import type { Structure } from '../../types';

interface Props {
  structure: Structure;
}

export function StructureMesh({ structure }: Props) {
  const meshRef = useRef<THREE.Group>(null);

  // Try loading the mesh - for built-in models, use the meshUrl directly
  const gltf = useLoader(GLTFLoader, structure.meshUrl);

  useEffect(() => {
    if (gltf && meshRef.current) {
      // Apply color and transparency to all meshes in the model
      meshRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material = new THREE.MeshPhysicalMaterial({
            color: structure.color,
            transparent: true,
            opacity: structure.name === 'skin' ? 0.2 : 0.7,
            roughness: 0.4,
            metalness: 0.0,
            side: THREE.DoubleSide,
            depthWrite: structure.name !== 'skin',
          });
        }
      });
    }
  }, [gltf, structure.color, structure.name]);

  return <primitive ref={meshRef} object={gltf.scene.clone()} />;
}
