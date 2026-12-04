import { Check } from '@phosphor-icons/react';
import type { CSSProperties, ReactNode } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { Severity } from '../data';
import { EASE_OUT, pop, progress } from '../lib/motion';
import { color, font, radius, shadow } from '../theme';

/** A white card floating on the canvas, the reference film's basic unit. */
export function Card({
  children,
  style,
  appear = 1,
}: {
  children: ReactNode;
  style?: CSSProperties;
  /** 0..1 entrance: rises, unblurs and scales in. */
  appear?: number;
}): React.JSX.Element {
  return (
    <div
      style={{
        position: 'absolute',
        background: color.card,
        borderRadius: radius.card * 1.5,
        boxShadow: shadow.float,
        fontFamily: font.sans,
        color: color.ink,
        opacity: Math.min(1, appear * 1.4),
        filter: `blur(${(1 - appear) * 8}px)`,
        transform: `translateY(${(1 - appear) * 40}px) scale(${0.94 + appear * 0.06})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Springy 0..1 that starts at `at`. */
export function usePop(at: number): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return Math.min(1, Math.max(0, pop(frame, at, fps)));
}

/** Guardian's mark (web/src/lib/brand-mark.ts): brackets around an amber iris. */
export function LogoMark({ size = 40, ink = color.ink }: { size?: number; ink?: string }): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M8.25 5.5 3 12l5.25 6.5M15.75 5.5 21 12l-5.25 6.5"
        stroke={ink}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={12} cy={12} r={3.5} fill={color.amber} />
      <circle cx={12} cy={12} r={1.4} fill={color.onAmber} />
    </svg>
  );
}

/** Mark plus wordmark: "Guard" in Geist bold, "ian" in Geist Mono, as the app draws it. */
export function Logo({ size = 40, ink = color.ink }: { size?: number; ink?: string }): React.JSX.Element {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.4, color: ink }}>
      <LogoMark size={size * 1.35} ink={ink} />
      <span style={{ fontSize: size, lineHeight: 1 }}>
        <span style={{ fontFamily: font.sans, fontWeight: 700, letterSpacing: '-0.03em' }}>Guard</span>
        <span style={{ fontFamily: font.mono, fontWeight: 400, letterSpacing: '-0.06em' }}>ian</span>
      </span>
    </div>
  );
}

const LIT: Record<Severity, number> = { Critical: 3, High: 2, Medium: 1, Low: 0 };
const TONE: Record<Severity, { ink: string; fill: string }> = {
  Critical: color.critical,
  High: color.high,
  Medium: { ink: color.ink, fill: color.well },
  Low: { ink: color.muted, fill: 'transparent' },
};

/** The app's severity chip: three signal bars plus the label (severity-mark.tsx). */
export function SeverityMark({ level, scale = 1 }: { level: Severity; scale?: number }): React.JSX.Element {
  const tone = TONE[level];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6 * scale,
        height: 26 * scale,
        padding: `0 ${10 * scale}px 0 ${8 * scale}px`,
        borderRadius: radius.chip * scale,
        background: tone.fill,
        color: tone.ink,
        fontSize: 14 * scale,
        fontWeight: 500,
        fontFamily: font.sans,
        whiteSpace: 'nowrap',
      }}
    >
      <svg width={13 * scale} height={13 * scale} viewBox="0 0 12 12">
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={i * 4.5}
            y={8 - i * 3.5}
            width={3}
            height={4 + i * 3.5}
            rx={1}
            fill="currentColor"
            opacity={i < LIT[level] ? 1 : 0.25}
          />
        ))}
      </svg>
      {level}
    </span>
  );
}

/**
 * Words rise out of a blur one after another, the reference film's title move.
 * `serif` sets it in Instrument Serif for headline moments.
 */
export function RiseText({
  text,
  at,
  size,
  serif = false,
  stagger = 3,
  style,
  ink = color.ink,
  circle,
}: {
  text: string;
  at: number;
  size: number;
  serif?: boolean;
  stagger?: number;
  style?: CSSProperties;
  ink?: string;
  /** Draw the hand loop around the word at this index once it has landed. */
  circle?: number;
}): React.JSX.Element {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: serif ? font.serif : font.sans,
        fontWeight: serif ? 400 : 600,
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: serif ? '-0.01em' : '-0.03em',
        color: ink,
        ...style,
      }}
    >
      {text.split(' ').map((word, i) => {
        const p = progress(frame, at + i * stagger, 16, EASE_OUT);
        return (
          <span
            key={`${word}-${i}`}
            style={{
              position: 'relative',
              display: 'inline-block',
              marginRight: '0.24em',
              opacity: p,
              filter: `blur(${(1 - p) * 12}px)`,
              transform: `translateY(${(1 - p) * size * 0.35}px)`,
            }}
          >
            {word}
            {circle === i && frame >= at + i * stagger + 14 ? (
              <HandCircle
                at={at + i * stagger + 14}
                width={size * word.length * (serif ? 0.46 : 0.56) + size * 0.5}
                height={size * 1.3}
                style={{ left: -size * 0.25, top: -size * 0.12 }}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

/** A hand-drawn amber loop around something, drawn on over ~18 frames. */
export function HandCircle({
  at,
  width,
  height,
  style,
  stroke = color.amber,
}: {
  at: number;
  width: number;
  height: number;
  style?: CSSProperties;
  stroke?: string;
}): React.JSX.Element {
  const frame = useCurrentFrame();
  const p = progress(frame, at, 20, EASE_OUT);
  const w = width;
  const h = height;
  // An open loop that overshoots its start, like a pen stroke.
  const d = `M ${w * 0.18} ${h * 0.12} C ${w * 0.62} ${-h * 0.06}, ${w * 1.02} ${h * 0.18}, ${w * 0.98} ${h * 0.52} C ${w * 0.95} ${h * 0.92}, ${w * 0.35} ${h * 1.04}, ${w * 0.08} ${h * 0.8} C ${-w * 0.06} ${h * 0.62}, ${w * 0.02} ${h * 0.2}, ${w * 0.34} ${h * 0.06}`;
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ position: 'absolute', overflow: 'visible', pointerEvents: 'none', ...style }}
    >
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={4}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
    </svg>
  );
}

/** A curved connector drawn from (x1,y1) to (x2,y2), with a small node at each end. */
export function Connector({
  from,
  to,
  at,
  duration = 22,
  bend = 0.5,
}: {
  from: [number, number];
  to: [number, number];
  at: number;
  duration?: number;
  bend?: number;
}): React.JSX.Element {
  const frame = useCurrentFrame();
  const p = progress(frame, at, duration, EASE_OUT);
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = x1 + (x2 - x1) * bend;
  const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
  return (
    <svg style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }} width="100%" height="100%">
      <path
        d={d}
        fill="none"
        stroke={color.faint}
        strokeWidth={2}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
      <circle cx={x1} cy={y1} r={6} fill={color.canvas} stroke={color.faint} strokeWidth={2} opacity={p > 0 ? 1 : 0} />
      <circle cx={x2} cy={y2} r={6} fill={color.amber} opacity={p >= 1 ? 1 : 0} />
    </svg>
  );
}

/**
 * The chapter word: a big serif verb with an amber full stop lands in the
 * centre, holds, then glides up to the top-left corner as the scene's label.
 */
export function ChapterWord({ word, at = 0 }: { word: string; at?: number }): React.JSX.Element {
  const frame = useCurrentFrame();
  const land = progress(frame, at, 12, EASE_OUT);
  const move = progress(frame, at + 22, 18, EASE_OUT);
  const size = 190 - move * 128;
  return (
    <div
      style={{
        position: 'absolute',
        left: 960 - move * 880,
        top: 540 - move * 470,
        transform: `translate(${-50 + move * 50}%, ${-50 + move * 50}%)`,
        fontFamily: font.serif,
        fontSize: size,
        lineHeight: 1,
        color: color.ink,
        opacity: land,
        filter: `blur(${(1 - land) * 14}px)`,
        whiteSpace: 'nowrap',
        zIndex: 40,
      }}
    >
      {word}
      <span style={{ color: color.amber }}>.</span>
    </div>
  );
}

/** Hides a scene's content until the chapter word has moved out of the way. */
export function afterWord(at = 0): number {
  return at + 30;
}

/** Amber primary button, as .btn.primary. */
export function Button({
  children,
  pressed = 0,
  style,
  secondary = false,
}: {
  children: ReactNode;
  pressed?: number;
  style?: CSSProperties;
  secondary?: boolean;
}): React.JSX.Element {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        height: 52,
        padding: '0 22px',
        borderRadius: radius.control * 1.5,
        background: secondary ? color.card : color.amber,
        boxShadow: secondary ? shadow.card : 'none',
        color: color.onAmber,
        fontFamily: font.sans,
        fontSize: 20,
        fontWeight: secondary ? 500 : 600,
        transform: `scale(${1 - pressed * 0.05})`,
        filter: `brightness(${1 - pressed * 0.06})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/**
 * A checkbox as the app draws one: an empty square with a visible edge when
 * off, amber with a check when on. `on` may be fractional to animate the fill.
 */
export function Checkbox({ on, size = 28 }: { on: number; size?: number }): React.JSX.Element {
  const filled = on >= 0.5;
  return (
    <span
      style={{
        flex: 'none',
        width: size,
        height: size,
        borderRadius: size * 0.25,
        display: 'grid',
        placeItems: 'center',
        background: filled ? color.amber : color.card,
        boxShadow: filled ? 'none' : `inset 0 0 0 2px ${color.boxEdge}`,
        scale: String(1 + Math.sin(Math.min(1, on) * Math.PI) * 0.15),
      }}
    >
      {filled ? <Check size={size * 0.62} weight="bold" color={color.onAmber} /> : null}
    </span>
  );
}
