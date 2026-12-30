import * as THREE from 'three';

import {
  capturedCount,
  createRandom,
  type Point,
  sweepAt,
} from '../lib/point-cloud';
import { inWindow, smooth } from '../lib/timeline';
import type { Labels } from './labels';
import { glass, PALETTE, segments, stroke, v } from './kit';

function addPoints(
  scene: THREE.Scene,
  cloud: readonly Point[],
  pointSize: number
) {
  const random = createRandom(41);
  const positions = new Float32Array(cloud.length * 3);
  const colors = new Float32Array(cloud.length * 3);
  const jitter = () => (random() - 0.5) * 0.02;
  for (const [i, [x, y, z]] of cloud.entries()) {
    positions.set([x + jitter(), y + jitter(), z + jitter()], i * 3);
    const k = 0.7 + random() * 0.3;
    const h = y / 3.6;
    colors.set(
      [k * (1 - 0.15 * h), k * (0.9 - 0.05 * h), k * (0.76 + 0.2 * h)],
      i * 3
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: pointSize,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  scene.add(new THREE.Points(geometry, material));
  return { geometry, material };
}

/** A dimension is up from `at` until the scan chapter ends. */
const dimensionOpacity = (at: number, p: number) =>
  smooth(at, at + 0.008, p) * (1 - smooth(0.326, 0.34, p));

const shownFrom = (at: number) => (p: number) => dimensionOpacity(at, p);

const between = (from: number) => (p: number) => inWindow(p, from, 0.34, 0.008);

function addDimensions(scene: THREE.Scene, labels: Labels) {
  const lines: { material: THREE.LineBasicMaterial; at: number }[] = [];
  const dimension = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    text: string,
    at: number,
    labelAt?: THREE.Vector3
  ) => {
    const material = stroke(PALETTE.cyan, 0);
    const direction = b.clone().sub(a).normalize();
    const tick = Math.abs(direction.y) > 0.9 ? v(0.15, 0, 0) : v(0, 0.15, 0);
    segments(
      scene,
      [
        a,
        b,
        a.clone().sub(tick),
        a.clone().add(tick),
        b.clone().sub(tick),
        b.clone().add(tick),
      ],
      material
    );
    lines.push({ material, at });
    labels.tag(
      text,
      labelAt ??
        a
          .clone()
          .add(b)
          .multiplyScalar(0.5)
          .add(v(0, 0.12, 0)),
      shownFrom(at)
    );
  };

  dimension(
    v(-8.8, 0.06, -7.8),
    v(8.8, 0.06, -7.8),
    'Room length 18.00 m',
    0.244
  );
  dimension(
    v(-8.8, 0.06, 5.8),
    v(-8.8, 0.06, -7.8),
    'Room width 14.00 m',
    0.25
  );
  dimension(
    v(8.8, 0.02, -7.8),
    v(8.8, 3.58, -7.8),
    'Ceiling height 3.60 m',
    0.255
  );
  dimension(
    v(-6, 0.9, -7.84),
    v(-4.8, 0.9, -7.84),
    'Window 1.20 × 1.50 m',
    0.262,
    v(-5.4, 2.65, -7.84)
  );
  const frame = stroke(PALETTE.cyan, 0);
  segments(
    scene,
    [
      v(-6, 0.9, -7.84),
      v(-6, 2.4, -7.84),
      v(-6, 2.4, -7.84),
      v(-4.8, 2.4, -7.84),
      v(-4.8, 2.4, -7.84),
      v(-4.8, 0.9, -7.84),
    ],
    frame
  );
  lines.push({ material: frame, at: 0.262 });
  dimension(
    v(8.84, 2.1, -4),
    v(8.84, 2.1, -3),
    'Door 1.00 × 2.10 m',
    0.267,
    v(8.84, 2.45, -3.5)
  );
  dimension(
    v(-4.5, 0.06, -2),
    v(4.59, 0.06, -2),
    'Column spacing 9.09 m',
    0.272
  );

  labels.tag('Column C2 · 450 × 450', v(-4.5, 3.25, -2), between(0.276));
  labels.tag('Column C3 · 450 × 450', v(4.59, 3.25, -2), between(0.278));
  labels.tag('Floor area 252.0 m²', v(0, 0.3, -5), between(0.284), 'w');
  labels.tag('Back wall 18.00 × 3.60 m', v(3, 3.1, -7.84), between(0.258), 'w');

  return lines;
}

/** Sequence 2: the point cloud, the sweep that reveals it, and dimensions. */
export function buildScan(
  scene: THREE.Scene,
  labels: Labels,
  cloud: readonly Point[],
  pointSize: number
) {
  const points = addPoints(scene, cloud, pointSize);

  const sweep = new THREE.Group();
  scene.add(sweep);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(17.8, 3.6),
    glass(PALETTE.cyan, {
      opacity: 0.16,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );
  plane.position.y = 1.8;
  sweep.add(plane);
  segments(
    sweep,
    [
      v(-8.9, 0.03, 0),
      v(8.9, 0.03, 0),
      v(-8.9, 3.57, 0),
      v(8.9, 3.57, 0),
      v(-8.88, 0, 0),
      v(-8.88, 3.6, 0),
      v(8.88, 0, 0),
      v(8.88, 3.6, 0),
    ],
    stroke(PALETTE.cyan)
  );

  const ringMaterial = stroke(PALETTE.cyan, 0);
  const ring = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      v(-8.86, 0, -7.86),
      v(8.86, 0, -7.86),
      v(8.86, 0, 5.86),
      v(-8.86, 0, 5.86),
    ]),
    ringMaterial
  );
  scene.add(ring);

  const dimensions = addDimensions(scene, labels);

  /** `hidden` is how far the BIM-only view has removed the captured points. */
  return (p: number, hidden: number) => {
    const { progress, z } = sweepAt(p);
    sweep.visible = progress > 0 && progress < 1;
    sweep.position.z = z;
    ringMaterial.opacity = inWindow(p, 0.21, 0.265, 0.004) * 0.9;
    ring.position.y = 0.05 + 3.5 * ((progress * 3) % 1);
    points.geometry.setDrawRange(0, capturedCount(cloud, p));
    points.material.opacity =
      inWindow(p, 0.208, 0.488, 0.01) * (1 - hidden) * 0.95;
    for (const { material, at } of dimensions) {
      material.opacity = dimensionOpacity(at, p);
    }
  };
}
