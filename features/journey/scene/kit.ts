import * as THREE from 'three';

export const PALETTE = {
  cyan: '#3ee0ff',
  orange: '#ff6b3d',
  amber: '#f2b134',
  crane: '#dcae38',
};

export const v = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z);

/**
 * The colours of this scene were authored for output without colour
 * management. Declaring them as already linear, with a linear output colour
 * space on the renderer, puts the same values on screen without touching the
 * global `ColorManagement` flag that other three views rely on.
 */
export const color = (hex: string) =>
  new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

export const lambert = (
  hex: string,
  options: THREE.MeshLambertMaterialParameters = {}
) => new THREE.MeshLambertMaterial({ color: color(hex), ...options });

export const solid = (
  hex: string,
  options: THREE.MeshBasicMaterialParameters = {}
) => new THREE.MeshBasicMaterial({ color: color(hex), ...options });

export const glass = (
  hex: string,
  options: THREE.MeshBasicMaterialParameters = {}
) => solid(hex, { transparent: true, depthWrite: false, ...options });

export const stroke = (hex: string, opacity = 1) =>
  new THREE.LineBasicMaterial({
    color: color(hex),
    transparent: true,
    opacity,
  });

export function box(
  parent: THREE.Object3D,
  [w, h, d]: readonly [number, number, number],
  material: THREE.Material | THREE.Material[],
  [x, base, z]: readonly [number, number, number]
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, base + h / 2, z);
  parent.add(mesh);
  return mesh;
}

export function segments(
  parent: THREE.Object3D,
  points: THREE.Vector3[],
  material: THREE.Material
) {
  const line = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    material
  );
  parent.add(line);
  return line;
}

export function edges(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material
) {
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    material
  );
  parent.add(line);
  return line;
}

export function flat(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  [x, y, z]: readonly [number, number, number]
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Frees every GPU resource reachable from the scene. */
export function disposeScene(scene: THREE.Scene) {
  const materials = new Set<THREE.Material>();
  scene.traverse((object) => {
    const { geometry, material } = object as Partial<THREE.Mesh>;
    geometry?.dispose();
    if (Array.isArray(material)) {
      for (const entry of material) materials.add(entry);
    } else if (material) {
      materials.add(material);
    }
  });
  for (const material of materials) {
    (material as THREE.MeshLambertMaterial).map?.dispose();
    material.dispose();
  }
  scene.clear();
}
