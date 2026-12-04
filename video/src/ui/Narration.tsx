import { Audio } from '@remotion/media';
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { progress } from '../lib/motion';
import { color, font, VIDEO } from '../theme';
import { audioFrames, lead, type Beats } from '../timeline';
import { VOICE_LINES } from '../voiceover/lines';

/** Splits a line into sentence-sized subtitle chunks. */
function chunks(text: string): string[] {
  return text.match(/[^.?!]+[.?!]+/g)?.map((s) => s.trim()) ?? [text];
}

const PORTRAIT = VIDEO.height > VIDEO.width;

/** One subtitle at a time, each held for its share of the spoken clip. Rendered inside the voice's Sequence. */
function Subtitle({ text, frames }: { text: string; frames: number }): React.JSX.Element | null {
  const frame = useCurrentFrame();
  const parts = chunks(text);
  const total = parts.reduce((s, p) => s + p.length, 0);
  let start = 0;
  for (const part of parts) {
    const length = (part.length / total) * frames;
    if (frame < start + length || part === parts[parts.length - 1]) {
      const fadeIn = progress(frame, start, 6);
      const fadeOut = 1 - progress(frame, frames + 4, 8);
      const opacity = Math.min(fadeIn, fadeOut);
      if (opacity <= 0) return null;
      return (
        <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: PORTRAIT ? 128 : 40 }}>
          <div
            style={{
              maxWidth: PORTRAIT ? 900 : 1300,
              padding: '12px 26px',
              borderRadius: 18,
              background: 'rgba(255, 255, 255, 0.96)',
              color: color.ink,
              fontFamily: font.sans,
              fontSize: PORTRAIT ? 38 : 31,
              fontWeight: 500,
              lineHeight: 1.35,
              textAlign: 'center',
              letterSpacing: '-0.01em',
              opacity,
              transform: `translateY(${(1 - fadeIn) * 8}px)`,
              boxShadow: '0 0 0 1px rgba(20,20,19,0.08), 0 14px 30px -12px rgba(20,20,19,0.35)',
            }}
          >
            {part}
          </div>
        </AbsoluteFill>
      );
    }
    start += length;
  }
  return null;
}

/** Voice and subtitles for every beat of a chapter, each starting after its beat's lead-in. */
export function Narration({ beats, subtitles = true }: { beats: Beats; subtitles?: boolean }): React.JSX.Element {
  return (
    <>
      {Object.values(beats).map((beat) => {
        const line = VOICE_LINES.find((l) => l.id === beat.id);
        if (!line) throw new Error(`No voice line for beat "${beat.id}"`);
        return (
          <Sequence key={beat.id} from={beat.start + lead(beat.id)} name={`vo:${beat.id}`} layout="none">
            <Audio src={staticFile(`voiceover/${beat.id}.wav`)} />
            {subtitles ? <Subtitle text={line.text} frames={audioFrames(beat.id)} /> : null}
          </Sequence>
        );
      })}
    </>
  );
}
