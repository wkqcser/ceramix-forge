import React, { useRef, forwardRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { CupModel } from './CupModel';
import { CupConfig, ExportFormat } from '../types';
import { exportModel } from '../lib/exporter';

interface CupCanvasProps {
  config: CupConfig;
  externalModelUrl?: string | null;
}

const GeneratedModel = ({ url }: { url: string }) => {
  const { scene } = useGLTF(url);

  const model = React.useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
    const scale = 140 / maxDimension;

    clone.position.sub(center);
    clone.scale.setScalar(scale);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    return clone;
  }, [scene]);

  return <primitive object={model} />;
};

export const CupCanvas = forwardRef<any, CupCanvasProps>(({ config, externalModelUrl }, ref) => {
  const groupRef = useRef<THREE.Group>(null);

  // Expose export function to parent
  React.useImperativeHandle(ref, () => ({
    exportCurrentModel: (format: ExportFormat) => {
      if (groupRef.current) {
        exportModel(groupRef.current, format);
      }
    }
  }));

  // Scale down the scene slightly so default 100mm height fits in view easily
  // Assuming 1 unit = 1mm, camera at distance ~300
  return (
    <div className="w-full h-full bg-neutral-100 rounded-lg overflow-hidden relative">
      <Canvas camera={{ position: [0, 100, 300], fov: 45 }} shadows>
        <color attach="background" args={['#fafafa']} />
        
        <ambientLight intensity={0.5} />
        <directionalLight 
          position={[100, 200, 100]} 
          intensity={1.5} 
          castShadow 
          shadow-mapSize-width={1024} 
          shadow-mapSize-height={1024} 
        />
        <pointLight position={[-100, -100, -100]} intensity={0.5} />

        <React.Suspense fallback={null}>
           <group ref={groupRef}>
             {externalModelUrl ? <GeneratedModel url={externalModelUrl} /> : <CupModel config={config} />}
           </group>
           <Environment preset="city" />
           <ContactShadows position={[0, -config.height / 2, 0]} opacity={0.4} scale={220} blur={2} far={220} />
        </React.Suspense>

        <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 1.5} minDistance={100} maxDistance={600} />
      </Canvas>
    </div>
  );
});
CupCanvas.displayName = 'CupCanvas';
