import { afterAll, describe, expect, it } from 'vitest';
import { createItem, SCHEMA_VERSION, type PracticeBlock, type PracticeItem } from '../src/domain';
import { RESULT_LABELS } from '../src/domain/labels';
import {
  HELD_WRITES,
  UPDATE_OFFER as OFFER,
  answerWrites,
  entryOf,
  foreground,
  goTo,
  holdWrites,
  host,
  importBackup,
  importOutcome,
  openWindow,
  persistedUntil,
  quietWindow,
  readPersistedState,
  reload,
  removeBuilds,
  runs,
  tapReload,
  untilActive,
  untilWaiting,
  viteBuild,
  withBrowser,
  type Engine,
  type Win,
} from './practiceBrowser';

// ---------------------------------------------------------------------------
// Practice owns the window. A real release arrives while a block runs, on
// production builds served by a local host (tests/practiceBrowser.ts); the
// owner then goes through every state that needs the window — a running and a
// paused block, Close with words typed, Back and Close again, a save held and
// refused then retried, a session plan between blocks, a routine and its
// completion screen — and the offer never shows in any of them. A tap made at
// a break, whose worker only takes over after practice has begun again, does
// not navigate. Words only memory holds keep the window too: a close draft
// left by Back — even on a screen whose code the update removed, where the
// offer is otherwise the way forward — and a teacher question's new words
// waiting for their autosave on Today. At each safe break the offer is there,
// and the one tap that takes it lands on the new release with everything
// recorded intact.
//
// The earlier version of this journey ran every step controlled by A, so no
// route's code was ever missing during practice, and it never left words
// only in memory at a break: the two holds the review found open.
//
// The seeded case is the close-and-review journey's own
// (tests/practice-session.browser.test.ts): a focused "stable in context" on
// the integrated piece returns in 3 days, 2026-10-26. The scheduling itself is
// proved there; this proves the update cannot disturb it.
// ---------------------------------------------------------------------------

const CLOCK = new Date('2026-10-23T09:00:00');
const T = '2026-10-01T09:00:00.000Z';
const SETAR = 'inst-setar';
const PIECE = 'it-piece';
const PIECE_TITLE = 'Pish-darāmad Shur';
const WARM = 'it-warm';
const WARM_TITLE = 'سیم‌های دست باز';
const OBSERVATION = 'The second phrase sat better slower.';
const DRAFTED = 'Open strings rang evenly after the shift.';
const QUESTION = 'How long should the open strings ring?';
const QUESTION_MORE = `${QUESTION} And with which finger?`;
const LESSON = 'lesson-notes';
const OLD_ITEM_NOTE = 'A note already saved on this item.';
const OLD_LESSON_NOTE = 'The class note already saved.';
const NEW_ITEM_NOTE = 'Listen for an even decay after the shift.';
const NEW_LESSON_NOTE = 'The teacher asked for a lighter first stroke.';

/**
 * Two fixtures, before any of the app's code: HELD WRITES (`HELD_WRITES`), as
 * live-practice holds them, and a HELD SKIP_WAITING: the Reload tap's message
 * to the waiting worker is kept until released, so it takes effect only after
 * the owner has moved on — the delayed tap.
 */
const FIXTURES = `${HELD_WRITES}
(() => {
  const post = ServiceWorker.prototype.postMessage;
  let holdSkip = false;
  const skips = [];
  ServiceWorker.prototype.postMessage = function (message, ...rest) {
    if (holdSkip && message && message.type === 'SKIP_WAITING') {
      skips.push(() => post.call(this, message, ...rest));
      return;
    }
    return post.call(this, message, ...rest);
  };
  Object.defineProperty(window, '__skips', {
    value: {
      hold: () => { holdSkip = true; },
      release: () => { holdSkip = false; for (const send of skips.splice(0)) send(); },
      queued: () => skips.length,
    },
  });
})();
(() => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    if (key.startsWith('pc-note-draft:')) throw new DOMException('Note recovery storage refused', 'QuotaExceededError');
    return set.call(this, key, value);
  };
})();`;

function fixture(): string {
  const item = (id: string, title: string, over: Record<string, unknown>) => ({
    ...createItem({ instrumentId: SETAR, title, itemType: 'gusheh', status: 'usable' }, new Date(T)),
    id,
    ...over,
  });
  const data = {
    schemaVersion: SCHEMA_VERSION,
    instruments: [{ id: SETAR, name: 'Setar', family: 'Persian', active: true, createdAt: T, updatedAt: T }],
    materials: [],
    items: [
      item(WARM, WARM_TITLE, { itemType: 'technique', difficulty: 2, timesPractised: 6, nextReviewDate: '2026-10-25', nextReviewSource: 'auto', lastPractisedAt: '2026-10-20T09:00:00.000Z' }),
      item(PIECE, PIECE_TITLE, { itemType: 'full_piece', status: 'integrated', srReps: 8, srEase: 2.5, srIntervalDays: 90, nextReviewDate: '2026-12-22', nextReviewSource: 'auto', lastPractisedAt: '2026-10-18T09:00:00.000Z', notes: OLD_ITEM_NOTE, timesPractised: 30, totalMinutes: 400 }),
    ],
    blocks: [],
    reviews: [
      { id: 'rev-warm', practiceItemId: WARM, dueDate: '2026-10-25', reviewType: 'retention', createdAt: T, updatedAt: T },
      { id: 'rev-piece', practiceItemId: PIECE, dueDate: '2026-12-22', reviewType: 'integration', createdAt: T, updatedAt: T },
    ],
    pathways: [],
    pathwayStages: [],
    pathwayRoutines: [
      {
        id: 'rt-day',
        instrumentId: SETAR,
        name: 'Day warm-up',
        segments: [
          { label: 'Open strings', minutes: 2, itemId: WARM, essential: true },
          { label: 'Breathe', minutes: 1 },
        ],
        order: 0,
        createdAt: T,
        updatedAt: T,
      },
    ],
    attachments: [],
    lessons: [{ id: LESSON, instrumentId: SETAR, number: 7, date: '2026-10-15', notes: OLD_LESSON_NOTE, itemIds: [], recordings: [], createdAt: T, updatedAt: T }],
    lessonAgenda: [],
    archiveSources: [],
    musicTerms: [],
  };
  return JSON.stringify({ app: 'practice-compass', schemaVersion: SCHEMA_VERSION, exportedAt: T, data });
}

type Persisted = {
  db: { items: PracticeItem[]; blocks: PracticeBlock[]; lessons: { id: string; notes: string }[]; lessonAgenda: { kind: string; text: string }[] };
  active: { running: boolean } | null;
  activePlan: { segments: { key: string; title: string; itemId?: string }[] } | null;
};
const persisted = async (w: Win) => (await readPersistedState(w.app)).state as Persisted;

const offers = (w: Win) => w.page.getByText(OFFER);
/** The offer does not show here: given time to, it stays away, and the window was not reloaded. */
async function noOffer(w: Win, where: string, loads: number): Promise<void> {
  await quietWindow(w.app, 700);
  expect(await offers(w).count(), where).toBe(0);
  expect(w.loads(), where).toBe(loads);
}

afterAll(removeBuilds);

describe('an update arriving while practice holds the window', () => {
  it('unfinished practice and pending completion survive an update arriving in the same window', async () => {
    const A = viteBuild('stamp-A');
    const V2 = viteBuild('stamp-V2');
    for (const engine of ['chromium', 'webkit'] as Engine[]) {
      await withBrowser(engine, async (browser) => {
        const h = await host(A);
        try {
          const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
          await ctx.addInitScript({ content: FIXTURES });
          await ctx.clock.install({ time: CLOCK });
          const w = await openWindow(ctx, h);
          const { page } = w;
          await untilActive(w);
          await importBackup(w.app, 'practice.json', fixture());
          expect(await importOutcome(w.app), engine).toContain('Imported');
          await reload(w.app);
          expect(await runs(w), engine).toEqual({ controlled: true, entry: entryOf(A) });
          // Load the class route from A before the delayed tap switches controllers.
          await goTo(w.app, '/lessons');
          await goTo(w.app, '/');
          await page.getByRole('navigation', { name: 'Which instrument are you practising?' }).getByRole('button', { name: 'Setar', exact: true }).click();
          const loads = w.loads();

          // --- AN ORDINARY BLOCK runs when the release arrives ----------------
          await goTo(w.app, `/items/${PIECE}`);
          await page.getByRole('button', { name: 'Start a block' }).click();
          await page.getByRole('button', { name: 'Pause' }).waitFor();
          h.serve(V2);
          await foreground(w);
          await untilWaiting(w);
          await noOffer(w, `${engine}: running block`, loads);
          await page.clock.runFor(10 * 60_000);
          // PAUSED AND AWAY: Today, with the block still open.
          await page.getByRole('button', { name: 'Pause' }).click();
          await page.getByRole('button', { name: 'Resume' }).waitFor();
          await goTo(w.app, '/');
          await foreground(w);
          await noOffer(w, `${engine}: paused, away`, loads);

          // --- CLOSE, words typed, Back, and Close again ----------------------
          await goTo(w.app, '/active');
          await page.getByRole('button', { name: 'Finish' }).click();
          await page.getByRole('button', { name: RESULT_LABELS.stable_in_context, exact: true }).click();
          await page.getByPlaceholder('What did you notice?').fill(OBSERVATION);
          await noOffer(w, `${engine}: close with words`, loads);
          await page.getByRole('button', { name: 'Back' }).click();
          await page.getByRole('button', { name: 'Finish' }).waitFor();
          await noOffer(w, `${engine}: back from close`, loads);
          await page.getByRole('button', { name: 'Finish' }).click();
          await page.getByPlaceholder('What did you notice?').waitFor();
          expect(await page.getByPlaceholder('What did you notice?').inputValue(), engine).toBe(OBSERVATION);
          expect(await page.getByRole('spinbutton', { name: 'Minutes practised' }).inputValue(), engine).toBe('10');

          // --- THE SAVE IS HELD, REFUSED, AND RETRIED -------------------------
          await holdWrites(page);
          await page.getByRole('button', { name: 'Save block' }).click();
          await page.getByRole('heading', { name: 'Closing practice' }).waitFor();
          await noOffer(w, `${engine}: completion held`, loads);
          await answerWrites(page, false);
          await page.getByRole('button', { name: 'Try again' }).waitFor();
          await noOffer(w, `${engine}: completion refused`, loads);
          await page.getByRole('button', { name: 'Try again' }).click();
          // THE SAFE BREAK: saved, nothing open — the offer is there, unasked.
          await page.getByRole('navigation', { name: 'Primary' }).waitFor();
          await offers(w).waitFor({ timeout: 20_000 });
          await persistedUntil(w.app, (s) => (s.state as Persisted).db.blocks.length, (n) => n === 1);

          // --- A SESSION PLAN, between its blocks -----------------------------
          await goTo(w.app, '/plan?minutes=15');
          await page.getByRole('button', { name: /^Start plan|^Start without/, disabled: false }).click();
          await page.getByRole('button', { name: 'End the plan' }).waitFor();
          await noOffer(w, `${engine}: plan running`, loads);
          const first = (await persisted(w)).activePlan!.segments[0]!;
          await page.getByRole('button', { name: `Start ${first.title}` }).click();
          await page.getByRole('button', { name: 'Pause' }).waitFor();
          await page.clock.runFor(2 * 60_000);
          await page.getByRole('button', { name: 'Finish' }).click();
          await page.getByRole('button', { name: 'Save without a result' }).click();
          await page.getByRole('button', { name: 'End the plan' }).waitFor();
          await persistedUntil(w.app, (s) => (s.state as Persisted).db.blocks.length, (n) => n === 2);
          await noOffer(w, `${engine}: plan between blocks`, loads);
          await page.getByRole('button', { name: 'End the plan' }).click();
          await page.getByRole('navigation', { name: 'Primary' }).waitFor();
          await offers(w).waitFor({ timeout: 20_000 });

          // --- A ROUTINE, and its completion screen ---------------------------
          await goTo(w.app, '/routine/rt-day', { arrival: 'Day warm-up' });
          await page.getByRole('button', { name: 'Start', exact: true }).click();
          await page.getByRole('button', { name: 'Pause' }).waitFor();
          await noOffer(w, `${engine}: routine running`, loads);
          await page.clock.fastForward(3 * 60_000 + 1_000);
          await page.getByText('Routine complete').waitFor({ timeout: 20_000 });
          // The run is over in the store; this screen still holds the window.
          expect((await readPersistedState(w.app)).state, engine).toMatchObject({ activeRoutine: null });
          await noOffer(w, `${engine}: routine complete`, loads);
          await page.getByRole('button', { name: 'Back', exact: true }).click();
          await page.getByRole('navigation', { name: 'Primary' }).waitFor();
          await offers(w).waitFor({ timeout: 20_000 });

          // --- A DELAYED TAP: made at the break, landing after practice began -
          await page.evaluate(() => (window as unknown as { __skips: { hold(): void } }).__skips.hold());
          // The worker this tap is for, kept so its own state can be watched later.
          await page.evaluate(() =>
            navigator.serviceWorker.getRegistration().then((reg) => {
              (window as unknown as { __next: ServiceWorker }).__next = reg!.waiting!;
            }),
          );
          await page.getByRole('button', { name: 'Reload' }).click();
          expect(await page.evaluate(() => (window as unknown as { __skips: { queued(): number } }).__skips.queued()), engine).toBe(1);
          await goTo(w.app, `/items/${WARM}`);
          await page.getByRole('button', { name: 'Start a block' }).click();
          await page.getByRole('button', { name: 'Pause' }).waitFor();
          await page.evaluate(() => (window as unknown as { __skips: { release(): void } }).__skips.release());
          // The new worker takes over this window's registration — read from
          // that worker's own state, checked and watched in one task…
          await page.evaluate(
            () =>
              new Promise<boolean>((done) => {
                const next = (window as unknown as { __next: ServiceWorker }).__next;
                if (next.state === 'activated') return done(true);
                next.addEventListener('statechange', () => next.state === 'activated' && done(true));
              }),
          );
          // …and the practice begun since the tap stays exactly where it is.
          await noOffer(w, `${engine}: delayed tap`, loads);
          await page.getByRole('button', { name: 'Pause' }).waitFor();

          // --- WORDS ONLY MEMORY HOLDS, where removed code needs the update ---
          // V2 now controls this window, which still runs A: A's code for More
          // — never opened here — is gone. Close with words typed, then Back:
          // the close draft is memory's alone. With the practice write landed,
          // More stands in for its code, yet the offer still waits — there
          // too — and the words come back at Close.
          await page.getByRole('button', { name: 'Finish' }).click();
          await page.getByPlaceholder('What did you notice?').fill(DRAFTED);
          await page.getByRole('button', { name: 'Back' }).click();
          await page.getByRole('button', { name: 'Finish' }).waitFor();
          // Back resumed the block, and that write has landed: only the draft is memory's.
          await persistedUntil(w.app, (s) => (s.state as Persisted).active?.running, (running) => running === true);
          await goTo(w.app, '/');
          await page.getByRole('link', { name: 'More' }).click();
          await page.locator('a.tab.active', { hasText: 'More' }).waitFor();
          await page.getByText(/^This screen needs to reload\./).waitFor({ timeout: 20_000 });
          await noOffer(w, `${engine}: removed code, a close draft in memory`, loads);
          expect(w.errors.map((e) => e.message), engine).toEqual([]);
          await goTo(w.app, '/active');
          await page.getByRole('button', { name: 'Finish' }).click();
          await page.getByPlaceholder('What did you notice?').waitFor();
          expect(await page.getByPlaceholder('What did you notice?').inputValue(), `${engine}: the draft survived`).toBe(DRAFTED);
          await page.getByRole('button', { name: 'Back' }).click();

          // --- A TEACHER QUESTION, recovered on Today -------------------------
          // Asked in the block, its write held then refused as the block is
          // discarded: Today recovers it. Try again lands it — the offer is
          // there — and new words typed into it wait for their autosave (the
          // page clock holds that pause): the offer waits with them, and
          // returns once they are saved.
          await page.getByRole('button', { name: '+ Ask teacher' }).click();
          await page.getByLabel('Question for your teacher').fill(QUESTION);
          await holdWrites(page);
          await page.getByRole('button', { name: 'Discard block' }).click();
          await page.getByRole('navigation', { name: 'Primary' }).waitFor();
          expect(await page.getByLabel('Question for your teacher').inputValue(), engine).toBe(QUESTION);
          await noOffer(w, `${engine}: question saving`, loads);
          await answerWrites(page, false);
          await page.getByRole('button', { name: 'Try again' }).waitFor();
          await noOffer(w, `${engine}: question refused`, loads);
          await page.getByRole('button', { name: 'Try again' }).click();
          await page.getByText(/^Saved on this device/).waitFor();
          await offers(w).waitFor({ timeout: 20_000 });
          await page.getByLabel('Question for your teacher').fill(QUESTION_MORE);
          await noOffer(w, `${engine}: recovered question waiting for its autosave`, loads);
          await page.clock.runFor(2_000);
          await page.getByText(/^Saved on this device/).waitFor();

          // The same editor serves two record kinds. Only its recovery-copy
          // write fails. Before autosave, the old record is still in IndexedDB.
          await goTo(w.app, `/items/${PIECE}`);
          await offers(w).waitFor();
          await page.getByRole('button', { name: 'Edit Working notes' }).click();
          await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 2_000)));
          const workingNotes = page.getByRole('textbox', { name: 'Working notes' });
          await workingNotes.fill(NEW_ITEM_NOTE);
          await noOffer(w, `${engine}: Working notes before autosave`, loads);
          expect((await persisted(w)).db.items.find((i) => i.id === PIECE)?.notes).toBe(OLD_ITEM_NOTE);
          expect(await page.evaluate((id) => localStorage.getItem(`pc-note-draft:item:${id}`), PIECE)).toBeNull();
          // Returning to the saved words does not strand a hold.
          await workingNotes.fill(OLD_ITEM_NOTE);
          await offers(w).waitFor();
          await workingNotes.fill(NEW_ITEM_NOTE);
          await holdWrites(page);
          await page.getByRole('button', { name: 'Done editing Working notes' }).click();
          await page.getByText('Saving…', { exact: true }).waitFor();
          await answerWrites(page, false);
          await page.getByRole('button', { name: 'Try again' }).waitFor();
          await noOffer(w, `${engine}: failed Working notes save`, loads);
          await page.getByRole('button', { name: 'Try again' }).click();
          await page.getByText('Saved.', { exact: true }).waitFor();
          await offers(w).waitFor();

          await goTo(w.app, '/lessons');
          await page.getByRole('button', { name: /^Class 7 · 2026-10-15/ }).click();
          await page.getByRole('button', { name: 'Edit Class notes' }).click();
          await page.getByRole('textbox', { name: 'Class notes' }).fill(NEW_LESSON_NOTE);
          await noOffer(w, `${engine}: Class notes before autosave`, loads);
          expect((await persisted(w)).db.lessons.find((l) => l.id === LESSON)?.notes).toBe(OLD_LESSON_NOTE);
          expect(await page.evaluate((id) => localStorage.getItem(`pc-note-draft:lesson:${id}`), LESSON)).toBeNull();
          // Leaving flushes the class notes. The hold follows that write even
          // after the editor is gone, and clears only when IndexedDB answers.
          await holdWrites(page);
          await page.getByRole('link', { name: 'Today' }).click();
          await page.getByRole('heading', { name: 'Today' }).waitFor();
          await noOffer(w, `${engine}: class note flushing on exit`, loads);
          await answerWrites(page, true);
          await offers(w).waitFor();
          await page.clock.resume();

          // --- THE ONE TAP AT THE BREAK takes the new release -----------------
          await offers(w).waitFor({ timeout: 20_000 });
          await tapReload(w);
          expect(await runs(w), engine).toEqual({ controlled: true, entry: entryOf(V2) });
          expect(w.loads() - loads, `${engine}: one navigation`).toBe(1);
          await reload(w.app);
          const after = await persisted(w);
          const piece = after.db.items.find((i) => i.id === PIECE)!;
          const rows = after.db.blocks.map((b) => [b.practiceItemId, b.durationMinutes, b.result]);
          expect(rows, engine).toEqual([
            [PIECE, 10, 'stable_in_context'],
            [first.itemId, 2, 'not_logged'],
            [WARM, 2, 'not_logged'],
          ]);
          expect(after.db.blocks[0]!.observation, engine).toBe(OBSERVATION);
          expect(after.db.lessonAgenda.map((e) => [e.kind, e.text]), engine).toEqual([['question', QUESTION_MORE]]);
          expect(piece.nextReviewDate, engine).toBe('2026-10-26');
          expect(piece.notes, engine).toBe(NEW_ITEM_NOTE);
          expect(after.db.lessons.find((l) => l.id === LESSON)?.notes, engine).toBe(NEW_LESSON_NOTE);
          expect(w.errors.map((e) => e.message), engine).toEqual([]);
          await ctx.close();
        } finally {
          await h.close();
        }
      });
    }
  }, 600_000);
});
