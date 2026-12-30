'use client';

import { type RefObject, useEffect, useRef } from 'react';

import { createRoverScene } from '../scene/create-rover-scene';
import type { RoverSceneHandle } from '../scene/types';
import styles from './journey.module.css';

export interface RoverSceneProps {
  handleRef: RefObject<RoverSceneHandle | null>;
  onFail: () => void;
  onPhoto: (photo: string) => void;
  onReady: () => void;
}

export default function RoverScene({
  handleRef,
  onFail,
  onPhoto,
  onReady,
}: RoverSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const labelHost = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = host.current;
    const labels = labelHost.current;
    if (!stage || !labels) return;

    let scene: ReturnType<typeof createRoverScene>;
    try {
      scene = createRoverScene({
        host: stage,
        labelHost: labels,
        classes: styles,
        compact: globalThis.matchMedia('(max-width: 820px), (pointer: coarse)')
          .matches,
      });
    } catch {
      onFail();
      return;
    }
    try {
      onPhoto(scene.takePhoto());
    } catch {
      // The record stays readable without its photograph.
    }

    let onScreen = true;
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1)?.isIntersecting ?? true;
    });
    observer.observe(stage);

    const canvas = stage.querySelector('canvas');
    canvas?.addEventListener('webglcontextlost', onFail);

    let ready = false;
    handleRef.current = {
      draw: (p, time, options) => {
        if (!onScreen || document.hidden) return;
        scene.draw(p, time, options);
        if (!ready) {
          ready = true;
          onReady();
        }
      },
    };

    return () => {
      handleRef.current = null;
      observer.disconnect();
      // Removed first: disposing loses the context on purpose.
      canvas?.removeEventListener('webglcontextlost', onFail);
      scene.dispose();
    };
  }, [handleRef, onFail, onPhoto, onReady]);

  return (
    <>
      <div ref={host} className={styles.stage} />
      <div ref={labelHost} className={styles.labels} aria-hidden="true" />
    </>
  );
}
