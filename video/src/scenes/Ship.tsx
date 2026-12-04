import { GitBranch, GitCommit, GitPullRequest } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FINDINGS, RUN } from '../data';
import { progress } from '../lib/motion';
import { color, font } from '../theme';
import { cue, type Beats } from '../timeline';
import { afterWord, Card, HandCircle, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';
import { Shot } from '../ui/Shot';

const PR_TITLE = `fix: 3 violations found by Guardian run #${RUN.id}`;
const BRANCH = `guardian/run-${RUN.id}-72124a`;

/** One pull request with every verified fix, a report to share, and the email. */
export function Ship({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const pr = usePop(afterWord());
  const commitsAt = cue(beats, 'pr', 'one request');
  const mergedAt = cue(beats, 'pr', 'Nothing changes');
  const live = usePop(cue(beats, 'pr', 'for your team') + 6);
  const reportAt = cue(beats, 'report') - 10;
  const swap = progress(frame, reportAt - 8, 16);
  const report = usePop(reportAt + 4);
  const emailAt = cue(beats, 'report', 'an email');
  const email = usePop(emailAt);

  return (
    <AbsoluteFill style={{ background: color.canvas }}>

      <div style={{ opacity: 1 - swap, transform: `translateX(${-swap * 90}px)` }}>
        <Card appear={pr} style={{ left: 150, top: 250, width: 820, padding: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 999,
                background: color.positive.fill,
                color: color.positive.ink,
                fontSize: 19,
                fontWeight: 600,
              }}
            >
              <GitPullRequest size={20} weight="bold" /> Ready for review
            </span>
            <span style={{ fontSize: 20, color: color.muted }}>Request #{RUN.pr} on GitHub</span>
          </div>
          <div style={{ fontSize: 31, fontWeight: 600, marginTop: 20, lineHeight: 1.25 }}>{PR_TITLE}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, fontFamily: font.mono, fontSize: 19, color: color.muted }}>
            <GitBranch size={20} /> {BRANCH} → {RUN.branch}
          </div>
          <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {FINDINGS.map((f, i) => {
              const p = progress(frame, commitsAt + i * 8, 12);
              return (
                <div
                  key={f.path}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '14px 16px',
                    borderRadius: 12,
                    background: color.well,
                    opacity: p,
                    transform: `translateY(${(1 - p) * 16}px)`,
                    fontSize: 20,
                  }}
                >
                  <GitCommit size={22} color={color.amberInk} />
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>Fixed: {f.title}</span>
                  <span style={{ fontFamily: font.mono, fontSize: 17, color: color.faint }}>{f.path}</span>
                </div>
              );
            })}
          </div>
          <div style={{ position: 'relative', display: 'inline-block', marginTop: 26, fontSize: 24, fontWeight: 600 }}>
            Nothing changes until you approve.
            {frame >= mergedAt ? <HandCircle at={mergedAt} width={440} height={70} style={{ left: -22, top: -18 }} /> : null}
          </div>
        </Card>

        <Shot
          file="pr-files.png"
          url={`github.com/${RUN.repo}/pull/${RUN.pr}`}
          appear={live}
          left={1010}
          top={250}
          width={780}
          height={560}
          focus={[
            { at: 0, x: 0.28, y: 0.22, zoom: 2.2 },
            { at: reportAt, x: 0.35, y: 0.8, zoom: 1.9 },
          ]}
        />
      </div>

      <Shot
        file="report.png"
        url={`${RUN.url}/runs/${RUN.id}`}
        appear={report}
        left={150}
        top={210}
        width={1040}
        height={660}
        focus={[
          { at: reportAt, x: 0.62, y: 0.25, zoom: 1.7 },
          { at: reportAt + 160, x: 0.62, y: 0.45, zoom: 1.9 },
        ]}
      />

      <Card appear={email} style={{ left: 1250, top: 260, width: 540, padding: 0, overflow: 'hidden', background: '#f7f7f6' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '22px 26px 12px', fontSize: 20, fontWeight: 600 }}>
          <span style={{ width: 26, height: 26, borderRadius: 7, background: color.amber, display: 'grid', placeItems: 'center', fontWeight: 700 }}>+</span>
          Guardian
        </div>
        <div style={{ margin: '0 18px 18px', padding: 28, borderRadius: 14, background: color.card, boxShadow: '0 0 0 1px #e5e5e3' }}>
          <span style={{ padding: '5px 10px', borderRadius: 7, background: color.positive.fill, color: color.positive.ink, fontSize: 15, fontWeight: 600 }}>
            Pull request open
          </span>
          <div style={{ fontSize: 26, fontWeight: 600, marginTop: 16, lineHeight: 1.25 }}>3 of 3 fixes are ready to review</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            {[
              ['3', 'Found'],
              ['3', 'Fixed'],
              ['0', 'Not fixed'],
            ].map(([n, label]) => (
              <div key={label} style={{ flex: 1, padding: '12px 14px', borderRadius: 10, background: '#f7f7f6' }}>
                <div style={{ fontSize: 28, fontWeight: 600 }}>{n}</div>
                <div style={{ fontSize: 14, color: color.muted }}>{label}</div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'inline-block',
              marginTop: 20,
              padding: '12px 20px',
              borderRadius: 10,
              background: color.amber,
              color: color.onAmber,
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Open pull request #{RUN.pr} →
          </div>
        </div>
      </Card>

      <Sfx name="whoosh" at={afterWord() - 6} />
      {FINDINGS.map((f, i) => (
        <Sfx key={f.path} name="pop" at={commitsAt + i * 8} />
      ))}
      <Sfx name="transition" at={reportAt - 6} />
      <Sfx name="ping" at={emailAt} />
    </AbsoluteFill>
  );
}
