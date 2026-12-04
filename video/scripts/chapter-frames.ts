// Prints chapter start frames and the total, to pick frames for `pnpm stills`.
import { CHAPTERS, chapterLength, chapterStart, TOTAL_FRAMES } from '../src/timeline';

for (const c of CHAPTERS) console.log(c.id.padEnd(8), chapterStart(c.id), chapterLength(c.beats));
console.log('total', TOTAL_FRAMES, `${(TOTAL_FRAMES / 30).toFixed(1)} s`);
