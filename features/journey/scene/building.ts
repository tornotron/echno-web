import * as THREE from 'three';

import { createRandom } from '../lib/point-cloud';
import { box, flat, lambert, segments, stroke, v } from './kit';

export type Size = readonly [number, number, number, number, number, number];
export type Stage = 'c' | 'p';

export interface Element {
  mesh: THREE.Mesh;
  stage: Stage;
}

/** The scanned room (ground floor, x -9..9, z -8..6, 3.6 high) and corridor. */
export const ROOM: readonly Size[] = [
  [3, 3.6, 0.2, -7.5, 0, -8],
  [13.8, 3.6, 0.2, 2.1, 0, -8],
  [1.2, 0.9, 0.2, -5.4, 0, -8],
  [1.2, 1.2, 0.2, -5.4, 2.4, -8],
  [0.2, 3.6, 14, -9, 0, -1],
  [0.2, 3.6, 4, 9, 0, -6],
  [0.2, 3.6, 9, 9, 0, 1.5],
  [0.2, 1.5, 1, 9, 2.1, -3.5],
  [7.8, 3.6, 0.2, -5.1, 0, 6],
  [7.8, 3.6, 0.2, 5.1, 0, 6],
  [2.4, 1.2, 0.2, 0, 2.4, 6],
  [0.2, 3.6, 5.3, -1.6, 0, 8.75],
  [0.2, 3.6, 5.3, 1.6, 0, 8.75],
];

const COLUMNS = [
  [-19, -11.5],
  [-12.5, -11.5],
  [-6, -11.5],
  [6, -11.5],
  [12.5, -11.5],
  [19, -11.5],
  [-19, 11.5],
  [-12.5, 11.5],
  [-6, 11.5],
  [6, 11.5],
  [12.5, 11.5],
  [19, 11.5],
  [-19, 0],
  [19, 0],
  [-12.5, 0],
  [12.5, 0],
  [-4.5, -2],
  [4.5, -2],
];

/** Concrete face with the honeycombed patch that the inspection finds. */
function defectTexture() {
  const random = createRandom(31);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = '#a19e95';
  context.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 1400; i++) {
    const tone = Math.trunc(135 + random() * 45);
    context.fillStyle = `rgba(${tone},${tone - 3},${tone - 9},.35)`;
    context.fillRect(random() * 128, random() * 256, 2, 2);
  }
  context.fillStyle = 'rgba(70,68,62,.25)';
  for (const y of [64, 128, 192]) context.fillRect(0, y, 128, 1);
  for (let i = 0; i < 170; i++) {
    const angle = random() * 6.283;
    const radius = random() ** 0.7 * 26;
    context.fillStyle = `rgba(52,49,44,${0.3 + random() * 0.4})`;
    context.beginPath();
    context.arc(
      64 + Math.cos(angle) * radius * 1.15,
      150 + Math.sin(angle) * radius * 0.8,
      1.3 + random() * 3.2,
      0,
      6.283
    );
    context.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

function addScaffold(scene: THREE.Scene) {
  const points: THREE.Vector3[] = [];
  const faces = [20.6, 21.8];
  for (let z = -11; z <= 11.01; z += 2.2) {
    for (const x of faces) points.push(v(x, 0, z), v(x, 12.5, z));
  }
  for (let y = 2; y <= 12.5; y += 2) {
    for (const x of faces) points.push(v(x, y, -11), v(x, y, 11));
  }
  for (let z = -11; z < 11; z += 2.2) {
    points.push(
      v(20.6, 0, z),
      v(20.6, 2, z + 2.2),
      v(21.8, 2, z),
      v(21.8, 4, z + 2.2)
    );
  }
  segments(scene, points, stroke('#8b949b', 0.85));
  const plank = lambert('#7c6a52');
  for (let y = 4; y <= 12; y += 4) {
    box(scene, [1.3, 0.06, 22], plank, [21.2, y, 0]);
  }
}

export function buildBuilding(scene: THREE.Scene) {
  const concrete = lambert('#9d9a92', { transparent: true });
  const slab = lambert('#8a8882', { transparent: true });
  const blockwork = lambert('#a48e77', { transparent: true });
  const room = lambert('#b5b1a8', { transparent: true });
  const texture = defectTexture();
  const defect = lambert('#ffffff', { map: texture, transparent: true });
  const inspected = [concrete, concrete, concrete, concrete, defect, concrete];

  const built: Element[] = [];
  const pending: Size[] = [];
  const add = (
    [w, h, d, x, base, z]: Size,
    material: THREE.Material | THREE.Material[],
    stage: Stage
  ) => {
    const mesh = box(scene, [w, h, d], material, [x, base, z]);
    built.push({ mesh, stage });
    return mesh;
  };

  flat(
    scene,
    new THREE.PlaneGeometry(40, 23.4),
    lambert('#6b6860'),
    [0, 0.02, 0]
  );

  const rebar: THREE.Vector3[] = [];
  for (let level = 0; level < 5; level++) {
    const base = level * 4;
    for (const [x, z] of COLUMNS) {
      const stage =
        level < 2 ? 'c' : level === 2 && x <= 6 ? 'p' : ('n' as const);
      if (stage === 'n') {
        pending.push([0.45, 3.6, 0.45, x, base, z]);
        continue;
      }
      // Column C3 is built 90 mm east of the design position.
      const offset = level === 0 && x === 4.5 && z === -2;
      const isInspected = level === 0 && x === 12.5 && z === 11.5;
      add(
        [0.45, 3.6, 0.45, offset ? 4.59 : x, base, z],
        isInspected ? inspected : concrete,
        stage
      );
      if (stage === 'p') {
        for (const [a, b] of [
          [-0.14, -0.14],
          [0.14, -0.14],
          [-0.14, 0.14],
          [0.14, 0.14],
        ]) {
          rebar.push(v(x + a, base + 3.6, z + b), v(x + a, base + 4.7, z + b));
        }
      }
    }
  }
  segments(scene, rebar, stroke('#7a5a44'));

  for (let level = 1; level <= 5; level++) {
    const base = level * 4 - 0.4;
    if (level <= 2) add([40.6, 0.4, 23.6, 0, base, 0], slab, 'c');
    else if (level === 3) {
      add([20.3, 0.4, 23.6, -10.15, base, 0], slab, 'p');
      pending.push([20.3, 0.4, 23.6, 10.15, base, 0]);
    } else pending.push([40.6, 0.4, 23.6, 0, base, 0]);
  }
  add([38, 3.6, 0.2, 0, 0, -11.5], blockwork, 'c');
  add([0.2, 3.6, 23, -19, 0, 0], blockwork, 'c');
  add([0.2, 3.6, 23, 19, 0, 0], blockwork, 'c');
  add([10, 3.6, 0.2, -14, 0, 11.5], blockwork, 'c');
  add([19, 3.6, 0.2, -9.5, 4, -11.5], blockwork, 'c');
  add([19, 1.6, 0.2, 9.5, 4, -11.5], blockwork, 'p');
  pending.push([19, 2, 0.2, 9.5, 5.6, -11.5]);
  add([0.2, 3.6, 23, -19, 4, 0], blockwork, 'c');
  pending.push([38, 3.6, 0.2, 0, 8, -11.5], [0.2, 3.6, 23, -19, 8, 0]);
  for (const size of ROOM) add(size, room, 'c');

  addScaffold(scene);

  return {
    built,
    pending,
    roomMaterial: room,
    shellMaterials: [concrete, slab, blockwork, defect],
  };
}
