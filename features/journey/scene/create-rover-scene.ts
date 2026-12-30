import * as THREE from 'three';

import { buildPointCloud } from '../lib/point-cloud';
import { inWindow, smooth } from '../lib/timeline';
import { buildBuilding } from './building';
import { createCameraPath } from './camera';
import { color, disposeScene, glass, PALETTE } from './kit';
import { createLabels } from './labels';
import { buildBim, buildLayers, buildMarker, buildProgress } from './overlays';
import { buildRover } from './rover';
import { buildScan } from './scan';
import { buildSite } from './site';
import type { FrameOptions } from './types';

const SKY = '#41586b';
const PHOTO_AT = 0.68;

interface Options {
  host: HTMLElement;
  labelHost: HTMLElement;
  classes: Record<string, string | undefined>;
  compact: boolean;
}

/**
 * Builds the site in a new canvas inside `host`. Throws when the browser will
 * not give a WebGL context.
 */
export function createRoverScene({
  host,
  labelHost,
  classes,
  compact,
}: Options) {
  const renderer = new THREE.WebGLRenderer({
    antialias: !compact,
    alpha: true,
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, compact ? 1.3 : 1.75)
  );
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '3D construction site with a survey rover');
  host.append(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(color(SKY), 110, 360);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);

  const cranes = buildSite(scene);
  const building = buildBuilding(scene);
  const rover = buildRover(scene);
  const beacon = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 1.95, 48),
    glass(PALETTE.cyan, { side: THREE.DoubleSide })
  );
  beacon.rotation.x = -Math.PI / 2;
  scene.add(beacon);

  const labels = createLabels(labelHost, classes);
  const cloud = buildPointCloud(compact ? 0.5 : 1);
  const scan = buildScan(scene, labels, cloud, compact ? 0.06 : 0.045);
  const bim = buildBim(scene, labels);
  // How strongly the design model and the capture show, eased between views.
  const mix = { design: 1, capture: 1 };
  labels.tag(
    'Approved BIM',
    new THREE.Vector3(-7.5, 3.3, -7.8),
    (p) => inWindow(p, 0.34, 0.478, 0.008) * mix.design,
    'w'
  );
  const progress = buildProgress(
    scene,
    labels,
    building.built,
    building.pending,
    building.roomMaterial
  );
  const marker = buildMarker(scene, labels);
  const layers = buildLayers(scene, labels);
  const aimCamera = createCameraPath(rover.position);

  const update = (p: number, time: number, { view, still }: FrameOptions) => {
    rover.drive(p);
    const beaconShown = inWindow(p, 0.03, 0.17, 0.015);
    const pulse = still ? 0.5 : (time * 0.8) % 1;
    beacon.visible = beaconShown > 0;
    beacon.position.set(rover.position.x, 0.05, rover.position.z);
    beacon.scale.setScalar(1 + pulse * 0.8);
    beacon.material.opacity = beaconShown * (1 - pulse) * 0.9;
    aimCamera(camera, p, time, !still);
    for (const [i, { top, heading }] of cranes.entries()) {
      top.rotation.y =
        heading + (still ? 0 : Math.sin(time * 0.05 + i * 2) * 0.5);
    }

    const ease = still ? 1 : 0.15;
    mix.design += ((view === 'actual' ? 0 : 1) - mix.design) * ease;
    mix.capture += ((view === 'bim' ? 0 : 1) - mix.capture) * ease;
    const comparing = inWindow(p, 0.328, 0.48, 0.012);
    scan(p, comparing * (1 - mix.capture));
    bim(p, still ? 0 : time, mix.design, comparing);

    const dissolve = smooth(0.905, 0.945, p);
    const roomView = view === 'bim' ? 0.05 : view === 'actual' ? 1 : 0.3;
    const room = building.roomMaterial;
    room.opacity = (1 - comparing * (1 - roomView)) * (1 - 0.82 * dissolve);
    room.depthWrite = room.opacity > 0.95;
    for (const material of building.shellMaterials) {
      material.opacity = 1 - 0.82 * dissolve;
      material.depthWrite = dissolve < 0.05;
    }

    progress(p, dissolve);
    marker(p, pulse, camera.position);
    layers(p);
  };

  let size = '';
  const fit = () => {
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;
    const next = `${width}x${height}`;
    if (next === size) return false;
    size = next;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 0.8 ? 72 : 55;
    camera.updateProjectionMatrix();
    return true;
  };

  /** The inspection photograph is the scene seen from the rover's pose. */
  const takePhoto = () => {
    fit();
    update(PHOTO_AT, 0, { view: 'combined', still: true });
    renderer.setClearColor(color(SKY), 1);
    renderer.render(scene, camera);
    const photo = canvas.toDataURL('image/jpeg', 0.85);
    renderer.setClearColor(color('#000000'), 0);
    return photo;
  };

  let drawn = '';
  const draw = (p: number, time: number, options: FrameOptions) => {
    const resized = fit();
    const key = `${p}|${options.view}`;
    if (options.still && !resized && key === drawn) return;
    drawn = options.still ? key : '';
    update(p, time, options);
    renderer.render(scene, camera);
    labels.place(camera, p);
  };

  const dispose = () => {
    labels.remove();
    disposeScene(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };

  return { draw, takePhoto, dispose };
}
