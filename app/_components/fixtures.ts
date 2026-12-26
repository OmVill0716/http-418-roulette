import { OUTCOMES, SLOTS, type DrinkResult } from '../../lib/brew';
import type { PendingResult } from './GameScreen';

/** First wheel slot of each result, for deterministic stories. */
export function firstSlotOf(result: DrinkResult): number {
  return SLOTS.indexOf(result);
}

export function pendingFor(result: DrinkResult): PendingResult {
  const outcome = OUTCOMES[result];
  return { outcome, httpStatus: outcome.status, slot: firstSlotOf(result) };
}
