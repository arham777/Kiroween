/**
 * Guardian's design tokens, copied from web/src/app/theme.css and guardian.css
 * (light mode) so the video wears the product's own skin. The canvas is a warm
 * off-white, as in the reference film, so white cards float on it.
 */
const card = '#ffffff';
const ink = '#0a0a0a';
const mix = (hue: string, pct: number, base = card): string => `color-mix(in srgb, ${hue} ${pct}%, ${base})`;

export const color = {
  canvas: '#ebe7de',
  night: '#0c0c0b',
  card,
  ink,
  text: ink,
  muted: '#5c5b57',
  faint: '#6f6e69',
  well: '#f6f6f5',
  rule: '#e8e8e6',
  /** Edge of an empty checkbox: dark enough to read on white and on the well. */
  boxEdge: '#b9b6ad',
  track: '#ececea',
  active: mix(ink, 12, '#fcfcfc'),
  amber: '#f2a20c',
  amberSoft: mix('#f2a20c', 16),
  amberInk: '#9a5700',
  onAmber: '#141413',
  critical: { ink: '#991b12', fill: '#fdedec' },
  high: { ink: '#8a2c0d', fill: '#fff1e8' },
  positive: { ink: '#1d5c39', fill: '#e8f5ec' },
  diff: { add: '#e6f4ea', addInk: '#0b5d2a', del: '#fcebea', delInk: '#9e1c1c' },
  mix,
} as const;

export const radius = { chip: 4, control: 6, card: 12, big: 20, pill: 999 } as const;

export const shadow = {
  xs: '0 1px 2px 0 rgba(0,0,0,0.09)',
  card: '0 0 0 1px rgba(20,20,19,0.06), 0 1px 2px rgba(20,20,19,0.06)',
  float: '0 0 0 1px rgba(20,20,19,0.08), 0 30px 60px -24px rgba(20,20,19,0.34), 0 6px 14px rgba(20,20,19,0.06)',
} as const;

export const font = {
  sans: '"Geist", system-ui, sans-serif',
  mono: '"Geist Mono", ui-monospace, monospace',
  serif: '"Instrument Serif", Georgia, serif',
} as const;

export const VIDEO = { width: 1920, height: 1080, fps: 30 } as const;
