import {
  DEFAULT_DURATION_MINUTES,
  defaultFocusForItem,
  defaultModeForStatus,
  ownedPlanSegment,
  planSessionTime,
  type PracticeItem,
} from '../domain';
import { sessionElapsedSeconds, type ActivePlan, type ActiveSession, type StartSessionInput } from './useStore';

/** Smart defaults for starting a block on a given item (status → mode, etc.). */
export function defaultStartInput(item: PracticeItem): StartSessionInput {
  return {
    itemId: item.id,
    instrumentId: item.instrumentId,
    materialId: item.materialId,
    mode: defaultModeForStatus(item.status),
    focus: defaultFocusForItem(item),
    targetMinutes: DEFAULT_DURATION_MINUTES,
  };
}

/** The running plan's session line now: its own rows' clock time plus the block begun for it — never an off-plan block. */
export function livePlanTime(activePlan: ActivePlan, active: ActiveSession | null, now: Date = new Date()) {
  const index = active ? ownedPlanSegment(activePlan, active.plan) : -1;
  return planSessionTime(activePlan, index >= 0 && active ? { index, elapsedSeconds: sessionElapsedSeconds(active, now) } : null);
}
