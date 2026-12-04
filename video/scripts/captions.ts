// Writes out/guardian-demo.srt for YouTube from the same lines and timings as the burned-in subtitles.
import { mkdirSync, writeFileSync } from 'node:fs';
import { VIDEO } from '../src/theme';
import { audioFrames, CHAPTERS, chapterBeats, chapterStart, lead } from '../src/timeline';
import { VOICE_LINES } from '../src/voiceover/lines';

const stamp = (frame: number): string => {
  const ms = Math.round((frame / VIDEO.fps) * 1000);
  const pad = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
};

const cues: string[] = [];
for (const chapter of CHAPTERS) {
  const beats = chapterBeats(chapter.beats);
  for (const beat of Object.values(beats)) {
    const text = VOICE_LINES.find((l) => l.id === beat.id)?.text ?? '';
    const parts = text.match(/[^.?!]+[.?!]+/g)?.map((s) => s.trim()) ?? [text];
    const total = parts.reduce((s, p) => s + p.length, 0);
    let at = chapterStart(chapter.id) + beat.start + lead(beat.id);
    for (const part of parts) {
      const length = (part.length / total) * audioFrames(beat.id);
      cues.push(`${cues.length + 1}\n${stamp(at)} --> ${stamp(at + length)}\n${part}\n`);
      at += length;
    }
  }
}
mkdirSync('out', { recursive: true });
writeFileSync('out/guardian-demo.srt', cues.join('\n'));
console.log(`out/guardian-demo.srt, ${cues.length} cues`);
