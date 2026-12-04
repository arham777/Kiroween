import { Check, CircleNotch, MagnifyingGlass } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FINDINGS, RUN, STAGES } from '../data';
import { progress, tween } from '../lib/motion';
import { color, font } from '../theme';
import { cue, type Beats } from '../timeline';
import { afterWord, Card, SeverityMark, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

const SCANNED = ['app/__init__.py', 'app/accounts.py', 'app/backup.py', 'app/settings.py', 'tests/test_accounts.py', 'tests/test_backup.py', 'tests/test_settings.py'];
/** Arrival order (as scanners report) → sorted order (Critical first). FINDINGS is already sorted. */
const ARRIVAL = [1, 0, 2];
const ROW_H = 118;
const LIST = { x: 760, y: 400, w: 980 };

/** Two scanners, duplicates merged, findings sorted worst first, each pinned to a file and line. */
export function Find({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const start = afterWord();
  const strip = usePop(start);
  const scanners = usePop(cue(beats, 'scan', 'checks every file'));
  const scan = progress(frame, cue(beats, 'scan', 'checks every file'), 70);
  const mergeAt = cue(beats, 'scan', 'listed once');
  const sortAt = cue(beats, 'scan', 'worst first');
  const listCard = usePop(cue(beats, 'scan', 'known security holes'));
  const sorted = progress(frame, sortAt, 22);
  const detected = frame >= mergeAt;
  const pins = [0, 1, 2].map((i) => cue(beats, 'findings', 'exactly where') + i * 10);
  const zoom = 1 + progress(frame, cue(beats, 'findings'), 40) * 0.06;

  return (
    <AbsoluteFill style={{ background: color.canvas }}>
      <div style={{ position: 'absolute', inset: 0, scale: String(zoom), transformOrigin: '75% 60%' }}>
        <div style={{ position: 'absolute', left: 180, right: 180, top: 200, display: 'flex', gap: 14 }}>
          {STAGES.map((stage, i) => {
            const done = i === 0 || (i === 1 && detected);
            const live = i === 1 && !detected;
            return (
              <Card
                key={stage}
                appear={strip}
                style={{ position: 'relative', flex: 1, padding: '18px 20px', boxShadow: '0 0 0 1px rgba(20,20,19,0.06)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 19, fontWeight: 600 }}>
                  {stage}
                  {done ? <Check size={20} weight="bold" color={color.positive.ink} /> : null}
                  {live ? <CircleNotch size={20} color={color.amberInk} style={{ rotate: `${frame * 12}deg` }} /> : null}
                </div>
                <div style={{ fontSize: 16, color: color.muted, marginTop: 6 }}>
                  {i === 0 ? `${RUN.files} files · ${RUN.rulesLearned} rules` : null}
                  {i === 1 ? (detected ? '3 problems · 1 critical' : 'Checking') : null}
                  {i > 1 ? 'Waiting' : null}
                </div>
                <div style={{ height: 4, borderRadius: 2, background: color.track, marginTop: 12, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: 4,
                      width: `${done ? 100 : live ? scan * 100 : 0}%`,
                      background: done ? color.muted : color.amber,
                    }}
                  />
                </div>
              </Card>
            );
          })}
        </div>

        {['Your rules', 'Known security holes'].map((name, i) => (
          <Card key={name} appear={scanners} style={{ left: 180, top: 400 + i * 190, width: 520, padding: '26px 30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 28, fontWeight: 600 }}>
              <MagnifyingGlass size={30} weight="duotone" color={color.amberInk} />
              {name}
              <span style={{ marginLeft: 'auto', fontSize: 18, fontWeight: 500, color: color.muted }}>
                {Math.round(scan * SCANNED.length)} / {SCANNED.length} files
              </span>
            </div>
            <div style={{ fontFamily: font.mono, fontSize: 18, color: color.faint, marginTop: 14 }}>
              {SCANNED[Math.min(SCANNED.length - 1, Math.floor(scan * SCANNED.length + i * 2) % SCANNED.length)]}
            </div>
            <div style={{ height: 6, borderRadius: 3, background: color.track, marginTop: 14, overflow: 'hidden' }}>
              <div style={{ height: 6, width: `${scan * 100}%`, background: color.amber }} />
            </div>
          </Card>
        ))}

        <Card appear={listCard} style={{ left: LIST.x, top: LIST.y, width: LIST.w, height: 520, padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '28px 34px 18px' }}>
            <div style={{ fontSize: 28, fontWeight: 600 }}>Problems found</div>
            <div style={{ fontSize: 18, color: color.muted, opacity: sorted }}>Worst first</div>
          </div>
          {FINDINGS.map((f, i) => {
            const arrive = cue(beats, 'scan', 'known security holes') + 14 + ARRIVAL.indexOf(i) * 14;
            const p = progress(frame, arrive, 14);
            const y = tween(frame, [sortAt, sortAt + 22], [ARRIVAL.indexOf(i), i]) * ROW_H;
            const pin = progress(frame, pins[i], 10);
            return (
              <div
                key={f.path}
                style={{
                  position: 'absolute',
                  left: 20,
                  right: 20,
                  top: 92 + y,
                  height: ROW_H - 10,
                  padding: '16px 18px',
                  borderRadius: 12,
                  background: i === 0 && sorted > 0.5 ? color.active : 'transparent',
                  opacity: p,
                  transform: `translateX(${(1 - p) * 40}px)`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <SeverityMark level={f.severity} scale={1.15} />
                  <span style={{ fontSize: 22, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {f.title}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 12, fontSize: 18, alignItems: 'center' }}>
                  <span
                    style={{
                      fontFamily: font.mono,
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: pin > 0 ? color.mix(color.amber, 30 * pin) : color.well,
                    }}
                  >
                    {f.path} {f.line}
                  </span>
                  {i === 0 && frame >= mergeAt + 16 ? (
                    <span style={{ color: color.faint, opacity: progress(frame, mergeAt + 16, 10) }}>found twice, listed once</span>
                  ) : null}
                </div>
              </div>
            );
          })}
          <DuplicateRow beats={beats} />
        </Card>
      </div>

      <Sfx name="whoosh" at={cue(beats, 'scan', 'checks every file') - 6} />
      <Sfx name="typing" at={cue(beats, 'scan', 'checks every file')} length={70} volume={0.12} />
      {[0, 1, 2].map((i) => (
        <Sfx key={i} name="pop" at={cue(beats, 'scan', 'known security holes') + 14 + i * 14} />
      ))}
      <Sfx name="select" at={mergeAt + 14} />
      <Sfx name="swoosh" at={sortAt} />
      {pins.map((p) => (
        <Sfx key={p} name="click" at={p} volume={0.35} />
      ))}
    </AbsoluteFill>
  );
}

/** The same problem reported a second time arrives, then folds into the first row. */
function DuplicateRow({ beats }: { beats: Beats }): React.JSX.Element | null {
  const frame = useCurrentFrame();
  const mergeAt = cue(beats, 'scan', 'listed once');
  const appear = progress(frame, mergeAt - 22, 12);
  const fold = progress(frame, mergeAt, 18);
  if (fold >= 1) return null;
  const fromY = 92 + 3 * ROW_H;
  const toY = 92 + ARRIVAL.indexOf(0) * ROW_H;
  return (
    <div
      style={{
        position: 'absolute',
        left: 20,
        right: 20,
        top: fromY + (toY - fromY) * fold,
        height: ROW_H - 10,
        padding: '16px 18px',
        borderRadius: 12,
        background: color.well,
        opacity: appear * (1 - fold * 0.9),
        scale: String(1 - fold * 0.1),
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ padding: '3px 10px', borderRadius: 6, background: color.card, fontSize: 16, fontWeight: 600, color: color.muted }}>
          Duplicate
        </span>
        <span style={{ fontSize: 22, fontWeight: 500 }}>A stranger could run commands on the server</span>
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 12, fontSize: 18 }}>
        <span style={{ fontFamily: font.mono, padding: '3px 8px', borderRadius: 6, background: color.card }}>
          app/backup.py L5
        </span>
      </div>
    </div>
  );
}
