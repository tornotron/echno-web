import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test';
import { createElement, useEffect } from 'react';
import { act, cleanup, render } from '@testing-library/react';

import type { RoverSceneProps } from '../components/rover-scene';
import type { FrameOptions } from '../scene/types';
import { recordsAt, SEQUENCES, stillFrame } from '../lib/timeline';

const draws: { p: number; options: FrameOptions }[] = [];

// Stands in for the lazily loaded three scene, which needs a real GPU.
mock.module('@/features/journey/components/rover-scene', () => ({
  default: function FakeRoverScene({ handleRef }: RoverSceneProps) {
    useEffect(() => {
      handleRef.current = {
        draw: (p, _time, options) => draws.push({ p, options }),
      };
    }, [handleRef]);
    return null;
  },
}));

const { JourneyExperience } = await import('../components/journey-experience');
const { resetWebGlSupport } = await import('../components/use-client-value');

const realGetContext = HTMLCanvasElement.prototype.getContext;
const realMatchMedia = globalThis.window.matchMedia;

const setWebGl = (available: boolean) => {
  resetWebGlSupport();
  HTMLCanvasElement.prototype.getContext = (() =>
    available
      ? { getExtension: () => null }
      : null) as unknown as typeof realGetContext;
};

const setReducedMotion = (reduce: boolean) => {
  globalThis.window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof globalThis.window.matchMedia;
};

const frames = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 80)));

afterEach(() => {
  cleanup();
  draws.length = 0;
});

afterAll(() => {
  HTMLCanvasElement.prototype.getContext = realGetContext;
  globalThis.window.matchMedia = realMatchMedia;
  resetWebGlSupport();
});

const HEADINGS = [
  'Every project has a story.',
  'Measure what matters.',
  'Compare what was designed with what was actually built.',
  'Progress measured against the plan.',
  'Quality begins with visibility.',
  'From observation to resolution.',
  'Site data becomes connected layers.',
];

describe('rover journey', () => {
  test('has all seven sequence headings and the sample data labels', () => {
    setWebGl(true);
    setReducedMotion(false);
    const { getByRole, container } = render(createElement(JourneyExperience));
    for (const name of HEADINGS) {
      expect(getByRole('heading', { level: 2, name }).textContent).toBe(name);
    }
    const text = container.textContent ?? '';
    expect(text).toContain('Sample data for this demo.');
    expect(text.split('Sample record for this demo.')).toHaveLength(3);
    expect(text).toContain('Skip to platform');
  });

  test('without WebGL lays the whole journey out as a static page', async () => {
    setWebGl(false);
    setReducedMotion(false);
    const { container, getByRole } = render(createElement(JourneyExperience));
    await frames();
    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.view).toBe('static');
    expect(getByRole('status').textContent).toContain('not available');
    expect(draws).toHaveLength(0);
    expect(
      container.querySelector('[data-readout="coverage"]')?.textContent
    ).toBe('100%');
  });

  test('with reduced motion asks only for still frames', async () => {
    setWebGl(true);
    setReducedMotion(true);
    const { container } = render(createElement(JourneyExperience));
    await frames();
    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.motion).toBe('reduced');
    expect(draws.length).toBeGreaterThan(0);
    for (const { p, options } of draws) {
      expect(options.still).toBe(true);
      expect(p).toBe(stillFrame(p));
    }
  });
});

describe('timeline', () => {
  test('holds one frame across a stretch of the page', () => {
    expect(stillFrame(0.33)).toBe(stillFrame(0.47));
    for (const { jump } of SEQUENCES) {
      expect(stillFrame(stillFrame(jump))).toBe(stillFrame(jump));
    }
  });

  test('moves the sample records along', () => {
    expect(recordsAt(0)).toEqual({ checks: 0, flagged: false, step: 0 });
    expect(recordsAt(1)).toEqual({ checks: 4, flagged: true, step: 4 });
  });
});
