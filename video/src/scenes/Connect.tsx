import { CaretDown, PlayCircle } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { RUN } from '../data';
import { progress } from '../lib/motion';
import { color, font, radius } from '../theme';
import { cue, type Beats } from '../timeline';
import { Cursor, pressAmount, type CursorKey } from '../ui/Cursor';
import { afterWord, Button, Card, Checkbox, Connector, Logo, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 20, fontWeight: 500 }}>{label}</div>
      <div
        style={{
          height: 54,
          borderRadius: radius.control * 1.5,
          background: color.well,
          display: 'flex',
          alignItems: 'center',
          padding: '0 18px',
          fontFamily: mono ? font.mono : font.sans,
          fontSize: 21,
        }}
      >
        {value}
        <CaretDown size={20} style={{ marginLeft: 'auto' }} color={color.muted} />
      </div>
    </div>
  );
}

/** Sign in, give Guardian access to one repository, start a run. */
export function Connect({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const signIn = usePop(afterWord());
  const clickSignIn = cue(beats, 'signin', 'then') - 6;
  const access = usePop(cue(beats, 'signin', 'choose which'));
  const tickRepo = cue(beats, 'signin', 'may look at');
  const swap = cue(beats, 'start') - 14;
  const out = progress(frame, swap, 16);
  const form = usePop(swap + 8);
  const tickEmail = cue(beats, 'start', 'ask for an email');
  const clickStart = cue(beats, 'start', 'press start') + 4;
  const started = usePop(clickStart + 10);

  const keys: CursorKey[] = [
    { at: afterWord() + 10, x: 900, y: 900 },
    { at: clickSignIn, x: 560, y: 616, click: true },
    { at: clickSignIn + 30, x: 760, y: 820 },
    { at: tickRepo - 18, x: 1084, y: 545 },
    { at: tickRepo, x: 1084, y: 545, click: true },
    { at: swap + 30, x: 1100, y: 840 },
    { at: tickEmail, x: 624, y: 640, click: true },
    { at: clickStart - 16, x: 1228, y: 712 },
    { at: clickStart, x: 1228, y: 712, click: true },
  ];
  const emailOn = frame >= tickEmail + 2 ? 1 : 0;
  const repoOn = frame >= tickRepo + 2 ? 1 : 0;

  return (
    <AbsoluteFill style={{ background: color.canvas }}>

      <div style={{ opacity: 1 - out, transform: `translateX(${-out * 80}px)` }}>
        <Card appear={signIn} style={{ left: 250, top: 330, width: 620, padding: 44, display: 'flex', flexDirection: 'column', gap: 22 }}>
          <Logo size={30} />
          <div style={{ fontSize: 40, fontWeight: 600, letterSpacing: '-0.01em' }}>Sign in to Guardian</div>
          <div style={{ fontSize: 21, lineHeight: 1.45, color: color.muted }}>
            Guardian checks your code, fixes what is risky, proves each fix, and hands you the changes to approve.
          </div>
          <Button pressed={pressAmount(keys, frame, clickSignIn)} style={{ width: '100%' }}>
            Sign in with GitHub
          </Button>
        </Card>

        <Connector from={[870, 560]} to={[1010, 560]} at={cue(beats, 'signin', 'choose which') - 6} />

        <Card appear={access} style={{ left: 1010, top: 380, width: 640, padding: 40 }}>
          <div style={{ fontSize: 18, color: color.muted, marginBottom: 6 }}>Projects Guardian may look at</div>
          <div style={{ fontSize: 30, fontWeight: 600, marginBottom: 26 }}>Only the ones you pick</div>
          {[RUN.repo, 'arham777/Kiroween'].map((repo, i) => {
            const on = i === 0 ? repoOn : 0;
            return (
              <div
                key={repo}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  height: 62,
                  padding: '0 16px',
                  borderRadius: 10,
                  background: on ? color.amberSoft : 'transparent',
                  fontFamily: font.mono,
                  fontSize: 22,
                  color: i === 0 ? color.ink : color.faint,
                }}
              >
                <Checkbox on={progress(frame, tickRepo, 8) * on} />
                {repo}
              </div>
            );
          })}
        </Card>
      </div>

      <Card appear={form} style={{ left: 560, top: 230, width: 800, padding: 48, display: 'flex', flexDirection: 'column', gap: 30 }}>
        <div>
          <div style={{ fontSize: 40, fontWeight: 600 }}>New run</div>
          <div style={{ fontSize: 20, color: color.muted, marginTop: 8 }}>
            Nothing changes in your code until you approve it.
          </div>
        </div>
        <Field label="Project" value={RUN.repo} />
        <Field label="Version to check" value={RUN.branch} mono />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 21 }}>
          <Checkbox on={progress(frame, tickEmail, 8) * emailOn} />
          Email me when it finishes
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 14 }}>
          <Button secondary>Cancel</Button>
          <Button pressed={pressAmount(keys, frame, clickStart)}>
            <PlayCircle size={24} weight="fill" />
            Start run
          </Button>
        </div>
      </Card>

      <Card
        appear={started}
        style={{
          left: 1390,
          top: 760,
          padding: '20px 26px',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontSize: 22,
          fontWeight: 500,
        }}
      >
        <span style={{ width: 12, height: 12, borderRadius: 6, background: color.amber }} />
        Run #{RUN.id} started
      </Card>

      <Cursor keys={keys} appearAt={afterWord() + 10} />
      <Sfx name="click" at={clickSignIn} />
      <Sfx name="swoosh" at={cue(beats, 'signin', 'choose which')} />
      <Sfx name="check" at={tickRepo} />
      <Sfx name="whoosh" at={swap} />
      <Sfx name="check" at={tickEmail} />
      <Sfx name="select" at={clickStart} />
      <Sfx name="ping" at={clickStart + 12} />
    </AbsoluteFill>
  );
}
