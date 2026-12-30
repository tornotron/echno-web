import * as THREE from 'three';

import { clamp, smooth } from '../lib/timeline';
import { box, glass, lambert, PALETTE, solid, v } from './kit';

interface Leg {
  from: number;
  to: number;
  path: THREE.CatmullRomCurve3;
  length: number;
  before: number;
  turns?: boolean;
}

function createLegs(): Leg[] {
  const specs = [
    {
      from: 0.085,
      to: 0.15,
      path: [
        [0, 74],
        [0, 46],
        [0, 16],
      ],
    },
    {
      from: 0.15,
      to: 0.19,
      path: [
        [0, 16],
        [0, 9.5],
        [0, 2],
      ],
    },
    {
      from: 0.5,
      to: 0.61,
      turns: true,
      path: [
        [0, 2],
        [0, 9],
        [0, 14.5],
        [5, 18],
        [10.5, 19.6],
        [12.5, 16.3],
      ],
    },
  ];
  let travelled = 0;
  return specs.map(({ path, ...spec }) => {
    const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => v(x, 0, z)));
    const leg = {
      ...spec,
      path: curve,
      length: curve.getLength(),
      before: travelled,
    };
    travelled += leg.length;
    return leg;
  });
}

const headingOf = (tangent: THREE.Vector3) =>
  Math.atan2(-tangent.x, -tangent.z);

export function buildRover(scene: THREE.Scene) {
  const group = new THREE.Group();
  scene.add(group);
  const body = lambert('#e8ebed');
  const dark = lambert('#22272b');
  const accent = solid(PALETTE.cyan);
  box(group, [1.15, 0.42, 1.7], body, [0, 0.42, 0]);
  box(group, [1.17, 0.07, 1.2], accent, [0, 0.6, 0]);
  box(group, [0.9, 0.16, 0.9], dark, [0, 0.84, 0.2]);
  box(group, [0.08, 0.6, 0.08], dark, [0, 0.84, -0.42]);
  box(group, [0.24, 0.14, 0.18], dark, [0, 1.3, -0.55]);
  const puck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.14, 20),
    dark
  );
  puck.position.set(0, 1.52, -0.42);
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.03, 20),
    accent
  );
  glow.position.set(0, 1.52, -0.42);
  group.add(puck, glow);

  const wheel = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 18);
  wheel.rotateZ(Math.PI / 2);
  const wheels: THREE.Mesh[] = [];
  for (const z of [-0.62, 0, 0.62]) {
    for (const x of [-0.67, 0.67]) {
      const mesh = new THREE.Mesh(wheel, dark);
      mesh.position.set(x, 0.3, z);
      group.add(mesh);
      wheels.push(mesh);
    }
  }
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.2, 24),
    glass('#000000', { opacity: 0.35 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  shadow.scale.set(0.75, 1.1, 1);
  group.add(shadow);

  const legs = createLegs();
  const position = v(0, 0, 74);

  /** Places the rover on its route for timeline position `p`. */
  const drive = (p: number) => {
    const leg = legs.findLast((entry) => p >= entry.from);
    let heading = headingOf(legs[0].path.getTangentAt(0));
    let distance = 0;
    if (leg) {
      let t = clamp((p - leg.from) / (leg.to - leg.from));
      let turn = 1;
      if (leg.turns) {
        turn = smooth(0, 0.15, t);
        t = clamp((t - 0.15) / 0.85);
      }
      const u = t * t * (3 - 2 * t);
      position.copy(leg.path.getPointAt(u));
      heading = headingOf(leg.path.getTangentAt(Math.min(u, 0.999)));
      if (leg.turns) {
        heading = Math.atan2(Math.sin(heading), Math.cos(heading)) * turn;
      }
      distance = leg.before + u * leg.length;
    } else {
      position.copy(legs[0].path.getPointAt(0));
    }
    group.position.copy(position);
    group.rotation.y = heading;
    for (const mesh of wheels) mesh.rotation.x = -distance / 0.3;
  };

  return { position, drive };
}
