/**
 * Downloads the video's sound effects and music from Mixkit (free licence:
 * commercial and YouTube use, no credit) and converts them to 48 kHz WAV.
 *
 *   pnpm sfx
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { SfxName } from '../src/ui/Sfx';

const SFX: Record<SfxName, number> = {
  click: 2568,
  check: 1120,
  select: 3124,
  whoosh: 1490,
  swoosh: 3005,
  transition: 1492,
  typing: 1396,
  glitch: 2946,
  error: 2569,
  denied: 946,
  success: 2870,
  ping: 2354,
  hit: 1143,
  logo: 2900,
  drone: 686,
  pop: 2356,
};
/** "Vastness" by Andrew Ev: slow ambient, long enough for the whole video. */
const MUSIC_ID = 184;

async function fetchAsWav(url: string, out: string): Promise<void> {
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const mp3 = `${out}.mp3`;
  writeFileSync(mp3, Buffer.from(await response.arrayBuffer()));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', mp3, '-ar', '48000', '-ac', '2', out]);
  console.log(`  ${out}`);
}

async function main(): Promise<void> {
  mkdirSync('public/sfx', { recursive: true });
  mkdirSync('public/music', { recursive: true });
  for (const [name, id] of Object.entries(SFX)) {
    await fetchAsWav(`https://assets.mixkit.co/active_storage/sfx/${id}/${id}-preview.mp3`, `public/sfx/${name}.wav`);
  }
  await fetchAsWav(`https://assets.mixkit.co/music/${MUSIC_ID}/${MUSIC_ID}.mp3`, 'public/music/track.wav');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
