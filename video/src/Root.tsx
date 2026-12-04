import { Composition } from 'remotion';
import { VIDEO } from './theme';
import { TOTAL_FRAMES } from './timeline';
import { GuardianDemo } from './Video';

export function Root(): React.JSX.Element {
  return (
    <Composition
      id="GuardianDemo"
      component={GuardianDemo}
      durationInFrames={TOTAL_FRAMES}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
    />
  );
}
