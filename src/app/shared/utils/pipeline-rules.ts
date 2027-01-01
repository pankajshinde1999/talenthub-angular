import { FLOW, Stage, TERMINAL } from '@shared/models/application.models';

/**
 * Mirrors the backend `pipeline.rules.ts` (BR-04) for instant feedback while dragging.
 * The API stays the source of truth: a refused move rolls the board back.
 */
export const isTerminal = (s: Stage) => TERMINAL.includes(s);

export function canMove(from: Stage, to: Stage, actor: 'RECRUITER' | 'CANDIDATE' = 'RECRUITER'): boolean {
  if (from === to) return !isTerminal(from) || actor === 'RECRUITER';
  if (isTerminal(from)) return false;
  if (to === 'WITHDRAWN') return actor === 'CANDIDATE';
  if (actor !== 'RECRUITER') return false;
  if (to === 'REJECTED') return true;
  const a = FLOW.indexOf(from);
  const b = FLOW.indexOf(to);
  return b >= 0 && Math.abs(b - a) === 1;
}
