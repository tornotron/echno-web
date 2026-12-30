import { clamp } from './timeline';

export type Point = readonly [number, number, number];

/** Seeded generator, so the site looks the same on every visit. */
export const createRandom = (seed = 7) => {
  let state = seed;
  return () => (state = (state * 16_807) % 2_147_483_647) / 2_147_483_647;
};

/**
 * Points on the surfaces of the scanned room, ordered from the far wall towards
 * the rover, which is the order the sweep reveals them in.
 */
export function buildPointCloud(density: number): Point[] {
  const random = createRandom(11);
  const cloud: Point[] = [];
  const add = (x: number, y: number, z: number) => cloud.push([x, y, z]);
  const repeat = (count: number, place: (i: number) => void) => {
    for (let i = 0; i < count * density; i++) place(i);
  };

  repeat(4200, () => add(-9 + 18 * random(), 0.03, -8 + 14 * random()));
  repeat(2600, () => add(-9 + 18 * random(), 3.57, -8 + 14 * random()));
  repeat(2600, () => {
    const x = -8.9 + 17.8 * random();
    const y = 3.6 * random();
    if (!(x > -6 && x < -4.8 && y > 0.9 && y < 2.4)) add(x, y, -7.88);
  });
  repeat(1900, () => add(-8.88, 3.6 * random(), -8 + 14 * random()));
  repeat(1900, () => {
    const z = -8 + 14 * random();
    const y = 3.6 * random();
    if (!(z > -4 && z < -3 && y < 2.1)) add(8.88, y, z);
  });
  repeat(1200, () => {
    const x = -8.9 + 17.8 * random();
    const y = 3.6 * random();
    if (!(Math.abs(x) < 1.2 && y < 2.4)) add(x, y, 5.88);
  });
  for (const cx of [-4.5, 4.59]) {
    repeat(700, (i) => {
      const face = i % 4;
      const s = -0.24 + 0.48 * random();
      const y = 3.6 * random();
      const x = face === 0 ? cx - 0.24 : face === 1 ? cx + 0.24 : cx + s;
      const z = face === 2 ? -2.24 : face === 3 ? -1.76 : -2 + s;
      add(x, y, z);
    });
  }
  return cloud.toSorted((a, b) => b[2] - a[2]);
}

/** How far the scan sweep has travelled at `p`, and where it stands. */
export const sweepAt = (p: number) => {
  const progress = clamp((p - 0.212) / 0.05);
  return { progress, z: 5.9 - 13.8 * progress };
};

/** Number of points the sweep has passed. The cloud is sorted by z, descending. */
export function capturedCount(cloud: readonly Point[], p: number): number {
  const { progress, z } = sweepAt(p);
  if (progress >= 1) return cloud.length;
  let low = 0;
  let high = cloud.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (cloud[middle][2] > z) low = middle + 1;
    else high = middle;
  }
  return low;
}
