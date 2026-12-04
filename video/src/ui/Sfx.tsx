import { Audio } from '@remotion/media';
import { interpolate, Sequence, staticFile } from 'remotion';

/**
 * Sound effects from Mixkit (free licence: commercial and YouTube use, no
 * credit needed), converted to WAV in public/sfx. Each name is one file.
 */
const VOLUME = {
  click: 0.55,
  check: 0.5,
  select: 0.45,
  whoosh: 0.3,
  swoosh: 0.35,
  transition: 0.32,
  typing: 0.22,
  glitch: 0.4,
  error: 0.35,
  denied: 0.35,
  success: 0.38,
  ping: 0.45,
  hit: 0.5,
  logo: 0.55,
  drone: 0.35,
  pop: 0.35,
} as const;

export type SfxName = keyof typeof VOLUME;

/**
 * A sound at frame `at`. `length` cuts long files (typing, drone) short with a
 * quick fade, so a sound never outlives the action it belongs to.
 */
export function Sfx({
  name,
  at,
  volume,
  length = 90,
}: {
  name: SfxName;
  at: number;
  volume?: number;
  length?: number;
}): React.JSX.Element {
  const level = volume ?? VOLUME[name];
  return (
    <Sequence from={Math.max(0, Math.round(at))} durationInFrames={length} layout="none" name={`sfx:${name}`}>
      <Audio
        src={staticFile(`sfx/${name}.wav`)}
        volume={(f) =>
          interpolate(f, [0, 2, length - 8, length], [0, level, level, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        }
      />
    </Sequence>
  );
}
