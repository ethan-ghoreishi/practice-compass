import { describe, expect, it } from 'vitest';
import INDEX_TEXT from './fixtures/setar-archive.json?raw';
import V13_SETAR_TEXT from './fixtures/setar-legacy-v13.json?raw';
import {
  HELD_WRITES,
  answerWrites,
  connectSync,
  goTo,
  holdWrites,
  importBackup,
  installFakeGitHub,
  newFakeRemote,
  openPracticeApp,
  openSettings,
  persistedUntil,
  publishSourceIndex,
  quietWindow,
  readPersistedState,
  stampSourceIndex,
  reload,
  type Engine,
  type PracticeApp,
} from './practiceBrowser';

// ---------------------------------------------------------------------------
// ac-18 — the whole journey, rendered, in BOTH engines the owner actually uses.
//
// Refresh → a historical class with its real material → a canonical piece →
// the material that is genuinely useful for it → Start → open a file, with the
// practice clock untouched. The corpus is the checked-in index derived from the
// real archive, the clock is frozen, and every control is reached by its
// accessible name — no debug hook, no source regex.
//
// A missing engine FAILS with an install instruction; it never skips.
// ---------------------------------------------------------------------------

const NOW = new Date('2026-09-17T09:00:00.000Z');
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 900 };

interface Db {
  items: {
    id: string;
    title: string;
    status: string;
    persian?: { composer?: string };
    source?: { pieceKey: string };
  }[];
  lessons: { id: string; date: string; number?: number; origin?: string; source?: { sessionN: number } }[];
  blocks: unknown[];
  archiveSources: { id: string; sessions: unknown[]; pieces: unknown[]; suppressions: unknown[] }[];
}

async function db(app: PracticeApp): Promise<Db> {
  const { state } = await readPersistedState(app);
  return (state as { db: Db }).db;
}

/** Seed the owner's real v13 data, connect the fake repo, publish an index. */
async function setUp(app: PracticeApp, indexText: string) {
  const remote = newFakeRemote();
  await installFakeGitHub(app.page, remote);
  await importBackup(app, 'setar-legacy-v13.json', V13_SETAR_TEXT);
  await connectSync(app);
  // NOTHING IS IN FLIGHT WHEN THIS JOURNEY DRIVES ON. `connectSync` returns
  // only once the first sync has resolved, and the first sync on an empty repo
  // is bootstrap → first push, whose LAST request is the ref update. Asserted
  // on the fake's own log, so a helper that ever again returns on the button
  // merely appearing fails here, in every engine, rather than surfacing on
  // GitHub's Linux WebKit as a torn-down README PUT reported as a CORS error.
  expect(remote.calls).toContain('PATCH git/refs/heads/main');
  publishSourceIndex(remote, indexText);
  return remote;
}

/**
 * Reach the refresh control the way the owner does: More → Settings. NOT
 * `goTo('/settings')` — this journey is often ALREADY on Settings when it
 * refreshes, and `page.goto` to the URL the page is already on is a full
 * document load in WebKit alone (see `goTo`), tearing down whatever the app
 * has in flight. The owner taps a tab; they do not reload the screen to reach
 * it.
 */
async function refresh(app: PracticeApp) {
  await openSettings(app);
  await app.page.getByRole('button', { name: 'Refresh Setar archive' }).click();
  await app.page.getByRole('button', { name: 'Apply' }).or(settledResult(app)).waitFor({ timeout: 30_000 });
}

/** The whole answer of a check that found nothing to decide: one result, no Apply. */
const settledResult = (app: PracticeApp) => app.page.getByRole('status').filter({ hasText: 'Already current.' });

/** The persisted database and revision, exactly as storage holds them. */
async function durable(app: PracticeApp): Promise<string> {
  const { state } = await readPersistedState(app);
  const { db: d, rev } = state as { db: unknown; rev: number };
  return JSON.stringify({ d, rev });
}

/** The index facts Technical details states, read from the open disclosure. */
async function indexFacts(app: PracticeApp): Promise<string> {
  const details = app.page.locator('details', { has: app.page.locator('summary', { hasText: 'Technical details' }) });
  if ((await details.getAttribute('open')) === null) await details.locator('summary').click();
  return details.innerText();
}

/**
 * An index with one more class than the corpus — the delta a refresh applies.
 *
 * Re-STAMPED with the digest the scanner itself would have written: the app
 * recomputes that digest and refuses an index whose content and hash disagree,
 * so a journey may not hand-edit a hash to fake a new scan.
 */
async function withSession40(text: string): Promise<string> {
  const index = JSON.parse(text) as {
    contentHash: string;
    sessions: unknown[];
    pieces: { key: string; composer: string }[];
  };
  index.sessions = [
    ...index.sessions,
    {
      n: 40,
      date: '2026-09-29',
      folder: 'session-40-29-09-2026',
      roster: [index.pieces[0]!.key],
      rosterTrusted: true,
      hasClassRecording: true,
      resources: [
        {
          path: 'session-40-29-09-2026/ضبط-کلاس.mp4',
          role: 'ضبط-کلاس',
          kind: 'video',
          title: 'ضبط کلاس',
          part: null,
          pieces: [],
          group: null,
        },
      ],
      members: [{ key: index.pieces[0]!.key, roles: ['ضبط-کلاس'] }],
    },
  ];
  return stampSourceIndex(index as unknown as Record<string, unknown>);
}

/**
 * The same index with ordinary diagnostics on two classes that both need the
 * same answer on the Mac — a roster to confirm, a piece not registered yet.
 */
async function withMacQuestions(text: string): Promise<{ text: string; classes: number[] }> {
  const index = JSON.parse(text) as { sessions: { n: number; folder: string }[]; diagnostics: unknown[] };
  const [a, b] = [index.sessions[2]!, index.sessions[5]!];
  index.diagnostics = [
    ...index.diagnostics,
    { path: `${a.folder}/نمونه.mp4`, reason: 'Roster not confirmed.', code: 'roster' },
    { path: `${b.folder}/نمونه.pdf`, reason: 'Piece not registered.', code: 'unregistered' },
  ];
  return { text: await stampSourceIndex(index as unknown as Record<string, unknown>), classes: [a.n, b.n] };
}

/** The composer this journey's re-scanned registry proposes for one piece. */
const NEW_COMPOSER = 'میرزا-عبدالله';

/**
 * A re-scanned index whose REGISTRY has improved: one piece the owner already
 * has now names a different composer. That is a suggestion, never a write.
 */
async function withBetterComposer(text: string): Promise<{ text: string; key: string; was: string }> {
  const index = JSON.parse(text) as { pieces: { key: string; composer: string }[] };
  const target = index.pieces.find((p) => p.composer && p.composer !== NEW_COMPOSER)!;
  const was = target.composer;
  index.pieces = index.pieces.map((p) => (p.key === target.key ? { ...p, composer: NEW_COMPOSER } : p));
  return { text: await stampSourceIndex(index as unknown as Record<string, unknown>), key: target.key, was };
}

/** A refused IndexedDB write, as a full device refuses it — until `repairStorage`. */
async function breakStorage(app: PracticeApp) {
  await app.page.evaluate(() => {
    const proto = IDBObjectStore.prototype as unknown as { put: unknown; __realPut?: unknown };
    proto.__realPut = proto.put;
    proto.put = function failing() {
      throw new DOMException('storage is full', 'QuotaExceededError');
    };
  });
}
async function repairStorage(app: PracticeApp) {
  await app.page.evaluate(() => {
    const proto = IDBObjectStore.prototype as unknown as { put: unknown; __realPut?: unknown };
    if (proto.__realPut) proto.put = proto.__realPut;
  });
}

describe('the Setar archive, rendered', () => {
  it('setar archive journey works on phone and desktop in Chromium and WebKit', async () => {
    for (const engine of ['chromium', 'webkit'] as Engine[]) {
      for (const viewport of [PHONE, DESKTOP]) {
        const app = await openPracticeApp({ now: NOW, viewport, engine });
        try {
          const { page } = app;
          const remote = await setUp(app, INDEX_TEXT);

          // --- IDLE: nothing accepted yet, and nothing fetched is claimed ----
          await openSettings(app);
          const idle = await indexFacts(app);
          expect(idle).toContain('No index has been accepted on this device yet.');
          expect(idle).not.toMatch(/Index fetched|changed/);

          // --- REFRESH: one action, a readable summary, no crawler output ---
          await refresh(app);
          const summary = await page.locator('main').innerText();
          // Four of the owner's own legacy classes carry EXACT source-path evidence,
          // so they are adopted rather than duplicated; the other 35 are new.
          expect(summary).toMatch(/Will add 94 pieces and 35 classes · will update 4/);
          // It says the index CHANGED or was FETCHED — never that a scan ran.
          expect(summary).not.toMatch(/last scanned/i);
          expect(summary).toMatch(/needing attention/);
          // Import policy is stated BEFORE the import, not discovered after.
          expect(summary).toMatch(/New pieces arrive resting/);
          await page.getByRole('button', { name: 'Apply' }).click();
          await page.getByText('Archive updated.').waitFor({ timeout: 30_000 });
          // DONE: the fetch and this device's acceptance, each said as what it is.
          const done = await indexFacts(app);
          expect(done).toMatch(/Index fetched \d{4}-\d{2}-\d{2} \d{2}:\d{2}\. Last accepted on this device \d{4}-\d{2}-\d{2} \d{2}:\d{2}\./);
          expect(done).not.toMatch(/changed/i);

          const after = await persistedUntil(
            app,
            (s) => (s.state as { db: Db }).db,
            (d) => d.lessons.length === 40 && d.items.length === 96,
          );
          // 39 sessions bound: 35 the import created (history by marker), and the
          // owner's 4 adopted legacy classes keep their own origin (all long past).
          expect(after.lessons.filter((l) => l.source)).toHaveLength(39);
          expect(after.lessons.filter((l) => l.origin === 'archive')).toHaveLength(35);
          expect(after.items.filter((i) => i.source)).toHaveLength(94);
          // The owner's own upcoming class 38 and the archive's class 38 both
          // exist, on their own dates.
          expect(after.lessons.filter((l) => l.number === 38).map((l) => l.date).sort()).toEqual([
            '2026-08-04',
            '2026-09-27',
          ]);

          // --- A HISTORICAL CLASS, with its real material -------------------
          // Lessons is a two-pane list at 1000px and stacked cards below it, so
          // this journey drives whichever the viewport actually renders.
          await goTo(app, '/lessons');
          const wide = viewport.width >= 1000;
          /**
           * Open one class and read what it actually renders — the whole page
           * on the wide two-pane layout, the card itself on the phone, where
           * rows start compact and must be opened first.
           */
          const openClass = async (label: string, number: number): Promise<string> => {
            if (wide) {
              await page.getByRole('button', { name: new RegExp(label) }).first().click();
              await page.getByRole('button', { name: /Class notes/ }).first().waitFor({ timeout: 20_000 });
              return page.locator('main').innerText();
            }
            const card = page.getByRole('article').filter({ hasText: label });
            await card.first().waitFor({ timeout: 20_000 });
            // PHONE ROWS START COMPACT: thirty-nine imported classes must not
            // all open at once just because none of them has notes yet.
            expect(await card.getByRole('button', { name: /Class notes/ }).count()).toBe(0);
            await card.getByRole('button', { name: new RegExp(`Class ${number}`) }).first().click();
            await card.getByRole('button', { name: /Class notes/ }).first().waitFor({ timeout: 20_000 });
            return card.innerText();
          };
          const lessonText = await openClass('Class 13 · 2024-09-03', 13);
          // The class recording is here, with its part numbers; a named score
          // is here; nothing claims a demonstration belongs to the class alone.
          expect(lessonText).toContain('ضبط کلاس');
          expect(lessonText).toContain('Class 13 · 2024-09-03 · class recording');

          // --- ONE SECTION PER FILE, and no prompt beside a file that is here
          //
          // Class 25 is an ADOPTED legacy class carrying three of the owner's
          // OWN references — personal takes the index describes nowhere, by
          // construction — beside the archive's session material. The composed
          // list used to include the owner's rows as well, so each of them was
          // rendered twice: once where it can be edited and removed, and once
          // again above it.
          const occurrences = (text: string, needle: string) => text.split(needle).length - 1;
          const adopted = await openClass('Class 25 · 2025-08-05', 25);
          for (const authored of ['My take, 3 August', 'My take, 4 August', 'My take, 5 August']) {
            expect(occurrences(adopted, authored)).toBe(1);
          }
          // …and they are still editable where they live: the section that owns
          // them can still remove them, by name.
          const owning = wide
            ? page.locator('main')
            : page.getByRole('article').filter({ hasText: 'Class 25 · 2025-08-05' });
          await expect.poll(() => owning.getByRole('button', { name: /Remove My take, 3 August/ }).count()).toBe(1);
          // A class the archive gave a recording to is NOT invited to add one.
          // Class 12 is a purely imported class: it keeps no copy of its
          // session's files, so its own `recordings` array is empty and the
          // empty-state card offered to add the very video playing above it.
          const imported = await openClass('Class 12 · 2024-08-06', 12);
          expect(imported).toContain('Class 12 · 2024-08-06 · class recording');
          expect(imported).not.toMatch(/Full class videos and scores live on your NAS/);

          // --- A CANONICAL PIECE, and the material that is useful for it ----
          await goTo(app, '/repertoire');
          await page.getByRole('button', { name: 'Practice list' }).click();
          // ALIAS SEARCH: an old transliterated spelling still finds the piece,
          // through the existing Farsi matcher.
          await page.getByPlaceholder('Search items…').first().fill('zarbi-araaq');
          const found = page.getByRole('link', { name: /ضربی-عراق-ماهور-میرزا-حسینقلی/ }).first();
          await found.waitFor({ timeout: 20_000 });
          await found.click();
          await page.getByRole('button', { name: 'Start a block' }).waitFor({ timeout: 20_000 });

          const itemText = await page.locator('main').innerText();
          // Its OWN notation, with provenance…
          expect(itemText).toContain('Class 13 · 2024-09-03 · notation');
          // …the demonstration that covers its session…
          expect(itemText).toContain('teacher’s demonstration');
          // …and NOT the class recording, and NOT anyone's practice takes.
          expect(itemText).not.toContain('class recording');
          expect(itemText).not.toContain('تمرین من');
          // Imported pieces arrive resting.
          expect(itemText).toMatch(/Resting/);

          // --- DIRECT START, and opening material with the clock untouched --
          await page.getByRole('button', { name: 'Start a block' }).click();
          await page.getByRole('button', { name: 'Finish' }).waitFor({ timeout: 20_000 });
          const clockBefore = await page.locator('main').innerText();
          // Material on the practice screen is ONE CLOSED disclosure.
          const materialToggle = page.getByRole('button', { name: /Material/ }).first();
          // CLOSED until asked for: nothing is listed before the tap.
          expect(await page.getByRole('button', { name: 'Open' }).count()).toBe(0);
          await materialToggle.click();
          const openButtons = page.getByRole('button', { name: 'Open' });
          await expect.poll(() => openButtons.count()).toBeGreaterThan(0);
          // Every control has an accessible name and is reachable by keyboard.
          await page.keyboard.press('Tab');
          expect(await page.evaluate(() => document.activeElement?.tagName ?? '')).not.toBe('BODY');
          // Opening a file never disturbs the running block.
          expect((await page.locator('main').innerText()).includes('Finish')).toBe(
            clockBefore.includes('Finish'),
          );
          const blocksBefore = (await db(app)).blocks.length;
          // The harness accepts the confirm() for the whole journey.
          await page.getByRole('button', { name: 'Discard block' }).click();
          expect((await db(app)).blocks).toHaveLength(blocksBefore);

          // --- MIXED DIRECTION: Farsi wraps, English labels stay isolated ----
          await goTo(app, '/repertoire');
          await page.getByRole('button', { name: 'Practice list' }).click();
          await page.getByPlaceholder('Search items…').first().waitFor({ timeout: 20_000 });
          const wrapped = await page.evaluate(() => {
            const el = [...document.querySelectorAll('[dir="auto"]')].find((n) =>
              /[؀-ۿ]/.test(n.textContent ?? ''),
            );
            if (!el) return null;
            const box = el.getBoundingClientRect();
            return { rtl: getComputedStyle(el).direction, overflows: el.scrollWidth > Math.ceil(box.width) + 1 };
          });
          expect(wrapped).not.toBeNull();
          expect(wrapped!.rtl).toBe('rtl');
          expect(wrapped!.overflows).toBe(false);

          // --- REPEAT REFRESH: nothing at all; then ONE new class -----------
          // IDLE after a reload: the acceptance is known; no fetch is claimed.
          await reload(app);
          await openSettings(app);
          const reopened = await indexFacts(app);
          expect(reopened).toMatch(/Last accepted on this device \d{4}-\d{2}-\d{2} \d{2}:\d{2}\./);
          expect(reopened).not.toContain('Index fetched');
          // Newly published diagnostics are a change: the preview, and Apply.
          const mac = await withMacQuestions(INDEX_TEXT);
          publishSourceIndex(remote, mac.text, 'aa11bb2');
          await refresh(app);
          await page.getByRole('button', { name: 'Apply' }).click();
          await page.getByText('Archive updated.').waitFor({ timeout: 30_000 });
          // The completed result keeps what it was fetched from inspectable:
          // the published commit and every file-by-file note, not only the
          // classes the summary names.
          const appliedFacts = await indexFacts(app);
          expect(appliedFacts).toMatch(/Index [0-9a-f]{12} · published commit aa11bb2/);
          expect(appliedFacts).toMatch(/needing attention, file by file \(\d+\)/i);
          for (const reason of ['Roster not confirmed.', 'Piece not registered.']) expect(appliedFacts).toContain(reason);
          // Once that graph is current and saved, the check IS the result — each
          // class named, the Mac's one instruction said once, and nothing to
          // Apply, confirm or cancel. Storage is untouched by it.
          await persistedUntil(app, (st) => (st.state as { db: Db }).db, (d) => JSON.stringify(d.archiveSources).includes('Piece not registered.'));
          const unchanged = await durable(app);
          await refresh(app);
          const result = await settledResult(app).innerText();
          for (const n of mac.classes) expect(result).toMatch(new RegExp(`Class ${n} — `));
          expect(result.split('Answer these in Setar classes on the Mac').length - 1).toBe(1);
          for (const name of ['Apply', 'Already current', 'Cancel']) expect(await page.getByRole('button', { name, exact: true }).count(), name).toBe(0);
          const fetchedFacts = await indexFacts(app);
          expect(fetchedFacts).toMatch(/Index fetched .*Last accepted on this device/);
          await quietWindow(app, 1_000);
          expect(await durable(app), 'a check that found nothing writes nothing').toBe(unchanged);

          // A transport failure on the same screen leaves the whole successful
          // fetch available. The next successful fetch replaces it together.
          remote.sourceIndex = null;
          await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
          await page.getByRole('alert').filter({ hasText: 'No source index has been published' }).waitFor();
          expect(await indexFacts(app), 'last fetch after a failed refresh').toBe(fetchedFacts);
          expect(await durable(app), 'a failed fetch writes nothing').toBe(unchanged);

          const nextIndex = await withSession40(INDEX_TEXT);
          publishSourceIndex(remote, nextIndex, 'cc33dd4');
          await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
          await page.getByRole('button', { name: 'Apply' }).waitFor();
          const nextFacts = await indexFacts(app);
          expect(nextFacts).toContain(`Index ${JSON.parse(nextIndex).contentHash.slice(0, 12)} · published commit cc33dd4`);
          expect(nextFacts).not.toContain('aa11bb2');
          expect(await page.locator('main').innerText()).toMatch(/Will add 0 pieces and 1 classes/);
          await page.getByRole('button', { name: 'Apply' }).click();
          await page.getByText('Archive updated.').waitFor({ timeout: 30_000 });
          const delta = await persistedUntil(
            app,
            (s) => (s.state as { db: Db }).db,
            (d) => d.lessons.length === 41,
          );
          expect(delta.items.filter((i) => i.source)).toHaveLength(94);

          // --- A RENDERED METADATA SUGGESTION, and the choice that applies it
          // The registry improves. That is an OFFER, field by field: nothing
          // about the owner's own piece changes until they say so, and the
          // choice must survive the commit even when the index behind it is
          // already the one installed.
          const better = await withBetterComposer(INDEX_TEXT);
          publishSourceIndex(remote, better.text, 'source-index-commit-4');
          await refresh(app);
          const offerRow = page.getByRole('button', { name: 'Use archive value' });
          await offerRow.first().waitFor({ timeout: 20_000 });
          const offerText = await page.locator('main').innerText();
          // The section label is rendered uppercase by the stylesheet, and
          // innerText returns what is actually rendered.
          expect(offerText).toMatch(/archive metadata differs/i);
          expect(offerText).toContain(better.key);
          expect(offerText).toContain(NEW_COMPOSER);
          // Keeping the owner's value is the default answer, said as one.
          expect(await page.getByRole('button', { name: 'Keep my value' }).first().getAttribute('aria-pressed')).toBe('true');
          // Applying WITHOUT answering updates the source graph and leaves the
          // owner's own piece exactly as it was.
          await page.getByRole('button', { name: 'Apply' }).click();
          await page.getByText('Archive updated.').waitFor({ timeout: 30_000 });
          const unanswered = await persistedUntil(
            app,
            (s) => (s.state as { db: Db }).db,
            (d) => d.archiveSources[0]!.pieces.some((p) => (p as { composer: string }).composer === NEW_COMPOSER),
          );
          expect(unanswered.items.find((i) => i.source?.pieceKey === better.key)!.persian?.composer).toBe(better.was);

          // THE SAME INDEX, a NEW answer. The registry has not changed since
          // that graph was accepted, so nothing is OFFERED again — the owner's
          // value stands — but the difference is there to review on request,
          // and an answer given there is written, not thrown away as "Already
          // current".
          const beforeChoice = await durable(app);
          await refresh(app);
          await settledResult(app).waitFor();
          expect(await page.getByRole('button', { name: 'Use archive value' }).count()).toBe(0);
          await page.locator('summary', { hasText: 'Technical details' }).click();
          await page
            .getByRole('group', { name: `composer of ${better.key}` })
            .getByRole('button', { name: 'Use archive value' })
            .click();
          // The deliberate choice is a change: the preview and Apply return.
          await page.getByRole('button', { name: 'Apply' }).waitFor({ timeout: 20_000 });
          expect(await durable(app), 'choosing writes nothing before Apply').toBe(beforeChoice);
          await page.getByRole('button', { name: 'Apply' }).click();
          await page.getByText('Archive updated.').waitFor({ timeout: 30_000 });
          const answeredDb = await persistedUntil(
            app,
            (s) => (s.state as { db: Db }).db,
            (d) => d.items.find((i) => i.source?.pieceKey === better.key)?.persian?.composer === NEW_COMPOSER,
          );
          // Only that field moved: the piece keeps its title and its history.
          expect(answeredDb.items.find((i) => i.source?.pieceKey === better.key)!.title).toBe(better.key);
          expect(answeredDb.blocks).toHaveLength(1);
          // Exactly that change, and nothing else in the database: with that
          // one field, its edit time and the acceptance time masked, before
          // and after are equal.
          const was = (JSON.parse(beforeChoice) as { d: Db }).d;
          const masked = (d: Db) => ({
            ...d,
            archiveSources: d.archiveSources.map((a) => ({ ...a, acceptedAt: '·' })),
            items: d.items.map((i) => (i.source?.pieceKey === better.key ? { ...i, persian: { ...i.persian, composer: '·' }, updatedAt: '·' } : i)),
          });
          expect(was.items.find((i) => i.source?.pieceKey === better.key)!.persian?.composer).toBe(better.was);
          expect(masked(answeredDb)).toEqual(masked(was));
          // …and the difference is gone, because it has been taken.
          await refresh(app);
          await settledResult(app).waitFor();
          expect(await page.getByRole('group', { name: `composer of ${better.key}` }).count()).toBe(0);

          // --- AN INVALID INDEX IS ACTIONABLE, and changes nothing ----------
          publishSourceIndex(remote, '{"format":"setar-archive-index","version":99}', 'source-index-commit-3');
          await openSettings(app);
          await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
          await page.getByRole('alert').first().waitFor({ timeout: 30_000 });
          expect(await page.getByRole('alert').first().innerText()).toMatch(/newer scanner/);

          // --- A RELOAD PROVES IT: no duplicates, no fabricated history -----
          await reload(app);
          const persisted = await db(app);
          expect(persisted.lessons).toHaveLength(41);
          expect(persisted.items.filter((i) => i.source)).toHaveLength(94);
          expect(new Set(persisted.items.map((i) => i.id)).size).toBe(persisted.items.length);
          expect(new Set(persisted.lessons.map((l) => l.id)).size).toBe(persisted.lessons.length);
          expect(persisted.blocks).toHaveLength(1);
          // MESSAGES, not Error objects: `toEqual([])` on an array of Errors
          // reports "expected [ …(1) ] to deeply equal []" and nothing else,
          // so the one thing a CI-only failure needs to say — what the browser
          // actually reported, and what the harness saw around it — is exactly
          // what it withholds. Every other journey already asserts this way.
          expect(app.pageErrors.map((e) => e.message)).toEqual([]);
          // THE REPO IS BOOTSTRAPPED ONCE. While the fake answered
          // `git/ref/heads/main` with 404 after its own bootstrap, every later
          // sync — the reload above, the manual ones — re-entered `initialize()`
          // and issued another `PUT contents/README.md`. The one README PUT that
          // remains is the first sync's, and `connectSync` now waits for it to
          // FINISH before this journey drives on: a bootstrap still in flight
          // when the next navigation tore the document down is what GitHub's
          // Linux WebKit reported as the access-control page error above.
          expect(remote.calls.filter((c) => c.startsWith('PUT contents/README.md'))).toHaveLength(1);
        } finally {
          await app.close();
        }
      }
    }
  });

  // "Current" is said only of what storage holds, whichever screen made the
  // write and whatever lands it: a save still on its way when the screen that
  // made it was left, then refused; a retry; a later unrelated save that
  // carries the graph; a refused Restore. The earlier version of this test
  // refused storage only while the Apply screen stayed mounted, so a write
  // outliving its screen, and a save landed by something other than the
  // archive's own commit, were never seen.
  it('archive Refresh keeps a failed local save retryable when the published index is unchanged', async () => {
    for (const engine of ['chromium', 'webkit'] as Engine[]) {
      const app = await openPracticeApp({ now: NOW, viewport: PHONE, engine, initScript: HELD_WRITES });
      try {
        const { page } = app;
        const remote = await setUp(app, INDEX_TEXT);
        const old = await durable(app);
        expect((JSON.parse(old) as { d: Db }).d.archiveSources, engine).toHaveLength(0);
        const notSaved = page.getByRole('alert').filter({ hasText: 'Not saved on this device' });
        const tryAgain = notSaved.getByRole('button', { name: 'Try again' });
        const saving = page.getByRole('status').filter({ hasText: 'Saving on this device…' });

        // --- THE SAVE OUTLIVES ITS SCREEN: held, left, refused ---------------
        await refresh(app);
        await holdWrites(page);
        await page.getByRole('button', { name: 'Apply' }).click();
        await goTo(app, '/', { arrival: 'Today' });
        await openSettings(app);
        await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
        await saving.waitFor({ timeout: 30_000 });
        expect(await settledResult(app).count(), `${engine}: held`).toBe(0);
        // (Storage is not read while a write is held: a read waits behind it.)
        // Refused while no screen that made it is open: said where it stands.
        await answerWrites(page, false);
        await tryAgain.waitFor({ timeout: 30_000 });
        expect(await saving.count(), `${engine}: refused`).toBe(0);
        expect(await settledResult(app).count(), `${engine}: refused`).toBe(0);
        expect(await page.getByText('Archive updated.').count(), engine).toBe(0);

        // The published index is the one memory already holds: a plain Refresh
        // must still say the save is owed, never "Already current".
        await openSettings(app);
        expect(await page.getByText(/^Index fetched /).count(), `${engine}: a fresh screen`).toBe(0);
        await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
        await page.getByText(/^Index fetched /).waitFor({ state: 'attached', timeout: 30_000 });
        await tryAgain.waitFor({ timeout: 30_000 });
        expect(await settledResult(app).count(), `${engine}: unchanged hash`).toBe(0);
        expect(await page.getByText('Already current.').count(), `${engine}: unchanged hash`).toBe(0);
        expect(await indexFacts(app), `${engine}: first fetch still only in memory`).not.toContain('Accepted index');

        // --- LEAVE AND RETURN: the owed save is still said, and retryable ---
        await goTo(app, '/', { arrival: 'Today' });
        await openSettings(app);
        await tryAgain.waitFor({ timeout: 20_000 });
        expect(await settledResult(app).count(), `${engine}: returned`).toBe(0);
        // Storage still holds the copy from before the refresh, exactly.
        expect(await durable(app), `${engine}: old durable copy`).toBe(old);

        // --- TRY AGAIN, with storage working: one save, acknowledged --------
        // (Refreshed on this screen first, so it has a fetched index to keep.)
        await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
        await page.getByText(/^Index fetched /).waitFor({ state: 'attached', timeout: 30_000 });
        await tryAgain.click();
        await page.getByText('Saved on this device.').waitFor({ timeout: 30_000 });
        await quietWindow(app, 500);
        expect(await notSaved.count(), `${engine}: acknowledged`).toBe(0);
        // A save-only retry keeps the fetched index inspectable.
        const savedFacts = await indexFacts(app);
        expect(savedFacts, `${engine}: details after the retry`).toMatch(/Index [0-9a-f]{12} · published commit source-/);
        expect(savedFacts).toContain(`Accepted index ${JSON.parse(INDEX_TEXT).contentHash.slice(0, 12)}`);
        await persistedUntil(app, (st) => (st.state as { db: Db }).db, (d) => d.archiveSources.length === 1);
        await reload(app);
        const saved = await db(app);
        // The one correct change: the graph, its 35 new and 4 adopted classes,
        // its 94 pieces — once each — and the owner's own data as it was.
        const before = (JSON.parse(old) as { d: Db }).d;
        expect(saved.archiveSources, engine).toHaveLength(1);
        expect([saved.lessons.length, saved.items.length], engine).toEqual([40, 96]);
        expect(saved.lessons.filter((l) => l.source), engine).toHaveLength(39);
        expect(saved.items.filter((i) => i.source), engine).toHaveLength(94);
        expect(new Set(saved.items.map((i) => i.id)).size, engine).toBe(saved.items.length);
        expect(saved.blocks, engine).toEqual(before.blocks);
        // …and nothing more is owed.
        await openSettings(app);
        await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
        await settledResult(app).waitFor({ timeout: 30_000 });
        expect(await notSaved.count(), `${engine}: settled`).toBe(0);

        // --- A LATER SAVE CARRIES IT: a new class refused, then the theme ----
        // The archive's own commit is refused; an unrelated whole-state save
        // then lands — and with it the graph. Not saved goes, here and on the
        // next visit, and the check says current.
        publishSourceIndex(remote, await withSession40(INDEX_TEXT), 'source-index-commit-2');
        await refresh(app);
        await breakStorage(app);
        await page.getByRole('button', { name: 'Apply' }).click();
        await tryAgain.waitFor({ timeout: 30_000 });
        await repairStorage(app);
        await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Dark' }).click();
        await persistedUntil(app, (st) => (st.state as { db: Db }).db.lessons.length, (n) => n === 41);
        await quietWindow(app, 500);
        expect(await notSaved.count(), `${engine}: landed by the theme`).toBe(0);
        await goTo(app, '/', { arrival: 'Today' });
        await openSettings(app);
        expect(await notSaved.count(), `${engine}: landed by another save`).toBe(0);
        await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
        await settledResult(app).waitFor({ timeout: 30_000 });

        // A refused Restore is still owed both here and after returning.
        // Either an unrelated acknowledgement or the explicit retry settles it.
        const shared = (await db(app)).items.find((i) => i.source?.pieceKey === 'ماهور-ردیف-میرزاعبدالله')!;
        const suppressions = (st: { state: unknown }) => (st.state as { db: Db }).db.archiveSources[0]!.suppressions.length;
        for (const via of ['theme', 'retry'] as const) {
          await goTo(app, `/items/${shared.id}`);
          await page.getByRole('button', { name: /^Hide نمونه 1/ }).click();
          await persistedUntil(app, suppressions, (n) => n === 1);
          const hidden = await durable(app);
          await refresh(app);
          await breakStorage(app);
          await page.locator('summary', { hasText: 'Hidden and removed from the archive' }).click();
          await page.getByRole('button', { name: /^Restore File / }).click();
          const restoreRetry = page.getByRole('alert').filter({ hasText: 'Restore of' }).getByRole('button', { name: 'Try again' });
          await restoreRetry.waitFor({ timeout: 20_000 });
          expect(await settledResult(app).count(), `${engine}: refused Restore`).toBe(0);
          expect(await durable(app), `${engine}: still hidden on disk`).toBe(hidden);
          if (via === 'theme') {
            await repairStorage(app);
            await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Light' }).click();
            await settledResult(app).waitFor();
            await page.getByRole('status').filter({ hasText: /Restore of .*Saved\./ }).waitFor();
            expect(await restoreRetry.count(), `${engine}: later acknowledgement retires this Restore's failure`).toBe(0);
          } else {
            await goTo(app, '/', { arrival: 'Today' });
            await openSettings(app);
            await page.getByRole('button', { name: 'Refresh Setar archive' }).click();
            await page.getByText(/^Index fetched /).waitFor({ state: 'attached', timeout: 30_000 });
            await tryAgain.waitFor({ timeout: 30_000 });
            expect(await settledResult(app).count(), `${engine}: refused Restore after returning`).toBe(0);
            await repairStorage(app);
            await tryAgain.click();
            await page.getByText('Saved on this device.').waitFor({ timeout: 30_000 });
          }
          await persistedUntil(app, suppressions, (n) => n === 0);
        }
        expect(app.pageErrors.map((e) => e.message), engine).toEqual([]);
      } finally {
        await app.close();
      }
    }
   }, 600_000);
});
