import { Img, staticFile, useCurrentFrame } from 'remotion';
import { tween } from '../lib/motion';
import { color, font, shadow } from '../theme';
import { Card } from './kit';

/** A focus point on the screenshot, as fractions of its width and height, reached at frame `at`. */
export interface Focus {
  at: number;
  x: number;
  y: number;
  zoom: number;
}

/**
 * A real screenshot of the live product inside a plain browser frame, with a
 * slow camera move between focus points. Proof that the rebuilt scenes are real.
 */
export function Shot({
  file,
  url,
  focus,
  appear,
  left,
  top,
  width,
  height,
}: {
  file: string;
  url: string;
  focus: Focus[];
  appear: number;
  left: number;
  top: number;
  width: number;
  height: number;
}): React.JSX.Element {
  const frame = useCurrentFrame();
  const at = focus.map((f) => f.at);
  const pick = (k: 'x' | 'y' | 'zoom'): number =>
    focus.length === 1 ? focus[0][k] : tween(frame, at, focus.map((f) => f[k]));
  const zoom = pick('zoom');
  const bar = 44;
  const viewH = height - bar;
  // The image is 16:9; fit it to the frame width, then zoom and pan inside the window.
  const imgW = width * zoom;
  const imgH = (width * 9) / 16 * zoom;
  const x = Math.min(0, Math.max(width - imgW, width / 2 - pick('x') * imgW));
  const y = Math.min(0, Math.max(viewH - imgH, viewH / 2 - pick('y') * imgH));

  return (
    <Card appear={appear} style={{ left, top, width, height, overflow: 'hidden', boxShadow: shadow.float }}>
      <div
        style={{
          height: bar,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 16px',
          background: color.well,
          fontFamily: font.sans,
        }}
      >
        {['#e5e5e3', '#e5e5e3', '#e5e5e3'].map((c, i) => (
          <span key={i} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />
        ))}
        <span
          style={{
            marginLeft: 14,
            padding: '5px 14px',
            borderRadius: 8,
            background: color.card,
            fontSize: 15,
            color: color.muted,
          }}
        >
          {url}
        </span>
        <span
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 14,
            fontWeight: 600,
            color: color.positive.ink,
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 4, background: color.positive.ink }} />
          Live
        </span>
      </div>
      <div style={{ position: 'relative', width, height: viewH, overflow: 'hidden' }}>
        <Img
          src={staticFile(`shots/${file}`)}
          style={{ position: 'absolute', left: x, top: y, width: imgW, height: imgH }}
        />
      </div>
    </Card>
  );
}
