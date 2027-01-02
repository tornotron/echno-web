import type { CSSProperties } from 'react';

/**
 * A label in a colour that comes from data, such as an issue type. The text is
 * pulled towards the page's own text colour, so a dark violet still reads on a
 * dark card and a pale yellow on a white one.
 */
export function hueBadge(color: string): CSSProperties {
  return {
    backgroundColor: `color-mix(in oklab, ${color} 16%, transparent)`,
    borderColor: 'transparent',
    color: `color-mix(in oklab, ${color} 45%, var(--foreground))`,
  };
}
