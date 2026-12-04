import type { ComponentType } from 'react';
import type { Beats, ChapterId } from '../timeline';
import { Connect } from './Connect';
import { Find } from './Find';
import { Fix } from './Fix';
import { Hook } from './Hook';
import { Intro } from './Intro';
import { Kiro } from './Kiro';
import { Learn } from './Learn';
import { Outro } from './Outro';
import { Prove } from './Prove';
import { Ship } from './Ship';

export const SCENES: Record<ChapterId, ComponentType<{ beats: Beats }>> = {
  hook: Hook,
  intro: Intro,
  connect: Connect,
  learn: Learn,
  find: Find,
  fix: Fix,
  prove: Prove,
  ship: Ship,
  kiro: Kiro,
  outro: Outro,
};
