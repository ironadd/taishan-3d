import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake only static, single-material geometry after collision sampling. Light
// nodes keep their original parents. Group by area to retain frustum culling.
export function batchArchitecture(root) {
  const areas = new Map();
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh || Array.isArray(mesh.material)) return;
    const transform = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    const p = new THREE.Vector3().setFromMatrixPosition(transform);
    const key = [Math.round(p.x / 36), Math.round(p.z / 36), mesh.material.id,
      !!mesh.geometry.index, mesh.castShadow, mesh.receiveShadow].join('/');
    if (!areas.has(key)) areas.set(key, []);
    areas.get(key).push({ mesh, transform });
  });
  for (const entries of areas.values()) {
    if (entries.length < 2) continue;
    const source = entries[0].mesh;
    const parts = entries.map(({ mesh, transform }) => mesh.geometry.clone().applyMatrix4(transform));
    const geometry = mergeGeometries(parts);
    if (!geometry) continue;
    const merged = new THREE.Mesh(geometry, source.material);
    merged.receiveShadow = source.receiveShadow;
    merged.castShadow = source.castShadow;
    root.add(merged);
    for (const { mesh } of entries) mesh.removeFromParent();
  }
}
