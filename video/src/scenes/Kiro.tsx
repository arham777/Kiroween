import { Check, FileText, Lightning, Path } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { KIRO } from '../data';
import { progress } from '../lib/motion';
import { color, font } from '../theme';
import { cue, type Beats } from '../timeline';
import { Card, Checkbox, Connector, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

/** Real ticked tasks from .kiro/specs/guardian-core/tasks.md, shortened. */
const TASKS = [
  'D3. Worker: picks up each run and reports progress',
  'D4. Pipeline: learn → check → fix → prove',
  'D5. Web: New run, Run detail with live log',
  'D6b. Run report popup + PDF download',
  'D7. Deploy: Neon, Oracle VM, Vercel',
];
const STEERING_NOTES: Record<string, string> = {
  'architecture.md': 'Layers, the web ↔ worker contract',
  'coding-standards.md': 'For every author: human, Kiro, Claude Code',
  'ui-design.md': 'Tokens, cards, icons for web/**',
};

const W = 500;
const XS = [150, 710, 1270];
const TOP = 250;

function Column({
  x,
  appear,
  Icon,
  title,
  path,
  children,
}: {
  x: number;
  appear: number;
  Icon: typeof Check;
  title: string;
  path: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <Card appear={appear} style={{ left: x, top: TOP, width: W, height: 560, padding: 34 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: font.serif, fontSize: 54, lineHeight: 1 }}>
        <Icon size={46} weight="duotone" color={color.amberInk} style={{ flex: 'none' }} />
        {title}
        <span style={{ color: color.amber, marginLeft: -12 }}>.</span>
      </div>
      <div style={{ fontFamily: font.mono, fontSize: 18, color: color.muted, margin: '16px 0 20px' }}>{path}</div>
      {children}
    </Card>
  );
}

/** How Kiro drove the build: specs, steering and hooks, as committed in the repo. */
export function Kiro({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const specsAt = cue(beats, 'kiro', 'Specs');
  const steerAt = cue(beats, 'kiro', 'Steering');
  const hooksAt = cue(beats, 'kiro', 'Hooks');
  const tickAt = cue(beats, 'kiro', 'task list');
  const specs = usePop(specsAt - 4);
  const steer = usePop(steerAt - 4);
  const hooks = usePop(hooksAt - 4);
  const claudeAt = cue(beats, 'claude') - 6;
  const claude = usePop(claudeAt);
  const lift = progress(frame, claudeAt - 10, 18);

  return (
    <AbsoluteFill style={{ background: color.canvas }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-lift * 60}px)` }}>
        <Column x={XS[0]} appear={specs} Icon={FileText} title="Specs" path=".kiro/specs/guardian-core/">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
            {KIRO.specs.slice(0, 3).map((f) => (
              <span key={f} style={{ fontFamily: font.mono, fontSize: 16, padding: '5px 10px', borderRadius: 8, background: color.well }}>
                {f}
              </span>
            ))}
          </div>
          {TASKS.map((task, i) => {
            const on = frame >= tickAt + i * 7;
            return (
              <div key={task} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', fontSize: 18 }}>
                <Checkbox on={progress(frame, tickAt + i * 7, 8) * (on ? 1 : 0)} size={24} />
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task}</span>
              </div>
            );
          })}
          <div style={{ fontSize: 19, color: color.amberInk, fontWeight: 600, marginTop: 10 }}>
            {Math.round(progress(frame, tickAt, 40) * KIRO.tasksDone)} tasks ticked
          </div>
        </Column>

        <Column x={XS[1]} appear={steer} Icon={Path} title="Steering" path=".kiro/steering/">
          {KIRO.steering.map((f, i) => (
            <div
              key={f}
              style={{
                padding: '16px 18px',
                borderRadius: 12,
                background: color.well,
                marginBottom: 12,
                opacity: progress(frame, steerAt + i * 6, 10),
              }}
            >
              <div style={{ fontFamily: font.mono, fontSize: 20, fontWeight: 500 }}>{f}</div>
              <div style={{ fontSize: 17, color: color.muted, marginTop: 6 }}>{STEERING_NOTES[f]}</div>
            </div>
          ))}
        </Column>

        <Column x={XS[2]} appear={hooks} Icon={Lightning} title="Hooks" path=".kiro/hooks/">
          {KIRO.hooks.map((h, i) => (
            <div
              key={h.file}
              style={{
                padding: '16px 18px',
                borderRadius: 12,
                background: color.well,
                marginBottom: 12,
                opacity: progress(frame, hooksAt + i * 6, 10),
              }}
            >
              <div style={{ fontFamily: font.mono, fontSize: 18, fontWeight: 500 }}>{h.file}</div>
              <div style={{ fontFamily: font.mono, fontSize: 16, color: color.amberInk, marginTop: 8 }}>{h.does}</div>
            </div>
          ))}
          <div style={{ fontSize: 18, color: color.muted, marginTop: 8, lineHeight: 1.45 }}>
            Code from any tool is checked the moment it is saved.
          </div>
        </Column>
      </div>

      <Connector from={[XS[0] + W / 2, TOP + 560 - lift * 60]} to={[XS[0] + W / 2 + 140, 900]} at={claudeAt} bend={0.2} />
      <Card
        appear={claude}
        style={{ left: XS[0] + W / 2 + 140, top: 862, padding: '18px 26px', fontSize: 23, fontWeight: 500, display: 'flex', gap: 12, alignItems: 'center' }}
      >
        Claude Code implemented the tasks in these specs.
      </Card>

      <Sfx name="swoosh" at={specsAt - 4} />
      <Sfx name="swoosh" at={steerAt - 4} />
      <Sfx name="swoosh" at={hooksAt - 4} />
      {TASKS.map((t, i) => (
        <Sfx key={t} name="check" at={tickAt + i * 7} volume={0.3} />
      ))}
      <Sfx name="pop" at={claudeAt} />
    </AbsoluteFill>
  );
}
