import * as THREE from 'three';
import { STLExporter } from 'three-stdlib';
import { OBJExporter } from 'three-stdlib';
import { GLTFExporter } from 'three-stdlib';
import { downloadBlob } from './utils';
import { ExportFormat } from '../types';

export const exportModel = (mesh: THREE.Mesh | THREE.Group, format: ExportFormat, filename = 'custom_cup') => {
  if (!mesh) return;

  if (format === 'stl') {
    const exporter = new STLExporter();
    const result = exporter.parse(mesh);
    const blob = new Blob([result], { type: 'text/plain' });
    downloadBlob(blob, `${filename}.stl`);
  } else if (format === 'obj') {
    const exporter = new OBJExporter();
    const result = exporter.parse(mesh);
    const blob = new Blob([result], { type: 'text/plain' });
    downloadBlob(blob, `${filename}.obj`);
  } else if (format === 'gltf') {
    const exporter = new GLTFExporter();
    exporter.parse(
      mesh,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'application/octet-stream' });
          downloadBlob(blob, `${filename}.glb`);
        } else {
          const output = JSON.stringify(result, null, 2);
          const blob = new Blob([output], { type: 'text/plain' });
          downloadBlob(blob, `${filename}.gltf`);
        }
      },
      (error) => {
        console.error('An error happened during GLTF export:', error);
      },
      { binary: true } // Export as GLB for simplicity
    );
  }
};

