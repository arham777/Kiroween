import { FileCode, Wrench } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { BACKUP_DIFF } from '../data';
import { progress, typed } from '../lib/motion';
import { color, font } from '../theme';
import { cue, type Beats } from '../timeline';
import { afterWord, Card, Connector, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

type Row = { old: string; now: string; sign: '' | '+' | '−'; code: string };

/** The fixer writes the smallest change; the diff is the app's own patch view. */
export function Fix({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const fixer = usePop(afterWord());
  const patchAt = cue(beats, 'fix', 'smallest change');
  const patch = usePop(patchAt);
  const strikeAt = cue(beats, 'fix', 'risky command');
  const typeAt = cue(beats, 'fix', 'safe one');
  const strike = progress(frame, strikeAt, 14);
  const zoom = 1 + progress(frame, strikeAt - 10, 40) * 0.1;

  const rows: Row[] = [
    { old: '1', now: '1', sign: '', code: 'import subprocess' },
    { old: '2', now: '2', sign: '', code: '' },
    { old: '3', now: '3', sign: '', code: '' },
    { old: '4', now: '4', sign: '', code: BACKUP_DIFF.context[0] },
    { old: '5', now: '', sign: '−', code: `    ${BACKUP_DIFF.before}` },
    { old: '', now: '5', sign: '+', code: `    ${typed(BACKUP_DIFF.after, frame, typeAt, 1.6)}` },
  ];

  return (
    <AbsoluteFill style={{ background: color.canvas }}>
      <div style={{ position: 'absolute', inset: 0, scale: String(zoom), transformOrigin: '62% 70%' }}>
        <Card appear={fixer} style={{ left: 150, top: 380, width: 430, padding: 34 }}>
          <Wrench size={52} weight="duotone" color={color.amberInk} style={{ marginBottom: 18 }} />
          <div style={{ fontSize: 30, fontWeight: 600 }}>The fix</div>
          <div style={{ fontSize: 20, color: color.muted, marginTop: 8, lineHeight: 1.45 }}>
            The smallest change that removes the risk, worst problem first.
          </div>
        </Card>
        <Connector from={[580, 520]} to={[660, 520]} at={patchAt - 8} />

        <Card appear={patch} style={{ left: 660, top: 230, width: 1120, padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '26px 32px 0', fontSize: 26, fontWeight: 600 }}>
            The change
            <FileCode size={24} color={color.muted} />
            <span style={{ fontFamily: font.mono, fontSize: 20, fontWeight: 400, color: color.muted }}>{BACKUP_DIFF.path}</span>
          </div>
          <div style={{ padding: '16px 32px 0', fontSize: 19, lineHeight: 1.5, color: color.muted }}>
            <b style={{ color: color.ink }}>What changed.</b> {BACKUP_DIFF.why}
          </div>
          <div style={{ margin: '22px 16px 16px', borderRadius: 10, background: color.well, padding: '10px 0', overflow: 'hidden' }}>
            {rows.map((row, i) => {
              const add = row.sign === '+';
              const del = row.sign === '−';
              const show = add ? progress(frame, typeAt - 6, 8) : 1;
              return (
                <div
                  key={i}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '54px 54px 30px 1fr',
                    alignItems: 'center',
                    height: 40,
                    fontFamily: font.mono,
                    fontSize: 19,
                    whiteSpace: 'pre',
                    background: add ? color.diff.add : del ? color.diff.del : 'transparent',
                    opacity: show,
                  }}
                >
                  <span style={{ textAlign: 'right', paddingRight: 10, color: del ? color.diff.delInk : color.faint }}>{row.old}</span>
                  <span style={{ textAlign: 'right', paddingRight: 10, color: add ? color.diff.addInk : color.faint }}>{row.now}</span>
                  <span style={{ color: add ? color.diff.addInk : color.diff.delInk, fontWeight: 600 }}>{row.sign}</span>
                  <span style={{ position: 'relative', color: row.sign ? color.ink : color.muted }}>
                    {row.code}
                    {del ? (
                      <span
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: '50%',
                          height: 2,
                          width: `${strike * 100}%`,
                          background: color.diff.delInk,
                        }}
                      />
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 22, padding: '4px 32px 26px', fontSize: 18, color: color.muted }}>
            <span style={{ color: color.diff.addInk, fontWeight: 600 }}>+1</span>
            <span style={{ color: color.diff.delInk, fontWeight: 600 }}>−1</span>
            <span>One line changed. Nothing else touched.</span>
          </div>
        </Card>
      </div>

      <Sfx name="swoosh" at={afterWord()} />
      <Sfx name="whoosh" at={patchAt - 6} />
      <Sfx name="error" at={strikeAt} />
      <Sfx name="typing" at={typeAt} length={50} />
    </AbsoluteFill>
  );
}
