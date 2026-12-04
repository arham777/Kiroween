import { Audio } from '@remotion/media';
import { interpolate, Sequence, staticFile } from 'remotion';

/** A stretch of narration, in whole-video frames. */
export interface Span {
  from: number;
  to: number;
}

const BED = 0.26;
const DUCKED = 0.11;
const SWELL = 0.34;
const DUCK_RAMP = 8;

/**
 * The music (public/music/track.wav: "Vastness" by Andrew Ev from Mixkit, free
 * licence, YouTube use without credit). It comes in on the light cut after the
 * hook, dips under every line of narration, swells at the logo and fades out.
 */
export function Music({
  from,
  swellAt,
  end,
  speech,
}: {
  from: number;
  swellAt: number;
  end: number;
  speech: Span[];
}): React.JSX.Element {
  const stop = end - from;
  const duck = (frame: number): number => {
    let amount = 0;
    for (const s of speech) {
      const d = interpolate(frame, [s.from - DUCK_RAMP, s.from, s.to, s.to + DUCK_RAMP * 2], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      amount = Math.max(amount, d);
    }
    return amount;
  };
  return (
    <Sequence from={from} name="music" layout="none">
      <Audio
        src={staticFile('music/track.wav')}
        volume={(f) => {
          const frame = f + from;
          const base = frame >= swellAt ? SWELL : BED;
          const level = base - (base - DUCKED) * duck(frame);
          const fade = interpolate(f, [0, 24, stop - 45, stop], [0, 1, 1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return level * fade;
        }}
      />
    </Sequence>
  );
}
