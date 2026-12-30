import * as THREE from 'three';

import { inWindow, smooth } from '../lib/timeline';
import { type Element, ROOM, type Size } from './building';
import type { Labels } from './labels';
import { edges, flat, glass, PALETTE, segments, solid, stroke, v } from './kit';

/** Sequence 3: the approved model laid over the capture, and the deviation. */
export function buildBim(scene: THREE.Scene, labels: Labels) {
  const group = new THREE.Group();
  scene.add(group);
  const line = stroke(PALETTE.cyan, 0);
  const fill = glass(PALETTE.cyan, { opacity: 0, side: THREE.DoubleSide });
  const design: Size[] = [
    ...ROOM.slice(0, 11),
    [0.45, 3.6, 0.45, -4.5, 0, -2],
    [0.45, 3.6, 0.45, 4.5, 0, -2],
    [18, 0.02, 14, 0, 0, -1],
    [18, 0.02, 14, 0, 3.58, -1],
  ];
  for (const [w, h, d, x, base, z] of design) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const outline = edges(group, geometry, line);
    outline.position.set(x, base + h / 2, z);
    const mesh = new THREE.Mesh(geometry, fill);
    mesh.position.copy(outline.position);
    group.add(mesh);
  }

  const deviation = stroke(PALETTE.orange, 0);
  edges(scene, new THREE.BoxGeometry(0.47, 3.62, 0.47), deviation).position.set(
    4.59,
    1.8,
    -2
  );
  const ringMaterial = glass(PALETTE.orange, {
    opacity: 0,
    side: THREE.DoubleSide,
  });
  flat(
    scene,
    new THREE.RingGeometry(0.5, 0.6, 40),
    ringMaterial,
    [4.59, 0.05, -2]
  );
  labels.tag(
    'C3 · +90 mm east of design',
    v(4.6, 3.3, -2),
    (p) => inWindow(p, 0.385, 0.478, 0.008),
    'o'
  );

  /** `design` is how strongly the model shows, 0 in the site capture view. */
  return (p: number, time: number, shown: number, visible: number) => {
    const aligned = smooth(0.345, 0.375, p);
    group.position.set(0, 0.8 * (1 - aligned), -1.4 * (1 - aligned));
    group.rotation.y = 0.07 * (1 - aligned);
    line.opacity = visible * shown;
    fill.opacity = visible * shown * 0.05;
    const dv = inWindow(p, 0.38, 0.478, 0.008);
    deviation.opacity = dv * (0.6 + 0.4 * Math.sin(time * 4));
    ringMaterial.opacity = dv * 0.8;
  };
}

/** Sequence 4 overlay, and the wireframe twin revealed at the end. */
export function buildProgress(
  scene: THREE.Scene,
  labels: Labels,
  built: readonly Element[],
  pending: readonly Size[],
  roomMaterial: THREE.Material
) {
  const overlay = new THREE.Group();
  const twin = new THREE.Group();
  scene.add(overlay, twin);
  const fill = {
    c: glass(PALETTE.cyan, { opacity: 0 }),
    p: glass(PALETTE.amber, { opacity: 0 }),
  };
  const line = {
    c: stroke(PALETTE.cyan, 0),
    p: stroke(PALETTE.amber, 0),
    n: stroke('#dfe7ec', 0),
  };
  const twinLine = stroke(PALETTE.cyan, 0);
  for (const { mesh, stage } of built) {
    if (mesh.material !== roomMaterial) {
      const shell = new THREE.Mesh(mesh.geometry, fill[stage]);
      shell.position.copy(mesh.position);
      shell.scale.setScalar(1.015);
      overlay.add(shell);
      edges(overlay, mesh.geometry, line[stage]).position.copy(mesh.position);
    }
    edges(twin, mesh.geometry, twinLine).position.copy(mesh.position);
  }
  const ghost = glass('#dfe7ec', { opacity: 0 });
  for (const [w, h, d, x, base, z] of pending) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const outline = edges(overlay, geometry, line.n);
    outline.position.set(x, base + h / 2, z);
    const mesh = new THREE.Mesh(geometry, ghost);
    mesh.position.copy(outline.position);
    overlay.add(mesh);
    edges(twin, geometry, twinLine).position.copy(outline.position);
  }

  labels.tag('Ground floor and level 1 · complete', v(-14, 3, 12.2), (p) =>
    inWindow(p, 0.55, 0.638)
  );
  labels.tag(
    'Level 2 frame · in progress',
    v(-8, 11.9, 12.2),
    (p) => inWindow(p, 0.555, 0.638),
    'a'
  );
  labels.tag(
    'Levels 3 to 5 · pending',
    v(4, 20.4, 12),
    (p) => inWindow(p, 0.56, 0.638),
    'w'
  );

  return (p: number, twinShown: number) => {
    const shown = inWindow(p, 0.525, 0.638, 0.015);
    fill.c.opacity = fill.p.opacity = shown * 0.32;
    line.c.opacity = line.p.opacity = shown;
    line.n.opacity = shown * 0.7;
    ghost.opacity = shown * 0.04;
    twinLine.opacity = twinShown * 0.85;
  };
}

/** Sequences 5 and 6: the inspection point and the NCR marker on C12. */
export function buildMarker(scene: THREE.Scene, labels: Labels) {
  labels.tag(
    'Inspection point · column C12',
    v(12.5, 3.5, 11.75),
    (p) => inWindow(p, 0.636, 0.69),
    'w'
  );
  const marker = new THREE.Group();
  marker.position.set(12.5, 1.45, 11.8);
  scene.add(marker);
  const dot = solid(PALETTE.orange, { transparent: true, opacity: 0 });
  marker.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), dot));
  const ringMaterial = glass(PALETTE.orange, {
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.23, 40),
    ringMaterial
  );
  marker.add(ring);
  const stem = stroke(PALETTE.orange, 0);
  segments(marker, [v(0, 0, 0), v(0, 1.2, 0)], stem);
  labels.tag(
    'NCR-0147 · honeycombing',
    v(12.5, 2.75, 11.8),
    (p) => inWindow(p, 0.79, 0.888, 0.008),
    'o'
  );
  labels.tag(
    'Photo evidence linked',
    v(13.3, 0.55, 11.8),
    (p) => inWindow(p, 0.8, 0.888, 0.008),
    'w'
  );

  return (p: number, pulse: number, eye: THREE.Vector3) => {
    const shown = inWindow(p, 0.782, 0.89, 0.008);
    dot.opacity = shown;
    stem.opacity = shown;
    ringMaterial.opacity = shown * (1 - pulse);
    ring.scale.setScalar(1 + pulse * 1.6);
    ring.lookAt(eye);
  };
}

const LAYERS = [
  { name: 'Approved BIM geometry', hex: PALETTE.cyan, y: 25, tone: '' },
  { name: 'Progress status', hex: PALETTE.amber, y: 29.5, tone: 'a' },
  { name: 'Inspection records', hex: '#ffffff', y: 34, tone: 'w' },
  { name: 'NCRs and actions', hex: PALETTE.orange, y: 38.5, tone: 'o' },
];

/** Plan positions where each layer drops a line to the building, and to what. */
const DROPS: readonly { at: number[][]; to: (y: number) => number }[] = [
  {
    at: [
      [-21, -12.5],
      [21, -12.5],
      [-21, 12.5],
      [21, 12.5],
    ],
    to: () => 20,
  },
  {
    at: [
      [-19, -11.5],
      [19, -11.5],
      [-19, 11.5],
      [19, 11.5],
    ],
    to: (y) => y - 4.5,
  },
  {
    at: [
      [12.5, 11.5],
      [-6, -11.5],
      [-12.5, 0],
      [6, 11.5],
    ],
    to: (y) => y - 4.5,
  },
  { at: [[12.5, 11.5]], to: () => 1.5 },
];

/** Sequence 7: the four data layers over the building. */
export function buildLayers(scene: THREE.Scene, labels: Labels) {
  const group = new THREE.Group();
  scene.add(group);
  const materials = LAYERS.map(({ name, hex, y, tone }, i) => {
    const fill = glass(hex, { opacity: 0, side: THREE.DoubleSide });
    const line = stroke(hex, 0);
    flat(group, new THREE.PlaneGeometry(42, 25), fill, [0, y, 0]);
    const outline = edges(group, new THREE.PlaneGeometry(42, 25), line);
    outline.rotation.x = -Math.PI / 2;
    outline.position.y = y;
    const { at, to } = DROPS[i];
    segments(
      group,
      at.flatMap(([x, z]) => [v(x, y, z), v(x, to(y), z)]),
      line
    );
    labels.tag(
      name,
      v(21, y + 0.4, 12.5),
      (p) =>
        smooth(0.935 + i * 0.007, 0.95 + i * 0.007, p) *
        (1 - smooth(0.958, 0.966, p)),
      tone
    );
    return { fill, line };
  });

  return (p: number) => {
    for (const [i, { fill, line }] of materials.entries()) {
      const shown = smooth(0.932 + i * 0.007, 0.948 + i * 0.007, p);
      fill.opacity = shown * 0.09;
      line.opacity = shown * 0.85;
    }
    group.position.y = (1 - smooth(0.93, 0.96, p)) * -6;
  };
}
