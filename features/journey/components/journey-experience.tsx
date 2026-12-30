'use client';

import { useAnimationFrame, useScroll } from 'motion/react';
import dynamic from 'next/dynamic';
import {
  type FocusEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { buildPointCloud, capturedCount, sweepAt } from '../lib/point-cloud';
import {
  clamp,
  inWindow,
  PLATFORM_END,
  recordsAt,
  SEQUENCES,
  sequenceAt,
  smooth,
  stillFrame,
} from '../lib/timeline';
import type { ComparisonView, RoverSceneHandle } from '../scene/types';
import { JourneyStory } from './journey-story';
import styles from './journey.module.css';
import type { RoverSceneProps } from './rover-scene';
import { usePrefersReducedMotion, useWebGlSupport } from './use-client-value';

function SceneLoadFailed({ onFail }: RoverSceneProps) {
  useEffect(onFail, [onFail]);
  return null;
}

const RoverScene = dynamic<RoverSceneProps>(
  () =>
    import('@/features/journey/components/rover-scene').then(
      (module) => module.default,
      () => SceneLoadFailed
    ),
  { ssr: false }
);

/** Where the records stand when the page is shown without the 3D view. */
const STATIC_RECORDS = recordsAt(0.86);

const scrollToPosition = (p: number) => {
  const range = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo(0, p * Math.max(1, range));
};

const setStyle = (
  element: HTMLElement | null | undefined,
  property: 'opacity' | 'pointerEvents' | 'transform',
  value: string
) => {
  if (element && element.style[property] !== value) {
    element.style[property] = value;
  }
};

const setText = (element: Element | null, text: string) => {
  if (element && element.textContent !== text) element.textContent = text;
};

interface Elements {
  panes: HTMLElement[];
  nav: HTMLElement;
  buttons: HTMLElement[];
}

export function JourneyExperience({ className }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const tint = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const scene = useRef<RoverSceneHandle>(null);
  const position = useRef<number | null>(null);
  const sequence = useRef(-1);

  const reduced = usePrefersReducedMotion();
  const webGl = useWebGlSupport();
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [view, setView] = useState<ComparisonView>('combined');
  const [records, setRecords] = useState(() => recordsAt(0));
  const isStatic = failed || webGl === false;

  // The same clouds the scene draws, for the counter.
  const cloud = useRef<ReturnType<typeof buildPointCloud> | null>(null);
  const getCloud = useCallback(() => {
    cloud.current ??= buildPointCloud(
      globalThis.matchMedia('(max-width: 820px), (pointer: coarse)').matches
        ? 0.5
        : 1
    );
    return cloud.current;
  }, []);

  const onFail = useCallback(() => setFailed(true), []);
  const onReady = useCallback(() => setReady(true), []);

  const { scrollYProgress } = useScroll();

  const elements = useRef<Elements | null>(null);
  const find = () => {
    const node = root.current;
    const nav = node?.querySelector('nav');
    if (!node || !nav) return null;
    elements.current ??= {
      panes: [...node.querySelectorAll<HTMLElement>('[data-from]')],
      nav,
      buttons: [...nav.querySelectorAll('button')],
    };
    return elements.current;
  };

  const showReadouts = (p: number) => {
    const node = root.current;
    if (!node) return;
    const count = Math.round(capturedCount(getCloud(), p) * 13) * 10;
    setText(
      node.querySelector('[data-readout="points"]'),
      count.toLocaleString('en-GB')
    );
    setText(
      node.querySelector('[data-readout="coverage"]'),
      `${Math.round(sweepAt(p).progress * 100)}%`
    );
  };

  const showPanes = (found: Elements, p: number) => {
    let card = false;
    for (const pane of found.panes) {
      const { from, to, finale } = pane.dataset;
      const opacity = inWindow(p, Number(from), Number(to), 0.008);
      const rounded = opacity.toFixed(3);
      setStyle(pane, 'opacity', rounded);
      setStyle(pane, 'pointerEvents', opacity > 0.5 ? 'auto' : 'none');
      if (finale === undefined && !reduced) {
        setStyle(pane, 'transform', `translateY(${(1 - opacity) * 14}px)`);
      }
      if (opacity > 0.5 && pane.dataset.card !== undefined) card = true;
    }
    if (root.current) root.current.dataset.hasCard = String(card);
  };

  const showProgress = ({ nav, buttons }: Elements, p: number) => {
    const index = sequenceAt(p);
    const { from, to } = SEQUENCES[index];
    for (const [i, button] of buttons.entries()) {
      const filled = i === index ? clamp((p - from) / (to - from)) : 0;
      setStyle(button.querySelector('b'), 'transform', `scaleX(${filled})`);
    }
    setStyle(bar.current, 'transform', `scaleX(${p})`);
    if (index === sequence.current) return;
    sequence.current = index;
    for (const [i, button] of buttons.entries()) {
      button.dataset.done = String(i < index);
      button.setAttribute('aria-current', i === index ? 'step' : 'false');
    }
    const active = buttons[index];
    const outer = nav.getBoundingClientRect();
    const inner = active.getBoundingClientRect();
    if (inner.left < outer.left || inner.right > outer.right) {
      nav.scrollTo({
        left: active.offsetLeft - outer.width / 2 + inner.width / 2,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  };

  useAnimationFrame((time, delta) => {
    if (isStatic) return;
    const found = find();
    if (!found) return;
    const target = clamp(scrollYProgress.get());
    let p = position.current ?? target;
    p = reduced
      ? target
      : p + (target - p) * (1 - Math.exp(-Math.min(50, delta) * 0.0034));
    if (Math.abs(target - p) < 1e-5) p = target;
    position.current = p;

    const shown = reduced ? stillFrame(p) : p;
    scene.current?.draw(shown, time / 1000, { view, still: reduced });
    showPanes(found, p);
    showProgress(found, p);
    showReadouts(shown);
    setStyle(
      root.current?.querySelector<HTMLElement>('[data-readout="deviation"]'),
      'opacity',
      inWindow(shown, 0.38, 0.478, 0.008).toFixed(3)
    );
    setStyle(
      tint.current,
      'opacity',
      (smooth(0.905, 0.945, p) * 0.55).toFixed(3)
    );
    const flashing = reduced ? 0 : clamp(1 - Math.abs(p - 0.69) / 0.006);
    setStyle(flash.current, 'opacity', (flashing * 0.85).toFixed(3));

    const next = recordsAt(shown);
    setRecords((previous) =>
      previous.checks === next.checks &&
      previous.flagged === next.flagged &&
      previous.step === next.step
        ? previous
        : next
    );
  });

  // The laid-out page shows every readout at its finished value.
  useEffect(() => {
    if (!isStatic) return;
    showReadouts(0.3);
    setStyle(
      root.current?.querySelector<HTMLElement>('[data-readout="deviation"]'),
      'opacity',
      '1'
    );
  });

  const scrollToSequence = (index: number) => {
    if (!isStatic) {
      scrollToPosition(SEQUENCES[index].jump);
      return;
    }
    root.current?.querySelector(`[data-seq="${index}"]`)?.scrollIntoView();
  };

  const skip = () => {
    if (!isStatic) {
      scrollToPosition(PLATFORM_END);
      return;
    }
    root.current?.querySelector('[data-finale]')?.scrollIntoView();
  };

  const replay = () => {
    position.current = 0;
    setView('combined');
    window.scrollTo(0, 0);
  };

  /** A control reached by keyboard brings its own part of the journey up. */
  const onFocusPane = (event: FocusEvent<HTMLElement>) => {
    const pane = event.currentTarget;
    if (isStatic || Number(pane.style.opacity) > 0.5) return;
    const from = Number(pane.dataset.from);
    const to = Number(pane.dataset.to);
    scrollToPosition(to > 1 ? PLATFORM_END : (from + to) / 2);
  };

  return (
    <div
      ref={root}
      className={[styles.root, className].filter(Boolean).join(' ')}
      data-view={isStatic ? 'static' : 'scroll'}
      data-motion={reduced ? 'reduced' : 'full'}
    >
      <div className={styles.sky} aria-hidden="true" />
      <div ref={tint} className={styles.tint} aria-hidden="true" />
      {!isStatic && webGl && (
        <RoverScene
          handleRef={scene}
          onFail={onFail}
          onPhoto={setPhoto}
          onReady={onReady}
        />
      )}
      {!isStatic && <div ref={bar} className={styles.bar} aria-hidden="true" />}

      <header className={styles.ribbon}>
        <button
          type="button"
          className={styles.logo}
          aria-label="Echno, back to start"
          onClick={replay}
        >
          <i aria-hidden="true" />
          ECHNO
        </button>
        <nav className={styles.nav} aria-label="Rover journey sequences">
          {SEQUENCES.map(({ name }, i) => (
            <button
              key={name}
              type="button"
              onClick={() => scrollToSequence(i)}
            >
              {name}
              <b aria-hidden="true" />
            </button>
          ))}
        </nav>
        <button type="button" className={styles.skip} onClick={skip}>
          Skip to platform
        </button>
      </header>
      <div ref={flash} className={styles.flash} aria-hidden="true" />

      <main>
        {isStatic && (
          <p className={styles.notice} role="status">
            The 3D view is not available in this browser. The full journey is
            laid out below.
          </p>
        )}
        <JourneyStory
          view={view}
          onViewChange={setView}
          records={isStatic ? STATIC_RECORDS : records}
          photo={isStatic ? null : photo}
          onFocusPane={onFocusPane}
          onReplay={replay}
        />
        {!isStatic && <div className={styles.track} aria-hidden="true" />}
      </main>

      {!isStatic && (
        <div className={styles.loading} data-done={ready} aria-hidden={ready}>
          Loading the site model
        </div>
      )}
    </div>
  );
}
