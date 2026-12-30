import { useSyncExternalStore } from 'react';

const REDUCE = '(prefers-reduced-motion: reduce)';

const subscribeMotion = (onChange: () => void) => {
  const query = globalThis.matchMedia(REDUCE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => globalThis.matchMedia(REDUCE).matches,
    () => false
  );

const unsubscribe = () => {};
const subscribeNever = () => unsubscribe;

/** three 0.163 and later needs WebGL 2. */
const probeWebGl = () => {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
};

let webGl: boolean | undefined;

/** `null` on the server and during hydration, before it can be known. */
export const useWebGlSupport = () =>
  useSyncExternalStore(
    subscribeNever,
    () => (webGl ??= probeWebGl()),
    () => null
  );

/** Only for tests, which switch support on and off. */
export const resetWebGlSupport = () => {
  webGl = undefined;
};
