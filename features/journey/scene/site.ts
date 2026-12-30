import * as THREE from 'three';

import { createRandom } from '../lib/point-cloud';
import {
  box,
  color,
  flat,
  lambert,
  PALETTE,
  segments,
  solid,
  stroke,
  v,
} from './kit';

/**
 * three r155 dropped the legacy light units. Directional and hemisphere
 * intensities are scaled by pi. Point lights used a linear falloff; without
 * decay and with a shorter range the windowed falloff lands close to it.
 */
const addPointLight = (
  scene: THREE.Scene,
  hex: string,
  intensity: number,
  range: number,
  [x, y, z]: readonly [number, number, number]
) => {
  const light = new THREE.PointLight(
    color(hex),
    intensity * Math.PI * 0.8,
    range * 0.75,
    0
  );
  light.position.set(x, y, z);
  scene.add(light);
};

function addLights(scene: THREE.Scene) {
  scene.add(
    new THREE.HemisphereLight(color('#bcd2e4'), color('#3b3731'), 0.9 * Math.PI)
  );
  const sun = new THREE.DirectionalLight(color('#ffe6cc'), 0.65 * Math.PI);
  sun.position.set(-60, 80, 40);
  scene.add(sun);
  addPointLight(scene, '#fff0d8', 0.45, 24, [0, 3.2, -1]);
}

function addGround(scene: THREE.Scene) {
  const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  flat(scene, plane(900, 900), lambert('#262a2b'), [0, 0, 0]);
  flat(scene, plane(104, 104), lambert('#48463f'), [0, 0.01, 10]);
  flat(scene, plane(14, 120), lambert('#313538'), [0, 0.015, 122]);
  const dashes: THREE.Vector3[] = [];
  for (let z = 66; z < 180; z += 6) {
    dashes.push(v(0, 0.03, z), v(0, 0.03, z + 3));
  }
  segments(scene, dashes, stroke('#d8d2c0', 0.6));
}

/** Perimeter fence with the gate gap at z = 62. */
function addFence(scene: THREE.Scene) {
  const panel = lambert('#6d767d', { transparent: true, opacity: 0.55 });
  const posts: THREE.Vector3[] = [];
  const run = (x1: number, z1: number, x2: number, z2: number) => {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const mesh = box(scene, [length, 2.2, 0.06], panel, [
      (x1 + x2) / 2,
      0,
      (z1 + z2) / 2,
    ]);
    mesh.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    for (let i = 0; i <= length; i += 3.5) {
      const x = x1 + ((x2 - x1) * i) / length;
      const z = z1 + ((z2 - z1) * i) / length;
      posts.push(v(x, 0, z), v(x, 2.3, z));
    }
  };
  run(-52, -42, 52, -42);
  run(-52, -42, -52, 62);
  run(52, -42, 52, 62);
  run(-52, 62, -7, 62);
  run(7, 62, 52, 62);
  segments(scene, posts, stroke('#9aa3a9', 0.8));
  const gate = lambert(PALETTE.amber);
  box(scene, [0.5, 3.4, 0.5], gate, [-7.2, 0, 62]);
  box(scene, [0.5, 3.4, 0.5], gate, [7.2, 0, 62]);
  box(scene, [14.9, 0.4, 0.4], lambert('#2c3135'), [0, 3.4, 62]);
}

/** Site cabins, stored materials, light towers and the surrounding blocks. */
function addSurroundings(scene: THREE.Scene) {
  const white = lambert('#d8d5cd');
  box(scene, [12, 2.6, 2.5], lambert('#58798c'), [-32, 0, 52]);
  box(scene, [12, 2.6, 2.5], white, [-32, 2.6, 52]);
  box(scene, [12, 2.6, 2.5], lambert('#8b9ba6'), [-32, 0, 47.6]);
  box(scene, [6, 2.6, 2.5], white, [32, 0, 52]);
  const brick = lambert('#96573f');
  for (let i = 0; i < 14; i++) {
    box(scene, [1.2, 1, 1.2], brick, [
      24 + (i % 5) * 1.6,
      0,
      30 + Math.floor(i / 5) * 1.7,
    ]);
  }
  const timber = lambert('#5b4636');
  for (let i = 0; i < 6; i++) {
    box(scene, [9, 0.25, 0.3], timber, [-28, i * 0.26, 26 + i * 0.45]);
  }
  const stone = lambert('#a6a39b');
  for (let i = 0; i < 4; i++) {
    box(scene, [7, 0.35, 2.4], stone, [-28, i * 0.36, 33]);
  }

  const lamp = solid('#fff1c8');
  const mast = lambert('#55595c');
  const towers = [
    [-24, 32],
    [26, -30],
    [30, 14],
  ];
  for (const [i, [x, z]] of towers.entries()) {
    box(scene, [0.25, 9, 0.25], mast, [x, 0, z]);
    box(scene, [1.8, 0.5, 0.5], lamp, [x, 9, z]);
    if (i < 2) addPointLight(scene, '#ffe2b0', 0.7, 46, [x, 8.5, z]);
  }

  const random = createRandom(23);
  const city = lambert('#33404c');
  for (let i = 0; i < 46; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 120 + random() * 170;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if ((Math.abs(x) < 16 && z > 60) || (x > -40 && z > 40)) continue;
    box(
      scene,
      [10 + random() * 22, 8 + random() * 55, 10 + random() * 22],
      city,
      [x, 0, z]
    );
  }
}

export interface Crane {
  top: THREE.Group;
  heading: number;
}

function addCrane(
  scene: THREE.Scene,
  [x, z]: readonly [number, number],
  height: number,
  jib: number,
  heading: number
): Crane {
  const crane = new THREE.Group();
  crane.position.set(x, 0, z);
  scene.add(crane);
  const paint = lambert(PALETTE.crane);
  const dark = lambert('#2f3438');
  const s = 0.8;
  for (const [a, b] of [
    [-s, -s],
    [s, -s],
    [-s, s],
    [s, s],
  ]) {
    box(crane, [0.18, height, 0.18], paint, [a, 0, b]);
  }
  const bracing: THREE.Vector3[] = [];
  for (let y = 0; y < height; y += 2.2) {
    const corners = [v(-s, y, -s), v(s, y, -s), v(s, y, s), v(-s, y, s)];
    for (let i = 0; i < 4; i++) {
      const next = corners[(i + 1) % 4];
      bracing.push(corners[i], next, corners[i], v(next.x, y + 2.2, next.z));
    }
  }
  segments(crane, bracing, stroke(PALETTE.crane, 0.9));

  const top = new THREE.Group();
  top.position.y = height;
  top.rotation.y = heading;
  crane.add(top);
  box(top, [1.8, 1.6, 1.8], dark, [0, 0, 1.6]);
  box(top, [jib, 0.7, 0.9], paint, [jib / 2, 1.2, 0]);
  box(top, [10, 0.7, 0.9], paint, [-5, 1.2, 0]);
  box(top, [3, 2, 1.6], lambert('#6b6f72'), [-8.5, -0.2, 0]);
  box(top, [0.5, 6, 0.5], paint, [0, 1.2, 0]);
  segments(
    top,
    [v(0, 7.2, 0), v(jib * 0.7, 1.9, 0), v(0, 7.2, 0), v(-9.5, 1.9, 0)],
    stroke('#cfd3d6', 0.7)
  );
  const trolley = jib * 0.55;
  box(top, [1, 0.4, 1], dark, [trolley, 0.7, 0]);
  segments(
    top,
    [v(trolley, 0.7, 0), v(trolley, -height * 0.55, 0)],
    stroke('#222222', 0.9)
  );
  box(top, [0.8, 0.9, 0.8], lambert(PALETTE.amber), [
    trolley,
    -height * 0.55 - 0.9,
    0,
  ]);
  const warning = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 8, 8),
    solid('#ff3b2f')
  );
  warning.position.set(jib, 2.2, 0);
  top.add(warning);
  return { top, heading };
}

/** Everything around the building. Returns the cranes, which swing. */
export function buildSite(scene: THREE.Scene): Crane[] {
  addLights(scene);
  addGround(scene);
  addFence(scene);
  addSurroundings(scene);
  return [
    addCrane(scene, [-31, -20], 44, 40, 0.5),
    addCrane(scene, [32, 24], 37, 32, 2.6),
  ];
}
