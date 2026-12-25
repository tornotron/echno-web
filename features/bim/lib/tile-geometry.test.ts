import { describe, expect, it } from 'bun:test';
import * as THREE from 'three';
import {
  computeBoundsTree,
  acceleratedRaycast,
  disposeBoundsTree,
} from 'three-mesh-bvh';
import {
  applyHighlight,
  frameFor,
  isYUp,
  localOriginOf,
  mergeTile,
  rawCentre,
  spanAt,
  toScene,
  toWorld,
  type WorldPoint,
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

/**
 * The same three elements as `tile()`, written the way worker 0.3.0 does:
 * positions relative to a local origin that travels in the asset extras.
 */
const ORIGIN: WorldPoint = [349_990.25, 1_199_990.5, -2];
function localTile() {
  const root = tile();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh)
      mesh.geometry.translate(-ORIGIN[0], -ORIGIN[1], -ORIGIN[2]);
  });
  return { root, asset: { version: '2.0', extras: { localOrigin: ORIGIN } } };
}

function spanBoxes(
  root: THREE.Object3D,
  frame: ReturnType<typeof frameFor>,
  origin?: THREE.Vector3
) {
  const merged = mergeTile(root, frame, origin);
  return Object.fromEntries(
    [...merged.elements].map(([id, [span]]) => [id, span.box])
  );
}

describe('local origin', () => {
  it('reads the origin from the asset extras; an old tile without one is at zero', () => {
    expect(
      localOriginOf({ extras: { localOrigin: ORIGIN } }).toArray()
    ).toEqual(ORIGIN);
    expect(localOriginOf({ generator: 'echno-bim-worker' }).toArray()).toEqual([
      0, 0, 0,
    ]);
    expect(localOriginOf(undefined).toArray()).toEqual([0, 0, 0]);
    expect(
      localOriginOf({ extras: { localOrigin: [1, 2] } }).toArray()
    ).toEqual([0, 0, 0]);
    expect(
      localOriginOf({ extras: { localOrigin: [1, 'x', 3] } }).toArray()
    ).toEqual([0, 0, 0]);
    expect(
      localOriginOf({ extras: { localOrigin: [1, Number.NaN, 3] } }).toArray()
    ).toEqual([0, 0, 0]);
  });

  it('places an old world-coordinate tile and a new local-origin tile at the same scene positions', () => {
    const old = tile();
    const fresh = localTile();
    const oldAsset = { version: '2.0' };
    // Either tile may be the first one loaded; the frame is a world position both ways.
    for (const frame of [
      frameFor(old, oldAsset),
      frameFor(fresh.root, fresh.asset),
    ]) {
      const a = spanBoxes(tile(), frame);
      const b = spanBoxes(localTile().root, frame, localOriginOf(fresh.asset));
      for (const id of [ID_A, ID_B, ID_C]) {
        expect(b[id].min.distanceTo(a[id].min)).toBeLessThan(1e-6);
        expect(b[id].max.distanceTo(a[id].max)).toBeLessThan(1e-6);
      }
    }
  });

  it('keeps the scene next to the origin for a new tile', () => {
    const { root, asset } = localTile();
    const merged = mergeTile(root, frameFor(root, asset), localOriginOf(asset));
    const box = new THREE.Box3();
    for (const mesh of merged.meshes) box.expandByObject(mesh);
    expect(
      Math.max(
        ...box.min.toArray().map((v) => Math.abs(v)),
        ...box.max.toArray().map((v) => Math.abs(v))
      )
    ).toBeLessThan(10);
  });

  it('gives back world coordinates to sub-millimetre precision at survey distance', () => {
    // An element corner that float32 cannot hold at world scale: 1.2e6 m has a 12.5 cm step.
    const corner: WorldPoint = [350_000.123, 1_200_000.456, 0.789];
    const origin: WorldPoint = [350_000, 1_200_000, 0];
    const make = (at: WorldPoint) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(
          new Float32Array([
            ...at,
            at[0] + 1,
            at[1],
            at[2],
            at[0],
            at[1] + 1,
            at[2],
          ]),
          3
        )
      );
      geometry.setIndex([0, 1, 2]);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
      mesh.name = ID_A;
      mesh.userData.globalId = ID_A;
      return new THREE.Group().add(mesh);
    };
    const error = (world: WorldPoint) =>
      Math.max(...world.map((v, i) => Math.abs(v - corner[i])));

    // New: local position plus the float64 origin.
    const fresh = make([
      corner[0] - origin[0],
      corner[1] - origin[1],
      corner[2] - origin[2],
    ]);
    const freshAsset = { extras: { localOrigin: origin } };
    const freshFrame = frameFor(fresh, freshAsset);
    const [a] = mergeTile(
      fresh,
      freshFrame,
      localOriginOf(freshAsset)
    ).elements.get(ID_A)!;
    const freshPos = a.mesh.geometry.getAttribute('position');
    const p = new THREE.Vector3().fromBufferAttribute(freshPos, 0);
    expect(error(toWorld(freshFrame, p))).toBeLessThan(1e-5);

    // Old: float32 world positions are already rounded by centimetres.
    const old = make(corner);
    const oldFrame = frameFor(old, {});
    const [b] = mergeTile(old, oldFrame).elements.get(ID_A)!;
    const q = new THREE.Vector3().fromBufferAttribute(
      b.mesh.geometry.getAttribute('position'),
      0
    );
    expect(error(toWorld(oldFrame, q))).toBeGreaterThan(0.01);
  });

  it('turns world into scene and back', () => {
    const { root, asset } = localTile();
    for (const zUp of [true, false]) {
      const frame = { ...frameFor(root, asset), zUp };
      const world: WorldPoint = [350_001.5, 1_200_003.25, 7.125];
      const back = toWorld(frame, toScene(frame, world));
      for (const [i, v] of back.entries()) expect(v).toBeCloseTo(world[i], 9);
    }
  });
});
