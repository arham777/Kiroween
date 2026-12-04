import { ArrowsClockwise, Check, MagnifyingGlass, SealCheck, TestTube, X } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FINDINGS } from '../data';
import { progress } from '../lib/motion';
import { color, font } from '../theme';
import { cue, type Beats } from '../timeline';
import { afterWord, Card, Connector, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

const TESTS = FINDINGS[0].tests;
const CARD_W = 470;
const XS = [170, 725, 1280];
const TOP = 330;

function Step({
  x,
  appear,
  Icon,
  title,
  children,
}: {
  x: number;
  appear: number;
  Icon: typeof Check;
  title: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <Card appear={appear} style={{ left: x, top: TOP, width: CARD_W, height: 360, padding: 36 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 28, fontWeight: 600, marginBottom: 26 }}>
        <Icon size={44} weight="duotone" color={color.amberInk} style={{ flex: 'none' }} />
        {title}
      </div>
      {children}
    </Card>
  );
}

/** A fix counts only after the repo's own tests pass and a re-scan stops reporting it. Hiding it is rejected. */
export function Prove({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const testsAt = cue(beats, 'prove', 'own tests run');
  const rescanAt = cue(beats, 'prove', 'checked again');
  const goneAt = cue(beats, 'prove', 'has to be gone');
  const tests = usePop(Math.min(afterWord(), testsAt - 6));
  const rescan = usePop(rescanAt - 6);
  const verdict = usePop(goneAt);
  const passed = Math.round(progress(frame, testsAt, 36) * TESTS);
  const clean = frame >= rescanAt + 30;

  const hideAt = cue(beats, 'retry', 'only hides');
  const rejectAt = cue(beats, 'retry', 'rejected');
  const againAt = cue(beats, 'retry', 'tries again');
  const lift = progress(frame, hideAt - 12, 18);
  const nosec = usePop(hideAt);
  const stamp = usePop(rejectAt);
  const retry = usePop(againAt);
  const attempt = frame >= againAt + 30 ? 2 : 1;

  return (
    <AbsoluteFill style={{ background: color.canvas }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - lift * 0.4, filter: `blur(${lift * 1.5}px)`, transform: `translateY(${-lift * 120}px) scale(${1 - lift * 0.14})` }}>
        <Step x={XS[0]} appear={tests} Icon={TestTube} title="Your own tests">
          <div style={{ fontSize: 20, color: color.muted, marginBottom: 18 }}>The checks your team already wrote</div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 22 }}>
            {Array.from({ length: TESTS }, (_, i) => (
              <span
                key={i}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  display: 'grid',
                  placeItems: 'center',
                  background: i < passed ? color.positive.fill : color.card,
                  boxShadow: i < passed ? 'none' : `inset 0 0 0 2px ${color.boxEdge}`,
                }}
              >
                {i < passed ? <Check size={22} weight="bold" color={color.positive.ink} /> : null}
              </span>
            ))}
          </div>
          <div style={{ fontSize: 44, fontWeight: 600 }}>
            {passed} <span style={{ fontSize: 24, fontWeight: 500, color: color.muted }}>passed</span>
          </div>
        </Step>
        <Connector from={[XS[0] + CARD_W, TOP + 180]} to={[XS[1], TOP + 180]} at={rescanAt - 12} />

        <Step x={XS[1]} appear={rescan} Icon={MagnifyingGlass} title="Check again">
          <div style={{ fontSize: 20, color: color.muted, marginBottom: 18 }}>The same check that found it</div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '16px 18px',
              borderRadius: 12,
              background: clean ? color.positive.fill : color.well,
              color: clean ? color.positive.ink : color.muted,
              fontSize: 22,
              fontWeight: 500,
            }}
          >
            {clean ? <Check size={24} weight="bold" /> : null}
            {clean ? 'Problem gone' : 'Checking…'}
          </div>
        </Step>
        <Connector from={[XS[1] + CARD_W, TOP + 180]} to={[XS[2], TOP + 180]} at={goneAt - 12} />

        <Step x={XS[2]} appear={verdict} Icon={SealCheck} title="Verified">
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '14px 20px',
              borderRadius: 12,
              background: color.positive.fill,
              color: color.positive.ink,
              fontSize: 26,
              fontWeight: 600,
              scale: String(0.9 + verdict * 0.1),
            }}
          >
            <SealCheck size={30} weight="fill" /> Fix verified
          </div>
          <div style={{ fontSize: 20, color: color.muted, marginTop: 20, lineHeight: 1.5 }}>
            {TESTS} tests passed · problem gone
            <br />
            Ready for your review
          </div>
        </Step>
      </div>

      <Card appear={nosec} style={{ left: 300, top: 600, width: 1320, padding: '30px 36px' }}>
        <div style={{ fontSize: 20, color: color.muted, marginBottom: 14 }}>A fix that only hides the finding</div>
        <div style={{ fontFamily: font.mono, fontSize: 22, whiteSpace: 'pre', padding: '14px 16px', borderRadius: 10, background: color.diff.del }}>
          {'    return subprocess.run(f"tar -czf backup.tgz {folder}", shell=True)  '}
          <span style={{ background: color.mix(color.critical.ink, 22, color.diff.del), padding: '2px 6px', borderRadius: 4 }}># nosec</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 20 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 18px',
              borderRadius: 10,
              background: color.critical.fill,
              color: color.critical.ink,
              fontSize: 24,
              fontWeight: 700,
              opacity: stamp,
              scale: String(1.4 - stamp * 0.4),
              rotate: '-3deg',
            }}
          >
            <X size={24} weight="bold" /> Rejected
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 22,
              color: color.amberInk,
              fontWeight: 500,
              opacity: retry,
            }}
          >
            <ArrowsClockwise size={24} weight="bold" style={{ rotate: `${progress(frame, againAt, 30) * 360}deg` }} />
            Retry {attempt} of 2
          </span>
        </div>
      </Card>

      <Sfx name="swoosh" at={testsAt - 6} />
      {Array.from({ length: TESTS }, (_, i) => (
        <Sfx key={i} name="check" at={testsAt + ((i + 1) * 36) / TESTS} volume={0.35} />
      ))}
      <Sfx name="select" at={rescanAt + 30} />
      <Sfx name="success" at={goneAt + 4} />
      <Sfx name="whoosh" at={hideAt - 6} />
      <Sfx name="denied" at={rejectAt} length={50} />
      <Sfx name="click" at={againAt} />
      <Sfx name="click" at={againAt + 30} />
    </AbsoluteFill>
  );
}
