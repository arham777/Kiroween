import type { ComponentType } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { loadFonts } from './fonts';
import { progress, tween } from './lib/motion';
import { SCENES } from './scenes';
import { color } from './theme';
import {
  audioFrames,
  CHAPTERS,
  chapterBeats,
  chapterLength,
  chapterStart,
  lead,
  TOTAL_FRAMES,
  TRANSITION,
  type Beats,
  type ChapterId,
} from './timeline';
import { ChapterWord } from './ui/kit';
import { Music, type Span } from './ui/Music';
import { Narration } from './ui/Narration';
import { Wipe } from './ui/Wipe';

loadFonts();

/** The serif verb each chapter opens with; the hook, intro and outro carry their own titles. */
const WORDS: Partial<Record<ChapterId, string>> = {
  connect: 'Connect',
  learn: 'Learn',
  find: 'Find',
  fix: 'Fix',
  prove: 'Prove',
  ship: 'Ship',
  kiro: 'Built with Kiro',
};

/** Chapters whose words are already on screen as a title, so subtitles would repeat them. */
const NO_SUBTITLES: readonly ChapterId[] = ['intro'];

/**
 * One chapter: fades in over the one before, and its content sits under a slow
 * camera push (bigger than drawn, creeping closer) while the chapter word stays put.
 */
function Chapter({
  id,
  length,
  Scene,
  beats,
}: {
  id: ChapterId;
  length: number;
  Scene: ComponentType<{ beats: Beats }>;
  beats: Beats;
}): React.JSX.Element {
  const frame = useCurrentFrame();
  const first = id === 'hook' || id === 'intro';
  const opacity = first ? 1 : progress(frame, 0, TRANSITION);
  const word = WORDS[id];
  const push = word ? tween(frame, [0, length], [1.08, 1.12]) : 1;
  return (
    <AbsoluteFill style={{ opacity }}>
      <AbsoluteFill style={{ scale: String(push), transformOrigin: '50% 46%' }}>
        <Scene beats={beats} />
      </AbsoluteFill>
      {word ? <ChapterWord word={word} /> : null}
      <Narration beats={beats} subtitles={!NO_SUBTITLES.includes(id)} />
    </AbsoluteFill>
  );
}

/** Every stretch of narration in whole-video frames, so the music can dip under it. */
function speechSpans(): Span[] {
  return CHAPTERS.flatMap((chapter) =>
    Object.values(chapterBeats(chapter.beats)).map((beat) => {
      const from = chapterStart(chapter.id) + beat.start + lead(beat.id);
      return { from, to: from + audioFrames(beat.id) };
    }),
  );
}

export function GuardianDemo(): React.JSX.Element {
  const introAt = chapterStart('intro');
  return (
    <AbsoluteFill style={{ background: color.canvas }}>
      {CHAPTERS.map((chapter) => (
        <Sequence
          key={chapter.id}
          from={chapterStart(chapter.id)}
          durationInFrames={chapterLength(chapter.beats)}
          name={chapter.id}
        >
          <Chapter
            id={chapter.id}
            length={chapterLength(chapter.beats)}
            Scene={SCENES[chapter.id]}
            beats={chapterBeats(chapter.beats)}
          />
        </Sequence>
      ))}
      <Wipe at={introAt + TRANSITION / 2} />
      <Music from={introAt} swellAt={chapterStart('outro')} end={TOTAL_FRAMES} speech={speechSpans()} />
    </AbsoluteFill>
  );
}
