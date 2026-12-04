import { MagnifyingGlass, TestTube, ThumbsUp, Wrench } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { RUN } from '../data';
import { progress } from '../lib/motion';
import { color, font } from '../theme';
import { cue, type Beats } from '../timeline';
import { Card, Logo, LogoMark, RiseText, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

const PIECES = [
  { label: 'Finds the problem', note: 'against your own rules', phrase: 'finds the problem', Icon: MagnifyingGlass, x: 230, y: 230 },
  { label: 'Fixes it', note: 'the smallest safe change', phrase: 'fixes it', Icon: Wrench, x: 1230, y: 230 },
  { label: 'Proves the fix', note: 'your tests + a second check', phrase: 'proves the fix', Icon: TestTube, x: 230, y: 700 },
  { label: 'You approve', note: 'nothing changes without you', phrase: 'hands it to you', Icon: ThumbsUp, x: 1230, y: 700 },
] as const;
const CENTER = { x: 960, y: 520 };

/** The four things Guardian does come together into one product, then the name and the link. */
export function Outro({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const stitchAt = cue(beats, 'outro', 'to approve');
  const nameAt = cue(beats, 'outro', 'Guardian.');
  const liveAt = cue(beats, 'outro', 'Try it live');
  const join = progress(frame, stitchAt, 24);
  const mark = usePop(stitchAt + 18);
  const settle = progress(frame, nameAt - 6, 22);
  const url = usePop(liveAt);

  return (
    <AbsoluteFill style={{ background: color.canvas }}>
      {PIECES.map(({ label, note, phrase, Icon, x, y }) => {
        const p = usePop(cue(beats, 'outro', phrase));
        const w = 460;
        const cx = x + (CENTER.x - w / 2 - x) * join;
        const cy = y + (CENTER.y - 60 - y) * join;
        return (
          <Card
            key={label}
            appear={p}
            style={{
              left: cx,
              top: cy,
              width: w,
              padding: '26px 30px',
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              opacity: Math.min(p * 1.4, 1 - join),
              scale: String(1 - join * 0.5),
            }}
          >
            <Icon size={52} weight="duotone" color={color.amberInk} style={{ flex: 'none' }} />
            <div>
              <div style={{ fontSize: 28, fontWeight: 600 }}>{label}</div>
              <div style={{ fontSize: 19, color: color.muted, marginTop: 4 }}>{note}</div>
            </div>
          </Card>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: CENTER.x,
          top: CENTER.y - settle * 170,
          transform: 'translate(-50%, -50%)',
          scale: String(mark * (1 - settle * 0.45)),
          opacity: mark * (1 - settle),
        }}
      >
        <LogoMark size={260} />
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 300,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 40,
          opacity: settle,
        }}
      >
        <div style={{ scale: String(0.9 + settle * 0.1) }}>
          <Logo size={96} />
        </div>
        <RiseText text="Finds it. Fixes it. Proves it." at={nameAt + 22} size={92} serif circle={4} />
        <div
          style={{
            marginTop: 20,
            padding: '16px 30px',
            borderRadius: 999,
            background: color.ink,
            color: '#fff',
            fontFamily: font.mono,
            fontSize: 30,
            opacity: url,
            scale: String(0.9 + url * 0.1),
          }}
        >
          {RUN.url}
        </div>
        <div style={{ fontSize: 20, color: color.muted, opacity: url }}>Kiroween 2026 · Frankenstein</div>
      </div>

      {PIECES.map(({ phrase }) => (
        <Sfx key={phrase} name="swoosh" at={cue(beats, 'outro', phrase)} />
      ))}
      <Sfx name="transition" at={stitchAt - 6} />
      <Sfx name="logo" at={stitchAt + 14} length={240} />
            <Sfx name="select" at={liveAt} />
    </AbsoluteFill>
  );
}
