import type { BlockResult, EvidenceScope, FocusArea, ItemStatus, Rating, ReturnIntent, ReviewType } from '../domain';

/**
 * What the owner had typed and chosen on the close screen when they went Back
 * to practise more — held IN MEMORY for the live app session only, never in
 * the store's persisted state, the database, sync or a backup (a reload loses
 * it, by design).
 *
 * It belongs to ONE block: the active session's identity (`closeDraftKey`),
 * never just its item, so a new, finished, discarded or replaced session on
 * the same item can never receive it. It holds the owner's INPUTS only — the
 * review date, status suggestion and minutes proposal are derived again from
 * the current time and settings when the screen comes back; a minutes figure
 * survives only if the owner corrected it.
 *
 * Its observation is THE block's observation while it is held: Active's
 * "Observation for this block" edits it here (`editHeldObservation`), so the
 * close screen's text and the scratch note can never be two values one
 * silently replaces.
 */
export interface CloseDraft {
  key: string;
  result: BlockResult | null;
  observation: string;
  nextAction: string;
  /** Minutes the owner typed; null keeps the live proposal. */
  correctedMinutes: number | null;
  comeBack: boolean;
  override: { dueDate?: string; reviewType?: ReviewType } | null;
  statusPick: ItemStatus | null;
  focusPick: FocusArea | '' | null;
  effortPick: Rating | null;
  becomeTeacherQ: boolean;
  teacherQText: string;
  /** What the block covered; absent reads as focused. */
  scope?: EvidenceScope;
  /** Working on this / Keep fresh as chosen here; absent = untouched. */
  intentPick?: ReturnIntent | null;
}

let held: CloseDraft | null = null;
const listeners = new Set<() => void>();
function hold(next: CloseDraft | null): void {
  held = next;
  listeners.forEach((fn) => fn());
}

/** The identity of one practice block: when it started, and what. */
export function closeDraftKey(session: { startedAt: string; itemId: string }): string {
  return `${session.startedAt}\u0000${session.itemId}`;
}

export function holdCloseDraft(draft: CloseDraft): void {
  hold(draft);
}

/** The draft held for exactly this block, or null; one for another block is dropped. */
export function closeDraftFor(key: string): CloseDraft | null {
  // Silently: called while rendering, and a draft for another block never counted (`closeDraftHeld`).
  if (held && held.key !== key) held = null;
  return held;
}

/** Whether memory holds a draft for exactly this block — a reload would lose it. Reads only. */
export function closeDraftHeld(key: string): boolean {
  return held?.key === key;
}

/** Told whenever the held draft changes. */
export function subscribeCloseDraft(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** Active's observation editor writes here while this block's draft is held. */
export function editHeldObservation(key: string, observation: string): void {
  if (held?.key === key) hold({ ...held, observation });
}

/** Forget this block's draft — and only this block's: a newer one stays. */
export function dropCloseDraft(key: string): void {
  if (held?.key === key) hold(null);
}
