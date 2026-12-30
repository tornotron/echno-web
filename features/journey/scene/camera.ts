import * as THREE from 'three';

import { smooth } from '../lib/timeline';
import { v } from './kit';

type Shot = () => readonly [THREE.Vector3, THREE.Vector3];

/** The camera keyframes along the timeline, following the rover where needed. */
export function createCameraPath(rover: THREE.Vector3) {
  const fixed = (position: THREE.Vector3, target: THREE.Vector3): Shot => {
    return () => [position, target];
  };
  const follow = (offset: THREE.Vector3, ahead: THREE.Vector3): Shot => {
    return () => [rover.clone().add(offset), rover.clone().add(ahead)];
  };
  const firstPerson: Shot = () => [
    rover.clone().add(v(0, 1.75, -0.75)),
    v(0, 1.3, -8),
  ];
  const chase = follow(v(0, 2.6, 9), v(0, 1, -10));
  const close = follow(v(0, 1.9, 5.2), v(0, 1.2, -8));
  const room = fixed(v(0, 3.15, 5.6), v(0, 0.9, -5));
  const c3 = fixed(v(1.2, 2.9, 4.6), v(4.5, 1.3, -2));
  const inspection = fixed(v(13, 1.6, 13.7), v(12.5, 1.55, 11.6));
  const ncr = fixed(v(19.5, 4.2, 21.5), v(11.8, 1.6, 11.5));

  const frames: readonly (readonly [number, Shot])[] = [
    [0, fixed(v(95, 80, 150), v(0, 6, 12))],
    [0.05, fixed(v(24, 13, 104), v(0, 2, 72))],
    [0.085, chase],
    [0.15, chase],
    [0.17, close],
    [0.19, close],
    [0.205, firstPerson],
    [0.228, firstPerson],
    [0.25, room],
    [0.33, room],
    [0.385, c3],
    [0.47, c3],
    [0.49, fixed(v(0, 1.8, 4.2), v(0, 1.6, -6))],
    [0.5, fixed(v(0, 1.8, 9), v(0, 1.6, -2))],
    [0.515, fixed(v(0, 3.6, 20), v(0, 2.6, 0))],
    [0.54, fixed(v(40, 22, 48), v(0, 7, 2))],
    [0.61, fixed(v(36, 19, 50), v(2, 6, 4))],
    [0.645, fixed(v(16.2, 2.4, 21), v(12.5, 1.4, 12))],
    [0.68, inspection],
    [0.775, inspection],
    [0.805, ncr],
    [0.885, ncr],
    [0.945, fixed(v(55, 50, 68), v(0, 10, 0))],
    [1, fixed(v(48, 58, 58), v(0, 15, 0))],
  ];
  const target = v(0, 0, 0);

  return (
    camera: THREE.PerspectiveCamera,
    p: number,
    time: number,
    sway: boolean
  ) => {
    let i = 0;
    while (i < frames.length - 2 && p > frames[i + 1][0]) i++;
    const [from, shotA] = frames[i];
    const [to, shotB] = frames[i + 1];
    const s = smooth(from, to, p);
    const [a, lookA] = shotA();
    const [b, lookB] = shotB();
    camera.position.lerpVectors(a, b, s);
    target.lerpVectors(lookA, lookB, s);
    if (sway) {
      const k = 1 - smooth(0, 0.035, p);
      camera.position.x += Math.sin(time * 0.12) * 8 * k;
      camera.position.y += Math.sin(time * 0.2) * 2 * k;
    }
    camera.lookAt(target);
  };
}
