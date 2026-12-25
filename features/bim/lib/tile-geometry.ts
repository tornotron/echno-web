/**
 * Turns one worker tile (a glTF scene with one node and mesh per element)
 * into a handful of merged meshes, one per material, ready to render.
 *
 * Why this exists:
 *
 * - **Draw calls.** A storey tile carries thousands of element meshes, and
 *   three issues one draw call per mesh. Merging by material brings a tile
 *   down to one call per colour, which is what keeps orbit, pan and zoom at
 *   frame rate on a laptop GPU.
 * - **Up axis.** The worker writes IFC world coordinates, which are Z-up,
 *   while three (and glTF) are Y-up. Left alone the building lies on its
 *   side and the camera orbits about the wrong axis. Tiles that declare
 *   `asset.extras.upAxis = "Y"` are taken as already converted.
 * - **Large coordinates.** Georeferenced models sit hundreds of kilometres
 *   from the origin. Vertices are re-expressed relative to a shared origin
 *   (computed in double precision) so the GPU's float32 maths does not make
 *   the model shake as the camera moves.
 * - **Local origin.** Since worker 0.3.0 tile positions are relative to a
 *   per-model local origin, written in double precision as
 *   `asset.extras.localOrigin` (and as `localOrigin` in model-meta.json), so
 *   the float32 positions are not rounded at world scale. Older tiles have
 *   none and are world coordinates, so a missing origin reads as zero. The
 *   frame's origin is a world position, which lets old and new tiles share a
 *   scene and lets `toWorld` give back world coordinates for measurement.
 *
 * Each element keeps its contiguous index range inside its merged mesh, so a
 * raycast hit (face index) resolves back to its GlobalId, and selection can
 * highlight just that range through geometry groups.
 */

import * as THREE from 'three';

/**
 * How world coordinates map to the scene: subtract `origin`, then turn Z-up
 * into Y-up. `origin` is the world position (in the tile's own axes, metres)
 * of the scene origin.
 */
export interface TileFrame {
  origin: THREE.Vector3;
  zUp: boolean;
}

/** A world position in metres, in the tile's own axes, kept as doubles. */
export type WorldPoint = [number, number, number];

/**
 * A tile's local origin: the world position its positions are relative to,
 * from `asset.extras.localOrigin`. Tiles written before the worker recorded
 * one are in world coordinates, so absent (or malformed) means zero. It is
 * added in scene space, after any node transform; the worker writes none.
 */
export function localOriginOf(asset: unknown): THREE.Vector3 {
  const value = (asset as { extras?: { localOrigin?: unknown } } | undefined)
    ?.extras?.localOrigin;
  if (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((v) => typeof v === 'number' && Number.isFinite(v))
  ) {
    return new THREE.Vector3(value[0], value[1], value[2]);
  }
  return new THREE.Vector3();
}

/**
 * The frame for the first tile of a scene: its raw centre moved onto its
 * local origin, so the frame origin is a world position every later tile
 * (old or new, any local origin) can be placed against.
 */
export function frameFor(root: THREE.Object3D, asset: unknown): TileFrame {
  return {
    origin: rawCentre(root).add(localOriginOf(asset)),
    zUp: !isYUp(asset),
  };
}

/** Scene coordinates back to world coordinates, in double precision. */
export function toWorld(
  frame: TileFrame,
  point: { x: number; y: number; z: number }
): WorldPoint {
  const { origin, zUp } = frame;
  const [x, y, z] = zUp
    ? [point.x, -point.z, point.y]
    : [point.x, point.y, point.z];
  return [x + origin.x, y + origin.y, z + origin.z];
}

/** World coordinates to scene coordinates; the inverse of `toWorld`. */
export function toScene(frame: TileFrame, world: WorldPoint): THREE.Vector3 {
  const { origin, zUp } = frame;
  const x = world[0] - origin.x;
  const y = world[1] - origin.y;
  const z = world[2] - origin.z;
  return zUp ? new THREE.Vector3(x, z, -y) : new THREE.Vector3(x, y, z);
}

/** One element's slice of a merged mesh. `start`/`count` are in index units (3 per triangle). */
export interface ElementSpan {
  globalId: string;
  mesh: THREE.Mesh;
  start: number;
  count: number;
  box: THREE.Box3;
}

export interface MergedTile {
  meshes: THREE.Mesh[];
  /** Every span in the tile, per GlobalId. */
  elements: Map<string, ElementSpan[]>;
}

/** Spans of a merged mesh sorted by `start`, for face-index lookups. */
export const SPANS = Symbol('echno.bim.spans');

type SpannedMesh = THREE.Mesh & { [SPANS]?: ElementSpan[] };

export function globalIdOf(object: THREE.Object3D | null): string | undefined {
  let current: THREE.Object3D | null = object;
  while (current) {
    const fromExtras = current.userData?.globalId;
    if (typeof fromExtras === 'string' && fromExtras) return fromExtras;
    if (current.name && current.name.length === 22) return current.name;
    current = current.parent;
  }
  return undefined;
}

/** Whether a glTF asset says its coordinates are already Y-up. */
export function isYUp(asset: unknown): boolean {
  const extras = (asset as { extras?: { upAxis?: unknown } } | undefined)
    ?.extras;
  return (
    typeof extras?.upAxis === 'string' && extras.upAxis.toUpperCase() === 'Y'
  );
}

function meshesOf(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry?.getAttribute('position')) out.push(mesh);
  });
  return out;
}

/**
 * The centre of a tile's raw (file) coordinates, rounded to the metre. Used
 * once, for the first tile, as the origin every later tile shares, so tiles
 * stay aligned with each other.
 */
export function rawCentre(root: THREE.Object3D): THREE.Vector3 {
  const box = new THREE.Box3();
  const point = new THREE.Vector3();
  for (const mesh of meshesOf(root)) {
    const position = mesh.geometry.getAttribute('position');
    const identity = isIdentity(mesh.matrixWorld);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      if (!identity) point.applyMatrix4(mesh.matrixWorld);
      box.expandByPoint(point);
    }
  }
  if (box.isEmpty()) return new THREE.Vector3();
  const centre = box.getCenter(new THREE.Vector3());
  return centre.set(
    Math.round(centre.x),
    Math.round(centre.y),
    Math.round(centre.z)
  );
}

function isIdentity(m: THREE.Matrix4): boolean {
  const e = m.elements;
  for (let i = 0; i < 16; i++) {
    if (e[i] !== (i % 5 === 0 ? 1 : 0)) return false;
  }
  return true;
}

/**
 * Merges a tile's element meshes into one mesh per material. The source
 * geometries are disposed; the materials are reused by the merged meshes.
 * `localOrigin` is the tile's own (see `localOriginOf`); zero for a tile in
 * world coordinates.
 */
export function mergeTile(
  root: THREE.Object3D,
  frame: TileFrame,
  localOrigin: THREE.Vector3 = new THREE.Vector3()
): MergedTile {
  const byMaterial = new Map<
    THREE.Material,
    { mesh: THREE.Mesh; globalId: string }[]
  >();
  for (const mesh of meshesOf(root)) {
    const globalId = globalIdOf(mesh);
    if (!globalId || Array.isArray(mesh.material)) continue;
    const list = byMaterial.get(mesh.material) ?? [];
    list.push({ mesh, globalId });
    byMaterial.set(mesh.material, list);
  }

  const { zUp } = frame;
  // Tile coordinates to scene: add the tile's local origin and subtract the
  // frame's, both world positions. Taking the difference first, in doubles,
  // cancels the large world offset before any vertex is touched.
  const shift = localOrigin.clone().sub(frame.origin);
  const meshes: THREE.Mesh[] = [];
  const elements = new Map<string, ElementSpan[]>();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();

  for (const [material, parts] of byMaterial) {
    let vertexTotal = 0;
    let indexTotal = 0;
    const withNormals = parts.every(
      ({ mesh }) => !!mesh.geometry.getAttribute('normal')
    );
    for (const { mesh } of parts) {
      const position = mesh.geometry.getAttribute('position');
      vertexTotal += position.count;
      indexTotal += mesh.geometry.index
        ? mesh.geometry.index.count
        : position.count;
    }
    const positions = new Float32Array(vertexTotal * 3);
    const normals = withNormals ? new Float32Array(vertexTotal * 3) : undefined;
    const indices =
      vertexTotal > 65_535
        ? new Uint32Array(indexTotal)
        : new Uint16Array(indexTotal);
    const merged = new THREE.Mesh(new THREE.BufferGeometry(), material);
    const spans: ElementSpan[] = [];
    let vertexOffset = 0;
    let indexOffset = 0;

    for (const { mesh, globalId } of parts) {
      const geometry = mesh.geometry;
      const position = geometry.getAttribute('position');
      const normal = geometry.getAttribute('normal');
      const identity = isIdentity(mesh.matrixWorld);
      if (!identity) normalMatrix.getNormalMatrix(mesh.matrixWorld);
      const box = new THREE.Box3();
      for (let i = 0; i < position.count; i++) {
        // Doubles all the way: the large world offset cancels here, before
        // anything is narrowed back to float32.
        p.fromBufferAttribute(position, i);
        if (!identity) p.applyMatrix4(mesh.matrixWorld);
        p.add(shift);
        if (zUp) p.set(p.x, p.z, -p.y);
        box.expandByPoint(p);
        const o = (vertexOffset + i) * 3;
        positions[o] = p.x;
        positions[o + 1] = p.y;
        positions[o + 2] = p.z;
        if (normals && normal) {
          n.fromBufferAttribute(normal, i);
          if (!identity) n.applyMatrix3(normalMatrix).normalize();
          if (zUp) n.set(n.x, n.z, -n.y);
          normals[o] = n.x;
          normals[o + 1] = n.y;
          normals[o + 2] = n.z;
        }
      }
      const index = geometry.index;
      const count = index ? index.count : position.count;
      for (let i = 0; i < count; i++) {
        indices[indexOffset + i] = vertexOffset + (index ? index.getX(i) : i);
      }
      const span: ElementSpan = {
        globalId,
        mesh: merged,
        start: indexOffset,
        count,
        box,
      };
      spans.push(span);
      const list = elements.get(globalId) ?? [];
      list.push(span);
      elements.set(globalId, list);
      vertexOffset += position.count;
      indexOffset += count;
      geometry.dispose();
    }

    const geometry = merged.geometry;
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    if (normals)
      geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    merged.name = `${(material as THREE.Material).name || 'material'}`;
    (merged as SpannedMesh)[SPANS] = spans;
    meshes.push(merged);
  }

  return { meshes, elements };
}

/** The span a raycast face index falls in, or `undefined`. */
export function spanAt(
  mesh: THREE.Object3D,
  faceIndex: number | undefined | null
): ElementSpan | undefined {
  const spans = (mesh as SpannedMesh)[SPANS];
  if (!spans || faceIndex == null) return undefined;
  const at = faceIndex * 3;
  let lo = 0;
  let hi = spans.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const span = spans[mid];
    if (at < span.start) hi = mid - 1;
    else if (at >= span.start + span.count) lo = mid + 1;
    else return span;
  }
  return undefined;
}

/**
 * Splits a merged mesh's draw into groups so only the highlighted spans use
 * the second material. With no highlighted spans the mesh goes back to one
 * material and one draw call.
 */
export function applyHighlight(
  mesh: THREE.Mesh,
  base: THREE.Material,
  highlight: THREE.Material,
  spans: ElementSpan[]
): void {
  const geometry = mesh.geometry;
  geometry.clearGroups();
  if (spans.length === 0) {
    mesh.material = base;
    return;
  }
  const total = geometry.index
    ? geometry.index.count
    : geometry.getAttribute('position').count;
  const sorted = spans.toSorted((a, b) => a.start - b.start);
  let cursor = 0;
  for (const span of sorted) {
    if (span.start > cursor) geometry.addGroup(cursor, span.start - cursor, 0);
    geometry.addGroup(span.start, span.count, 1);
    cursor = span.start + span.count;
  }
  if (cursor < total) geometry.addGroup(cursor, total - cursor, 0);
  mesh.material = [base, highlight];
}
