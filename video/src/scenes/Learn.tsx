import { FileCode, FileText, FolderSimple } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { RULES, RUN } from '../data';
import { progress, typed } from '../lib/motion';
import { color } from '../theme';
import { cue, type Beats } from '../timeline';
import { Card, Checkbox, Connector, LogoMark, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

const SOURCES = [
  { name: 'README', note: "The team's written rules", Icon: FileText, phrase: 'Teams write down' },
  { name: 'Team guides', note: 'Extra rule files, if any', Icon: FolderSimple, phrase: 'how code should be written' },
  { name: `${RUN.files} code files`, note: 'What gets checked', Icon: FileCode, phrase: 'Guardian turns' },
] as const;

const SRC_X = 170;
const SRC_W = 470;
const SRC_TOP = 290;
const SRC_GAP = 175;
const HUB = { x: 760, y: 465, w: 230 };
const RULES_X = 1100;

/** Where the rules come from: the repo's own docs, turned into a checklist by one model call. */
export function Learn({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const hubAt = cue(beats, 'learn', 'Guardian turns');
  const listAt = cue(beats, 'learn', 'checklist');
  const hub = usePop(hubAt);
  const list = usePop(listAt);
  const marks = [
    cue(beats, 'rules', 'database queries'),
    cue(beats, 'rules', 'system command'),
    cue(beats, 'rules', 'passwords'),
  ];

  return (
    <AbsoluteFill style={{ background: color.canvas }}>

      {SOURCES.map(({ name, note, Icon, phrase }, i) => {
        const at = cue(beats, 'learn', phrase) - (i === 2 ? 14 : 0);
        const top = SRC_TOP + i * SRC_GAP;
        return (
          <div key={name}>
            <SourceCard at={at} top={top} name={name} note={note} Icon={Icon} />
            <Connector from={[SRC_X + SRC_W, top + 60]} to={[HUB.x, HUB.y + 45]} at={hubAt - 14 + i * 3} />
          </div>
        );
      })}

      <Card
        appear={hub}
        style={{ left: HUB.x, top: HUB.y, width: HUB.w, padding: '22px 24px', display: 'flex', alignItems: 'center', gap: 14 }}
      >
        <LogoMark size={44} />
        <div>
          <div style={{ fontSize: 24, fontWeight: 600 }}>Reads it all</div>
          <div style={{ fontSize: 17, color: color.muted }}>notes → checklist</div>
        </div>
      </Card>
      <Connector from={[HUB.x + HUB.w, HUB.y + 45]} to={[RULES_X, HUB.y + 45]} at={listAt - 10} />

      <Card appear={list} style={{ left: RULES_X, top: 250, width: 680, padding: 40 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 22 }}>
          <div style={{ fontSize: 30, fontWeight: 600 }}>Checklist</div>
          <div style={{ fontSize: 20, color: color.muted }}>from the team's README</div>
        </div>
        {RULES.map((rule, i) => {
          const start = listAt + 12 + i * 16;
          const hot = i < marks.length ? progress(frame, marks[i], 10) : 0;
          return (
            <div
              key={rule}
              style={{
                display: 'flex',
                gap: 16,
                alignItems: 'flex-start',
                padding: '14px 16px',
                marginBottom: 6,
                borderRadius: 12,
                background: hot > 0 ? color.mix(color.amber, 14 * hot) : 'transparent',
                opacity: frame >= start ? 1 : 0,
              }}
            >
              <Checkbox on={hot} size={30} />
              <span style={{ fontSize: 26, lineHeight: 1.4 }}>{typed(rule, frame, start, 1.6)}</span>
            </div>
          );
        })}
      </Card>

      {SOURCES.map(({ phrase }, i) => (
        <Sfx key={phrase} name="swoosh" at={cue(beats, 'learn', phrase) - (i === 2 ? 14 : 0)} />
      ))}
      <Sfx name="whoosh" at={listAt - 6} />
      <Sfx name="typing" at={listAt + 12} length={90} volume={0.14} />
      {marks.map((m) => (
        <Sfx key={m} name="check" at={m} />
      ))}
    </AbsoluteFill>
  );
}

function SourceCard({
  at,
  top,
  name,
  note,
  Icon,
}: {
  at: number;
  top: number;
  name: string;
  note: string;
  Icon: typeof FileText;
}): React.JSX.Element {
  const p = usePop(at);
  return (
    <Card appear={p} style={{ left: SRC_X, top, width: SRC_W, padding: '24px 28px', display: 'flex', alignItems: 'center', gap: 20 }}>
      <Icon size={48} weight="duotone" color={color.amberInk} style={{ flex: 'none' }} />
      <div>
        <div style={{ fontSize: 26, fontWeight: 600 }}>{name}</div>
        <div style={{ fontSize: 19, color: color.muted, marginTop: 4 }}>{note}</div>
      </div>
    </Card>
  );
}
