import { describe, expect, it } from 'bun:test';
import * as THREE from 'three';
import {
  computeBoundsTree,
  acceleratedRaycast,
  disposeBoundsTree,
} from 'three-mesh-bvh';
import {
  applyHighlight,
  isYUp,
  mergeTile,
  rawCentre,
  spanAt,
} from './tile-geometry';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const ID_A = 'AAAAAAAAAAAAAAAAAAAAAA';
const ID_B = 'BBBBBBBBBBBBBBBBBBBBBB';
const ID_C = 'CCCCCCCCCCCCCCCCCCCCCC';

/** A worker-style element: a box in IFC (Z-up) world coordinates, GlobalId as the node name. */
function element(
  id: string,
  material: THREE.Material,
  centre: [number, number, number],
  size = 1
) {
  const geometry = new THREE.BoxGeometry(size, size, size);
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  geometry.translate(...centre);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.userData.globalId = id;
  return mesh;
}

/** Three georeferenced elements: two share a material, one stands 10 m higher (IFC Z). */
function tile() {
  const grey = new THREE.MeshStandardMaterial({ name: 'grey' });
  const glass = new THREE.MeshStandardMaterial({ name: 'glass' });
  const root = new THREE.Group();
  root.add(element(ID_A, grey, [350_000, 1_200_000, 0]));
  root.add(element(ID_B, grey, [350_004, 1_200_000, 0]));
  root.add(element(ID_C, glass, [350_000, 1_200_000, 10]));
  return root;
}

describe('mergeTile', () => {
  it('merges one mesh per material and keeps each element as a span', () => {
    const root = tile();
    const merged = mergeTile(root, { origin: rawCentre(root), zUp: true });
    expect(merged.meshes).toHaveLength(2);
    expect([...merged.elements.keys()].toSorted()).toEqual([ID_A, ID_B, ID_C]);
    const [a] = merged.elements.get(ID_A)!;
    const [b] = merged.elements.get(ID_B)!;
    expect(a.mesh).toBe(b.mesh);
    expect(a.count).toBe(36);
    expect(b.start).toBe(36);
  });

  it('stands the building up and brings it next to the origin', () => {
    const root = tile();
    const merged = mergeTile(root, { origin: rawCentre(root), zUp: true });
    const box = new THREE.Box3();
    for (const mesh of merged.meshes) box.expandByObject(mesh);
    const size = box.getSize(new THREE.Vector3());
    // IFC Z (11 m of elevation) becomes three's Y.
    expect(size.y).toBeCloseTo(11, 4);
    expect(size.z).toBeCloseTo(1, 4);
    expect(Math.max(Math.abs(box.min.x), Math.abs(box.max.x))).toBeLessThan(10);
    // The higher element is above the others in Y.
    const [c] = merged.elements.get(ID_C)!;
    const [a] = merged.elements.get(ID_A)!;
    expect(c.box.min.y).toBeGreaterThan(a.box.max.y);
  });

  it('leaves Y-up tiles unrotated', () => {
    const root = tile();
    const merged = mergeTile(root, { origin: rawCentre(root), zUp: false });
    const box = new THREE.Box3();
    for (const mesh of merged.meshes) box.expandByObject(mesh);
    expect(box.getSize(new THREE.Vector3()).z).toBeCloseTo(11, 4);
  });

  it('resolves a raycast through the BVH back to the GlobalId', () => {
    const root = tile();
    const merged = mergeTile(root, { origin: rawCentre(root), zUp: true });
    for (const mesh of merged.meshes)
      mesh.geometry.computeBoundsTree({ indirect: true });
    const [b] = merged.elements.get(ID_B)!;
    const centre = b.box.getCenter(new THREE.Vector3());
    const raycaster = new THREE.Raycaster(
      new THREE.Vector3(centre.x, 50, centre.z),
      new THREE.Vector3(0, -1, 0)
    );
    raycaster.firstHitOnly = true;
    const [hit] = raycaster.intersectObjects(merged.meshes, false);
    expect(hit).toBeDefined();
    expect(spanAt(hit.object, hit.faceIndex)?.globalId).toBe(ID_B);
  });
});

describe('applyHighlight', () => {
  it('splits only the highlighted span onto the second material and restores one draw', () => {
    const root = tile();
    const merged = mergeTile(root, { origin: rawCentre(root), zUp: true });
    const [b] = merged.elements.get(ID_B)!;
    const mesh = b.mesh;
    const base = mesh.material as THREE.Material;
    const highlight = new THREE.MeshBasicMaterial();
    applyHighlight(mesh, base, highlight, [b]);
    expect(mesh.material).toEqual([base, highlight]);
    expect(mesh.geometry.groups).toEqual([
      { start: 0, count: 36, materialIndex: 0 },
      { start: 36, count: 36, materialIndex: 1 },
    ]);
    applyHighlight(mesh, base, highlight, []);
    expect(mesh.material).toBe(base);
    expect(mesh.geometry.groups).toHaveLength(0);
  });
});

describe('isYUp', () => {
  it('reads the asset extras', () => {
    expect(isYUp({ extras: { upAxis: 'Y' } })).toBe(true);
    expect(isYUp({ generator: 'echno-bim-worker' })).toBe(false);
    expect(isYUp(undefined)).toBe(false);
  });
});
