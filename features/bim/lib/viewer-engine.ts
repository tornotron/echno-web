/**
 * The three.js / That Open Components side of the BIM viewer.
 *
 * Loaded only through a dynamic import from the viewer shell, so three, the
 * components library and its web-ifc dependency stay out of the main chunk.
 * The engine knows nothing about React or the backend: it takes presigned
 * tile urls, adds the meshes to one world per storey, raycasts a click to the
 * GlobalId the worker wrote on every node, and frames an element on request.
 *
 * Tiles are the worker's glTF 2.0 binaries: one node and mesh per element,
 * the GlobalId as the node name and as `extras.globalId` (which GLTFLoader
 * surfaces on `userData`), positions in IFC coordinates (Z-up), relative to
 * the tile's `asset.extras.localOrigin` when it has one (worker 0.3.0 on) and
 * world coordinates otherwise. The
 * worker does not Draco-compress yet, so no decoder is registered; add a
 * DRACOLoader (and its wasm under `public/`) when it does.
 *
 * What keeps navigation smooth and predictable:
 *
 * - Each tile is merged into one mesh per material (see `tile-geometry.ts`),
 *   turned Y-up and moved next to the origin, so a storey costs a few draw
 *   calls instead of one per element and the building stands upright.
 * - Frames are rendered on demand: only while the camera moves (including
 *   its damping), while something is dragged, or after the scene changed.
 * - The orbit pivot follows what the user grabbed. On pointer down and on
 *   every wheel step the target is moved along the view axis to the depth of
 *   the surface under the cursor, so rotation turns about the model, panning
 *   tracks the cursor, and zoom slows down as it reaches the surface instead
 *   of drifting off into empty space. The view direction is unchanged, so
 *   the re-anchoring itself never moves the picture.
 * - Near and far planes and the zoom limits follow the camera distance and
 *   the model size.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as OBC from '@thatopen/components';
import {
  applyHighlight,
  frameFor,
  localOriginOf,
  mergeTile,
  spanAt,
  toWorld,
  type ElementSpan,
  type TileFrame,
  type WorldPoint,
} from './tile-geometry';

export interface ViewerEngine {
  /** Fetches a tile and adds it to the scene under `key`. Idempotent per key. */
  loadTile(key: string, url: string): Promise<void>;
  /** Removes a tile's meshes from the scene and frees their geometry, materials and textures. */
  unloadTile(key: string): void;
  /** Which tiles are currently loaded. */
  loadedTiles(): string[];
  /** Show or hide a loaded tile without unloading it. */
  setTileVisible(key: string, visible: boolean): void;
  /** Called with the GlobalId under a click, or `undefined` for empty space. */
  onPick(handler: (globalId: string | undefined) => void): () => void;
  /** Highlights one element (or clears the highlight) and optionally frames it. */
  select(globalId: string | undefined, frame?: boolean): boolean;
  /** Frames every loaded tile. */
  fitAll(): void;
  /**
   * A scene point (a raycast hit, a span's box corner) in world coordinates,
   * metres, double precision; `undefined` before the first tile loads.
   */
  toWorld(point: { x: number; y: number; z: number }): WorldPoint | undefined;
  /** Adds a section plane at the last click, or clears them all. */
  toggleSectionPlane(): void;
  clearSectionPlanes(): void;
  dispose(): void;
}

export type CreateViewerEngine = (container: HTMLElement) => ViewerEngine;

const HIGHLIGHT = new THREE.MeshLambertMaterial({
  color: '#f59e0b',
  emissive: '#7c2d12',
  emissiveIntensity: 0.35,
  // Worker tiles carry no normals; flat shading derives them per face.
  flatShading: true,
  side: THREE.DoubleSide,
});

/**
 * three-mesh-bvh, which the components library installs on three's
 * prototypes at start-up: a bounds tree per geometry and first-hit raycasts.
 */
type BvhGeometry = THREE.BufferGeometry & {
  computeBoundsTree?: (options?: { indirect?: boolean }) => void;
  disposeBoundsTree?: () => void;
};
type BvhRaycaster = THREE.Raycaster & { firstHitOnly?: boolean };

/** Closest the camera may get to the point it orbits, in metres. */
const MIN_DISTANCE = 0.1;

interface Tile {
  group: THREE.Group;
  meshes: THREE.Mesh[];
  /** The material each merged mesh was built with, restored when its highlight clears. */
  base: Map<THREE.Mesh, THREE.Material>;
  elements: Map<string, ElementSpan[]>;
}

/**
 * Frees a material and every texture it references. The highlight material
 * is shared across selections and must outlive any one tile, so it is
 * skipped.
 */
function disposeMaterial(material: THREE.Material): void {
  if (material === HIGHLIGHT) return;
  for (const value of Object.values(material)) {
    if (value instanceof THREE.Texture) value.dispose();
  }
  material.dispose();
}

export function createViewerEngine(container: HTMLElement): ViewerEngine {
  const components = new OBC.Components();
  const worlds = components.get(OBC.Worlds);
  const world = worlds.create<
    OBC.SimpleScene,
    OBC.OrthoPerspectiveCamera,
    OBC.SimpleRenderer
  >();
  world.scene = new OBC.SimpleScene(components);
  world.renderer = new OBC.SimpleRenderer(components, container);
  world.camera = new OBC.OrthoPerspectiveCamera(components);
  components.init();
  world.scene.setup();
  world.scene.three.background = null;

  const renderer = world.renderer;
  const canvas = renderer.three.domElement;
  const camera = world.camera;
  const controls = camera.controls;

  // Render on demand. The component loop still ticks every animation frame,
  // but a frame is only drawn when something asked for it.
  renderer.mode = OBC.RendererMode.MANUAL;
  const requestRender = () => {
    renderer.needsUpdate = true;
  };

  controls.smoothTime = 0.12;
  controls.draggingSmoothTime = 0.06;
  controls.dollyToCursor = true;
  controls.infinityDolly = false;
  controls.minDistance = MIN_DISTANCE;
  controls.maxDistance = 1000;
  controls.dollySpeed = 0.6;

  const clipper = components.get(OBC.Clipper);
  clipper.enabled = true;

  const loader = new GLTFLoader();
  const tiles = new Map<string, Tile>();
  const pickHandlers = new Set<(globalId: string | undefined) => void>();
  let frame: TileFrame | undefined;
  let selected: string | undefined;
  let lastPointerDown: { x: number; y: number; at: number } | undefined;
  let lastHit: { point: THREE.Vector3; normal: THREE.Vector3 } | undefined;
  const modelSphere = new THREE.Sphere(new THREE.Vector3(), 0);

  const raycaster: BvhRaycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const tmp = new THREE.Vector3();
  const viewDir = new THREE.Vector3();

  function visibleMeshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const tile of tiles.values()) {
      if (tile.group.visible) out.push(...tile.meshes);
    }
    return out;
  }

  function cast(
    clientX: number,
    clientY: number
  ): THREE.Intersection | undefined {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return undefined;
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera.three);
    const planes =
      renderer.three.clippingPlanes.length > 0
        ? renderer.three.clippingPlanes
        : renderer.clippingPlanes;
    // With no section plane the nearest hit is the answer, and the BVH can
    // stop at it; with one, hits behind the cut are needed too.
    raycaster.firstHitOnly = planes.length === 0;
    const hits = raycaster.intersectObjects(visibleMeshes(), false);
    // Skip what a section plane has cut away.
    return hits.find((hit) =>
      planes.every((plane) => plane.distanceToPoint(hit.point) >= 0)
    );
  }

  /**
   * Moves the orbit target along the current view axis to the depth of
   * `point`. Camera position and direction stay as they are, so nothing on
   * screen moves; only the pivot (and the pan and zoom scale tied to it) does.
   */
  function anchorAt(point: THREE.Vector3) {
    controls.getPosition(tmp);
    camera.three.getWorldDirection(viewDir);
    const depth = point.clone().sub(tmp).dot(viewDir);
    if (!(depth > MIN_DISTANCE)) return;
    const target = tmp.addScaledVector(viewDir, depth);
    void controls.setTarget(target.x, target.y, target.z, false);
  }

  function updateModelSphere() {
    const box = new THREE.Box3();
    for (const tile of tiles.values()) box.expandByObject(tile.group);
    if (box.isEmpty()) {
      modelSphere.set(new THREE.Vector3(), 0);
      return;
    }
    box.getBoundingSphere(modelSphere);
    controls.maxDistance = Math.max(50, modelSphere.radius * 12);
  }

  /** Keeps depth precision where the camera is looking: tight near plane up close, far plane past the model. */
  function updateClipRange() {
    const cam = camera.three;
    if (!(cam instanceof THREE.PerspectiveCamera)) return;
    const distance = controls.distance;
    const near = THREE.MathUtils.clamp(distance / 200, 0.01, 1);
    controls.getPosition(tmp);
    const toModel = tmp.distanceTo(modelSphere.center) + modelSphere.radius;
    const far = Math.max(100, toModel * 1.5, distance * 4);
    if (
      Math.abs(cam.near - near) > near * 0.05 ||
      Math.abs(cam.far - far) > far * 0.05
    ) {
      cam.near = near;
      cam.far = far;
      cam.updateProjectionMatrix();
    }
  }

  const onControlsUpdate = () => {
    updateClipRange();
    requestRender();
  };
  controls.addEventListener('update', onControlsUpdate);
  renderer.onResize.add(requestRender);
  camera.onAspectUpdated.add(requestRender);
  clipper.onAfterCreate.add(requestRender);
  clipper.onAfterDelete.add(requestRender);

  function fit(box: THREE.Box3) {
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    sphere.radius = Math.max(sphere.radius, 0.5);
    void controls.fitToSphere(sphere, true);
    requestRender();
  }

  function selectedSpans(tile: Tile, mesh: THREE.Mesh): ElementSpan[] {
    if (!selected) return [];
    return (tile.elements.get(selected) ?? []).filter(
      (span) => span.mesh === mesh
    );
  }

  function repaintHighlight(tile: Tile) {
    for (const mesh of tile.meshes) {
      const base = tile.base.get(mesh);
      if (base)
        applyHighlight(mesh, base, HIGHLIGHT, selectedSpans(tile, mesh));
    }
  }

  /** Applies the active section planes to a mesh loaded after they were made. */
  function clip(mesh: THREE.Mesh) {
    const planes = renderer.clippingPlanes;
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    for (const material of materials) material.clippingPlanes = planes;
  }

  // Capture phase on the container: runs before camera-controls sees the
  // event on the canvas, so the pivot is in place when the drag or dolly starts.
  const onPointerDown = (event: PointerEvent) => {
    lastPointerDown = { x: event.clientX, y: event.clientY, at: Date.now() };
    const hit = cast(event.clientX, event.clientY);
    if (hit) {
      const normal = hit.face
        ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
        : new THREE.Vector3(0, 1, 0);
      // Materials are double sided, so the face may be wound away from the
      // camera; the section plane should face the side that was clicked.
      if (normal.dot(raycaster.ray.direction) > 0) normal.negate();
      lastHit = { point: hit.point.clone(), normal };
      anchorAt(hit.point);
    }
  };
  const onWheel = (event: WheelEvent) => {
    const hit = cast(event.clientX, event.clientY);
    if (hit) anchorAt(hit.point);
    // Zooming toward empty space would carry the pivot off the model, so
    // over the background the zoom heads for the current pivot instead.
    controls.dollyToCursor = !!hit;
  };
  const onPointerMove = (event: PointerEvent) => {
    // Dragging a section plane moves geometry without moving the camera.
    if (event.buttons !== 0) requestRender();
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!lastPointerDown) return;
    const moved =
      Math.abs(event.clientX - lastPointerDown.x) > 4 ||
      Math.abs(event.clientY - lastPointerDown.y) > 4;
    const slow = Date.now() - lastPointerDown.at > 400;
    lastPointerDown = undefined;
    requestRender();
    if (moved || slow || event.button !== 0) return;
    const hit = cast(event.clientX, event.clientY);
    const globalId = hit
      ? spanAt(hit.object, hit.faceIndex)?.globalId
      : undefined;
    for (const handler of pickHandlers) handler(globalId);
  };
  container.addEventListener('pointerdown', onPointerDown, { capture: true });
  container.addEventListener('wheel', onWheel, {
    capture: true,
    passive: true,
  });
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);

  const engine: ViewerEngine = {
    async loadTile(key, url) {
      if (tiles.has(key)) return;
      const gltf = await loader.loadAsync(url);
      if (tiles.has(key)) return;
      // Every tile shares the first tile's frame, a world position, so
      // storeys line up whatever local origin each tile was written with.
      frame ??= frameFor(gltf.scene, gltf.asset);
      const merged = mergeTile(gltf.scene, frame, localOriginOf(gltf.asset));
      const group = new THREE.Group();
      group.name = key;
      const base = new Map<THREE.Mesh, THREE.Material>();
      for (const mesh of merged.meshes) {
        base.set(mesh, mesh.material as THREE.Material);
        // Indirect keeps the index order, which the element spans rely on.
        (mesh.geometry as BvhGeometry).computeBoundsTree?.({ indirect: true });
        group.add(mesh);
        world.meshes.add(mesh);
        clip(mesh);
      }
      const tile: Tile = {
        group,
        meshes: merged.meshes,
        base,
        elements: merged.elements,
      };
      tiles.set(key, tile);
      if (selected && tile.elements.has(selected)) repaintHighlight(tile);
      world.scene.three.add(group);
      updateModelSphere();
      if (tiles.size === 1) fit(new THREE.Box3().setFromObject(group));
      requestRender();
    },

    unloadTile(key) {
      const tile = tiles.get(key);
      if (!tile) return;
      for (const mesh of tile.meshes) {
        world.meshes.delete(mesh);
        (mesh.geometry as BvhGeometry).disposeBoundsTree?.();
        mesh.geometry.dispose();
        const material = tile.base.get(mesh);
        if (material) disposeMaterial(material);
      }
      world.scene.three.remove(tile.group);
      tiles.delete(key);
      // With nothing loaded, the next tile (often another model, on another
      // site) gets a frame of its own instead of being placed, and rounded,
      // kilometres away from this one.
      if (tiles.size === 0) {
        frame = undefined;
        lastHit = undefined;
      }
      updateModelSphere();
      requestRender();
    },

    loadedTiles: () => [...tiles.keys()],

    setTileVisible(key, visible) {
      const tile = tiles.get(key);
      if (tile) {
        tile.group.visible = visible;
        requestRender();
      }
    },

    onPick(handler) {
      pickHandlers.add(handler);
      return () => pickHandlers.delete(handler);
    },

    select(globalId, frameIt = false) {
      const previous = selected;
      selected = globalId;
      for (const tile of tiles.values()) {
        if (
          (previous && tile.elements.has(previous)) ||
          (globalId && tile.elements.has(globalId))
        ) {
          repaintHighlight(tile);
        }
      }
      requestRender();
      if (!globalId) return false;
      const box = new THREE.Box3();
      let found = false;
      for (const tile of tiles.values()) {
        for (const span of tile.elements.get(globalId) ?? []) {
          box.union(span.box);
          found = true;
        }
      }
      if (frameIt && found) fit(box);
      return found;
    },

    fitAll() {
      const box = new THREE.Box3();
      for (const tile of tiles.values()) box.expandByObject(tile.group);
      fit(box);
    },

    toWorld(point) {
      return frame ? toWorld(frame, point) : undefined;
    },

    toggleSectionPlane() {
      if (clipper.list.size > 0) {
        clipper.deleteAll();
        requestRender();
        return;
      }
      if (!lastHit) return;
      // The plane faces back toward the camera, so the clicked side is cut
      // away and the section through the element shows.
      clipper.createFromNormalAndCoplanarPoint(
        world,
        lastHit.normal.clone().negate(),
        lastHit.point
      );
      requestRender();
    },

    clearSectionPlanes() {
      clipper.deleteAll();
      requestRender();
    },

    dispose() {
      container.removeEventListener('pointerdown', onPointerDown, {
        capture: true,
      });
      container.removeEventListener('wheel', onWheel, { capture: true });
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('update', onControlsUpdate);
      for (const key of tiles.keys()) engine.unloadTile(key);
      pickHandlers.clear();
      components.dispose();
    },
  };

  return engine;
}
