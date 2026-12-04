import { BookOpenText, MagnifyingGlass, SealCheck, ThumbsUp, Wrench } from '@phosphor-icons/react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { progress } from '../lib/motion';
import { color, font } from '../theme';
import { cue, type Beats } from '../timeline';
import { LogoMark, RiseText, usePop } from '../ui/kit';
import { Sfx } from '../ui/Sfx';

const STEPS = [
  { label: 'Reads your code', phrase: 'reads your code', Icon: BookOpenText },
  { label: 'Finds problems', phrase: 'finds what breaks', Icon: MagnifyingGlass },
  { label: 'Fixes them', phrase: 'fixes it', Icon: Wrench },
  { label: 'Proves every fix', phrase: 'proves every fix', Icon: SealCheck },
  { label: 'You approve', phrase: 'hands you', Icon: ThumbsUp },
] as const;

/** Title card in the reference film's style, then the product in five plain steps. */
export function Intro({ beats }: { beats: Beats }): React.JSX.Element {
  const frame = useCurrentFrame();
  const mark = usePop(4);
  const lift = progress(frame, cue(beats, 'intro', 'reads your code') - 10, 24);

  return (
    <AbsoluteFill style={{ background: color.canvas }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 250 - lift * 120,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 34,
        }}
      >
        <div
          style={{
            width: 92,
            height: 92,
            borderRadius: 24,
            background: color.card,
            boxShadow: '0 0 0 1px rgba(20,20,19,0.06), 0 14px 30px -14px rgba(20,20,19,0.3)',
            display: 'grid',
            placeItems: 'center',
            scale: String(mark),
          }}
        >
          <LogoMark size={58} />
        </div>
        <RiseText text="Getting ahead of bad code," at={10} size={112} serif style={{ textAlign: 'center' }} />
        <RiseText
          text="with Guardian"
          at={26}
          size={112}
          serif
          circle={1}
          style={{ textAlign: 'center', marginTop: -34 }}
        />
      </div>

      <div
        style={{
          position: 'absolute',
          left: 130,
          right: 130,
          top: 690,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        {STEPS.map(({ label, phrase, Icon }, i) => {
          const at = cue(beats, 'intro', phrase);
          const p = usePop(at);
          const line = progress(frame, at, 14);
          return (
            <div key={label} style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: 1 }}>
              {i > 0 ? (
                <div
                  style={{
                    position: 'absolute',
                    // Runs from the previous card's right edge to this card's left edge, never across a card.
                    right: 'calc(50% + 52px)',
                    width: 'calc(100% - 104px)',
                    top: 41,
                    height: 2,
                    background: color.rule,
                  }}
                >
                  <div style={{ width: `${line * 100}%`, height: 2, background: color.amber }} />
                </div>
              ) : null}
              <div
                style={{
                  position: 'relative',
                  margin: '0 auto',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                  opacity: Math.min(1, p * 1.3),
                  transform: `translateY(${(1 - p) * 30}px)`,
                }}
              >
                <div
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: 22,
                    background: color.card,
                    boxShadow: '0 0 0 1px rgba(20,20,19,0.06), 0 14px 30px -16px rgba(20,20,19,0.3)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Icon size={46} weight="duotone" color={color.amberInk} />
                </div>
                <div style={{ fontFamily: font.sans, fontSize: 24, fontWeight: 500, color: color.ink, whiteSpace: 'nowrap' }}>
                  {label}
                </div>
              </div>
              <Sfx name="pop" at={at} />
            </div>
          );
        })}
      </div>
      <Sfx name="transition" at={0} />
    </AbsoluteFill>
  );
}

