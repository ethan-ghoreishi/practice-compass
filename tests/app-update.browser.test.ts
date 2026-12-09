import { cpSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, globSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { createItem, SCHEMA_VERSION } from '../src/domain';
import {
  APP_BASE as BASE,
  UPDATE_OFFER as OFFER,
  buildCommit,
  buildTemp,
  goTo,
  importBackup,
  importOutcome,
  readPersistedState,
  entryOf,
  foreground,
  host,
  openSettings,
  openWindow,
  persistedUntil,
  quietWindow,
  removeBuilds,
  runs,
  tapReload,
  untilActive,
  untilWaiting,
  viteBuild,
  withBrowser,
  workerVariant,
  type Engine,
  type PracticeApp,
} from './practiceBrowser';
// @ts-expect-error — no type declarations for the .mjs build module.
import * as stampModule from '../scripts/app-version.mjs';

// ---------------------------------------------------------------------------
// Taking a new version, on REAL production builds served by a local host
// (tests/practiceBrowser.ts): A and V2 built from this repository with
// different stamps (the explicit override), each served from its own
// directory, so A's chunks are gone the moment V2 is served; V3, a byte-variant
// of V2's sw.js; and B, built from a tree holding ONLY the stamp module's
// listed inputs, without the files it says the build never reads, with A's
// stamp. No network beyond localhost; dist/ is never touched.
//
// What this proves: the service-worker lifecycle the app drives, in Chromium
// and WebKit. What it cannot: GitHub Pages' CDN, or the installed iPhone and
// Dock apps — those are the owner's checks.
// ---------------------------------------------------------------------------

const { BUILD_INPUTS, NOT_BUILD_INPUTS } = stampModule as { BUILD_INPUTS: string[]; NOT_BUILD_INPUTS: string[] };
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Every file under `dir`, relative, sorted. */
function filesIn(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(relative(dir, p));
    }
  };
  walk(dir);
  return out.sort();
}

interface Builds {
  A: string;
  V2: string;
  V3: string;
  B: string;
}
let built: Builds | null = null;
/** The builds both checks share, made once. */
function builds(): Builds {
  if (built) return built;
  const A = viteBuild('stamp-A');
  const V2 = viteBuild('stamp-V2');
  // V3: the same app as V2, its worker script a different byte sequence.
  const V3 = workerVariant(V2, 'V3');
  // B: a tree holding only what the stamp module says the build reads.
  const tree = buildTemp('pc-inputs-');
  for (const spec of BUILD_INPUTS) {
    const names = spec.includes('*') ? readdirSync(ROOT).filter((n) => new RegExp(`^${spec.replace('.', '\\.').replace('*', '.*')}$`).test(n)) : [spec];
    for (const name of names) cpSync(join(ROOT, name), join(tree, name), { recursive: true });
  }
  // …and without the files it says the build never reads: they must not matter.
  const unread = NOT_BUILD_INPUTS.flatMap((glob) => globSync(glob, { cwd: tree }));
  expect(unread.length).toBeGreaterThan(0);
  for (const name of unread) rmSync(join(tree, name));
  symlinkSync(join(ROOT, 'node_modules'), join(tree, 'node_modules'), 'dir');
  const B = viteBuild('stamp-A', tree);
  built = { A, V2, V3, B };
  return built;
}

afterAll(removeBuilds);

const RUNTIME_ERROR = 'More failed on its own';

/** The release the owner's devices run today (2026-11-30·c1b85b3): its page and worker predate RELEASE. */
const SHIPPED = 'c1b85b3';
const T = '2026-11-20T09:00:00.000Z';
const ITEM = 'it-kept';
const ATT = { id: 'att-kept', ownerType: 'item', ownerId: ITEM, mime: 'text/plain', name: 'take.txt', size: 10, kind: 'other', createdAt: T };
const ATT_BYTES = 'kept 41\n!!';

/** A known record with its review date (and, in Chromium, its attachment's bytes) — WebKit seeds state only. */
function seedBackup(engine: Engine): string {
  const data = {
    schemaVersion: SCHEMA_VERSION,
    instruments: [{ id: 'inst-setar', name: 'Setar', family: 'Persian', active: true, createdAt: T, updatedAt: T }],
    materials: [],
    items: [{ ...createItem({ instrumentId: 'inst-setar', title: 'Kept across the update', itemType: 'gusheh', status: 'usable' }, new Date(T)), id: ITEM, nextReviewDate: '2026-12-24', nextReviewSource: 'user' }],
    blocks: [],
    reviews: [{ id: 'rev-kept', practiceItemId: ITEM, dueDate: '2026-12-24', reviewType: 'retention', createdAt: T, updatedAt: T }],
    pathways: [],
    pathwayStages: [],
    pathwayRoutines: [],
    attachments: engine === 'chromium' ? [ATT] : [],
    lessons: [],
    lessonAgenda: [],
    archiveSources: [],
    musicTerms: [],
  };
  const files = engine === 'chromium' ? [{ id: ATT.id, ownerId: ITEM, mime: ATT.mime, name: ATT.name, data: Buffer.from(ATT_BYTES).toString('base64') }] : undefined;
  return JSON.stringify({ app: 'practice-compass', schemaVersion: SCHEMA_VERSION, exportedAt: T, data, ...(files ? { files } : {}) });
}

/** What must survive taking a release: the record, its date, its review row, a device setting, the bytes. */
async function kept(app: PracticeApp): Promise<unknown> {
  const { state } = (await readPersistedState(app)) as { state: { theme: string; db: { items: { id: string; nextReviewDate?: string }[]; reviews: { id: string; dueDate: string }[] } } };
  const bytes = await app.page.evaluate(
    (id) =>
      new Promise<string | null>((resolve, reject) => {
        const req = indexedDB.open('practice-compass');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const h = req.result;
          const get = h.transaction('deviceFiles', 'readonly').objectStore('deviceFiles').get(id);
          get.onsuccess = () => {
            const row = get.result as { blob?: Blob } | undefined;
            if (!row?.blob) return (h.close(), resolve(null));
            void row.blob.text().then((t) => (h.close(), resolve(t)));
          };
          get.onerror = () => reject(get.error);
        };
      }),
    ATT.id,
  );
  return {
    review: state.db.items.find((i) => i.id === ITEM)?.nextReviewDate,
    row: state.db.reviews.find((r) => r.id === 'rev-kept')?.dueDate,
    theme: state.theme,
    bytes,
  };
}

describe('taking a new version', () => {
  it('a published update installs on the first reload in both engines without loops or surprise reloads', async () => {
    const b = builds();
    const [entryA, entryV2] = [entryOf(b.A), entryOf(b.V2)];
    expect(entryA).not.toBe(entryV2);
    const OLD = buildCommit(SHIPPED, 'stamp-shipped');
    // V2 with one route's own code throwing: the same release, a bug in it.
    const moreChunk = readdirSync(join(b.V2, 'assets')).find((f) => /^More-[\w-]+\.js$/.test(f))!;
    expect(moreChunk).toBeTruthy();
    const broken = buildTemp('pc-broken-');
    cpSync(b.V2, broken, { recursive: true });
    writeFileSync(join(broken, 'assets', moreChunk), `throw new TypeError(${JSON.stringify(RUNTIME_ERROR)});\n`);
    // V2 served beside A's OWN More code, which throws: a different index, and a module that ran.
    const moreChunkA = readdirSync(join(b.A, 'assets')).find((f) => /^More-[\w-]+\.js$/.test(f))!;
    const mixed = buildTemp('pc-mixed-');
    cpSync(b.V2, mixed, { recursive: true });
    writeFileSync(join(mixed, 'assets', moreChunkA), `throw new TypeError(${JSON.stringify(RUNTIME_ERROR)});\n`);
    for (const engine of ['chromium', 'webkit'] as Engine[]) {
      await withBrowser(engine, async (browser) => {
        const h = await host(b.A);
        const fresh = () => browser.newContext({ viewport: { width: 390, height: 844 } });
        try {
          // --- (A) UNCONTROLLED: its own first install is no offer; V2 found late is
          let ctx = await fresh();
          let w = await openWindow(ctx, h);
          await untilActive(w);
          expect(await runs(w)).toEqual({ controlled: false, entry: entryA });
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine} A: first install`).toBe(0);
          h.serve(b.V2);
          await foreground(w);
          await untilWaiting(w);
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          await tapReload(w, 3);
          expect(await runs(w), `${engine} A: late`).toEqual({ controlled: true, entry: entryV2 });
          await quietWindow(w.app, 1_500);
          expect(w.loads(), `${engine} A: one reload`).toBe(1);
          expect(await w.page.getByText(OFFER).count(), `${engine} A: nothing left to offer`).toBe(0);
          expect(w.errors.map((e) => e.message)).toEqual([]);
          await ctx.close();

          // …and V2 found EARLY: the page runs A, but V2 is the first worker it installs.
          h.serve(b.A);
          ctx = await fresh();
          const held = h.holdWorker();
          const page = await ctx.newPage();
          const errors: Error[] = [];
          page.on('pageerror', (e) => errors.push(e));
          await page.goto(`${h.origin}${BASE}`);
          await held.arrived;
          h.serve(b.V2);
          held.release();
          await page.getByRole('navigation', { name: 'Primary' }).waitFor({ timeout: 30_000 });
          let loads = 0;
          page.on('load', () => (loads += 1));
          w = { page, loads: () => loads, errors, app: { page } as PracticeApp };
          await untilActive(w);
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          expect(await runs(w), `${engine} A: early`).toEqual({ controlled: false, entry: entryA });
          await tapReload(w);
          expect(await runs(w), `${engine} A: early lands on V2`).toEqual({ controlled: true, entry: entryV2 });
          await quietWindow(w.app, 1_500);
          expect(w.loads(), `${engine} A: early, one reload`).toBe(1);
          expect(await w.page.getByText(OFFER).count(), `${engine} A: early, nothing left`).toBe(0);
          expect(w.errors.map((e) => e.message)).toEqual([]);
          await ctx.close();

          // --- (B) CONTROLLED, then (E) the same build served across foreground checks
          h.serve(b.A);
          ctx = await fresh();
          w = await openWindow(ctx, h);
          await untilActive(w);
          await w.page.reload();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          expect(await runs(w)).toEqual({ controlled: true, entry: entryA });
          h.serve(b.V2);
          await foreground(w);
          await untilWaiting(w);
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          const beforeTap = w.loads();
          await tapReload(w, 3);
          expect(await runs(w), `${engine} B`).toEqual({ controlled: true, entry: entryV2 });
          // The stamp Settings names is the new build's.
          await openSettings(w.app);
          await w.page.getByText('build stamp-V2').waitFor({ timeout: 20_000 });
          await w.page.getByRole('link', { name: 'Today' }).click();
          await foreground(w);
          await foreground(w);
          await foreground(w);
          await quietWindow(w.app, 2_000);
          expect(w.loads() - beforeTap, `${engine} E: reloads`).toBe(1);
          expect(await w.page.getByText(OFFER).count(), `${engine} E: no offer`).toBe(0);
          expect(w.errors.map((e) => e.message)).toEqual([]);
          await ctx.close();

          // --- (C) TWO WINDOWS: one tap reloads only its own window
          h.serve(b.A);
          ctx = await fresh();
          const one = await openWindow(ctx, h);
          await untilActive(one);
          await one.page.reload();
          await one.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          const two = await openWindow(ctx, h);
          expect((await runs(two)).controlled).toBe(true);
          const [oneLoads, twoLoads] = [one.loads(), two.loads()];
          h.serve(b.V2);
          await foreground(one);
          await untilWaiting(one);
          await one.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          await two.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          await tapReload(one);
          expect(await runs(one)).toEqual({ controlled: true, entry: entryV2 });
          await quietWindow(two.app, 2_000);
          // The other window did NOT reload; it still runs A and still offers V2.
          expect([one.loads() - oneLoads, two.loads() - twoLoads], `${engine} C: reloads`).toEqual([1, 0]);
          expect((await runs(two)).entry).toBe(entryA);
          await two.page.getByText(OFFER).waitFor();
          // A route whose A code is gone (More, never loaded in this window): the
          // offer in its place, no page error, no reload.
          await two.page.getByRole('link', { name: 'More' }).click();
          await two.page.locator('a.tab.active', { hasText: 'More' }).waitFor();
          await two.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          await quietWindow(two.app, 1_500);
          expect(await two.page.getByRole('heading', { name: 'More', exact: true }).count(), `${engine} C: missing route`).toBe(0);
          expect([two.loads() - twoLoads, two.errors.map((e) => e.message)]).toEqual([0, []]);
          // Its own tap lands it on V2, at that route.
          await tapReload(two);
          await two.page.getByRole('heading', { name: 'More', exact: true }).waitFor({ timeout: 20_000 });
          expect(await runs(two)).toEqual({ controlled: true, entry: entryV2 });
          expect([two.loads() - twoLoads, one.errors.map((e) => e.message), two.errors.map((e) => e.message)]).toEqual([1, [], []]);
          await ctx.close();

          // --- (D) V3 supersedes a waiting V2: the tap lands on V3
          h.serve(b.A);
          ctx = await fresh();
          w = await openWindow(ctx, h);
          await untilActive(w);
          await w.page.reload();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          h.serve(b.V2);
          await foreground(w);
          await untilWaiting(w);
          // Mark the waiting V2 so its fate can be read back.
          await w.page.evaluate(() =>
            navigator.serviceWorker.getRegistration().then((reg) => {
              const v2 = reg!.waiting!;
              (window as unknown as { __v2: ServiceWorker }).__v2 = v2;
            }),
          );
          const superseded = w.page.evaluate(
            () =>
              new Promise<string>((done) => {
                const v2 = (window as unknown as { __v2: ServiceWorker }).__v2;
                v2.addEventListener('statechange', () => {
                  if (v2.state === 'redundant') done(v2.state);
                });
              }),
          );
          h.serve(b.V3);
          await foreground(w);
          expect(await superseded).toBe('redundant');
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          const loadsBeforeD = w.loads();
          await tapReload(w);
          // Controlled by the worker that superseded V2 — V3 — and nothing left to offer.
          const after = await w.page.evaluate(() =>
            navigator.serviceWorker.getRegistration().then((reg) => ({ waiting: !!reg?.waiting, controlled: !!navigator.serviceWorker.controller })),
          );
          expect(after).toEqual({ waiting: false, controlled: true });
          await quietWindow(w.app, 1_500);
          expect(w.loads() - loadsBeforeD, `${engine} D: reloads`).toBe(1);
          expect(await w.page.getByText(OFFER).count(), `${engine} D: no offer`).toBe(0);
          await ctx.close();

          // --- (F) on /close the offer waits until Save or Discard
          h.serve(b.A);
          ctx = await fresh();
          w = await openWindow(ctx, h);
          await untilActive(w);
          await w.page.reload();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          const loadsBeforeF = w.loads();
          await w.page.getByRole('navigation', { name: /Which instrument/ }).getByRole('button', { name: 'Setar', exact: true }).click();
          await w.page.getByRole('button', { name: /Start · 10 min/ }).click();
          await w.page.getByRole('button', { name: 'Finish' }).click();
          await w.page.getByRole('button', { name: 'Discard without saving' }).waitFor();
          h.serve(b.V2);
          await foreground(w);
          await untilWaiting(w);
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine} F: waits on /close`).toBe(0);
          await w.page.getByRole('button', { name: 'Discard without saving' }).click();
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          expect([w.loads() - loadsBeforeF, w.errors.map((e) => e.message)]).toEqual([0, []]);
          await ctx.close();

          // …and when ANOTHER route's code is gone. An uncontrolled window
          // fetches its code from the server: it practises once under A (the
          // practice and close screens' code now loaded), then V2 is served.
          // Only More's asset is gone, while the entry still returns 200.
          // Recovery is available here and disappears on leaving More.
          h.serve(b.A);
          ctx = await fresh();
          w = await openWindow(ctx, h);
          await untilActive(w);
          expect((await runs(w)).controlled, `${engine} F: uncontrolled`).toBe(false);
          const loadsBeforeF2 = w.loads();
          const practiseToClose = async () => {
            await w.page.getByRole('navigation', { name: /Which instrument/ }).getByRole('button', { name: 'Setar', exact: true }).click();
            await w.page.getByRole('button', { name: /Start · 10 min/ }).click();
            await w.page.getByRole('button', { name: 'Finish' }).click();
            await w.page.getByRole('button', { name: 'Discard without saving' }).waitFor();
          };
          await practiseToClose();
          await w.page.getByRole('button', { name: 'Discard without saving' }).click();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          h.refuse((path) => path.endsWith(moreChunkA), 404);
          await w.page.getByRole('link', { name: 'More' }).click();
          await w.page.locator('a.tab.active', { hasText: 'More' }).waitFor();
          await w.page.getByText('Reload to open this screen.').waitFor({ timeout: 20_000 });
          expect(await w.page.getByText(OFFER).count(), `${engine} F: a same-release recovery is not an update`).toBe(0);
          await w.page.getByRole('link', { name: 'Today' }).click();
          await w.page.getByRole('heading', { name: 'Today' }).waitFor();
          expect(await w.page.getByRole('button', { name: 'Reload' }).count(), `${engine} F: recovery ends on leaving More`).toBe(0);
          h.refuse(null);
          await practiseToClose();
          h.serve(b.V2);
          await foreground(w);
          await untilWaiting(w);
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine} F: genuine update waits on /close`).toBe(0);
          await w.page.getByRole('button', { name: 'Discard without saving' }).click();
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          expect([w.loads() - loadsBeforeF2, w.errors.map((e) => e.message)]).toEqual([0, []]);
          await ctx.close();

          // A static dependency of Close is gone, though Close's own asset
          // and the entry are still available: recovery stands in for it —
          // at whatever path the router reaches it by (`#close/` here, its
          // trailing slash and missing leading one). The tap is its way
          // forward over practice: the window reloads onto A's worker, whose
          // build serves the close screen, the block kept.
          h.serve(b.A);
          ctx = await fresh();
          w = await openWindow(ctx, h);
          await untilActive(w);
          const loadsBeforeF3 = w.loads();
          await w.page.getByRole('navigation', { name: /Which instrument/ }).getByRole('button', { name: 'Setar', exact: true }).click();
          await w.page.getByRole('button', { name: /Start · 10 min/ }).click();
          await w.page.getByRole('button', { name: 'Finish' }).waitFor();
          h.refuse((path) => /\/SchedulingExplanation-[^/]+\.js$/.test(path), 404);
          await w.page.evaluate(() => void (location.hash = 'close/'));
          await w.page.getByText('Reload to open this screen.').waitFor({ timeout: 20_000 });
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByRole('button', { name: 'Discard without saving' }).count(), `${engine} F: close code gone`).toBe(0);
          expect([w.loads() - loadsBeforeF3, w.errors.map((e) => e.message)]).toEqual([0, []]);
          await tapReload(w);
          await w.page.getByRole('button', { name: 'Discard without saving' }).waitFor({ timeout: 20_000 });
          expect(await runs(w), `${engine} F: recovered at #close/`).toEqual({ controlled: true, entry: entryA });
          expect([w.loads() - loadsBeforeF3, w.errors.map((e) => e.message)]).toEqual([1, []]);
          h.refuse(null);
          await ctx.close();

          // --- (G) THE SHIPPED RELEASE → THIS ONE. Its page and worker are
          // built from git as they shipped, never taught RELEASE: the old page
          // offers, its tap lands on this release, and from then on nothing is
          // offered. The record, its review date, a device setting and (in
          // Chromium) the attachment's bytes come through unchanged.
          h.serve(OLD);
          ctx = await fresh();
          w = await openWindow(ctx, h);
          await untilActive(w);
          await w.page.reload();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          expect(await runs(w), `${engine} G: shipped`).toEqual({ controlled: true, entry: entryOf(OLD) });
          await importBackup(w.app, 'kept.json', seedBackup(engine));
          expect(await importOutcome(w.app), engine).toContain('Imported');
          await w.page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Dark' }).click();
          const expected = { review: '2026-12-24', row: '2026-12-24', theme: 'dark', bytes: engine === 'chromium' ? ATT_BYTES : null };
          await persistedUntil(w.app, (st) => (st.state as { theme: string }).theme, (t) => t === 'dark');
          expect(await kept(w.app), `${engine} G: seeded`).toEqual(expected);
          await goTo(w.app, '/');
          const loadsBeforeG = w.loads();
          h.serve(b.V2);
          await foreground(w);
          await untilWaiting(w);
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          await tapReload(w);
          expect(await runs(w), `${engine} G: landed`).toEqual({ controlled: true, entry: entryV2 });
          await foreground(w);
          await foreground(w);
          await quietWindow(w.app, 1_500);
          expect(w.loads() - loadsBeforeG, `${engine} G: one navigation`).toBe(1);
          expect(await w.page.getByText(OFFER).count(), `${engine} G: nothing more to offer`).toBe(0);
          expect(await kept(w.app), `${engine} G: survived`).toEqual(expected);
          expect(w.errors.map((e) => e.message), `${engine} G`).toEqual([]);

          // --- (H) OFFLINE REOPEN: the new release opens from its own cache,
          // its check fails quietly, and the data is all there.
          await w.page.close();
          // Chromium goes offline; Playwright's WebKit offline mode fails a
          // navigation before the worker can answer it, so there the host
          // itself becomes unreachable — the same failed network to the page.
          const offline = (on: boolean) => (engine === 'chromium' ? ctx.setOffline(on) : h.unreachable(on));
          await offline(true);
          w = await openWindow(ctx, h);
          expect(await runs(w), `${engine} H: offline`).toEqual({ controlled: true, entry: entryV2 });
          await openSettings(w.app);
          await w.page.getByText('build stamp-V2').waitFor({ timeout: 20_000 });
          await foreground(w);
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine} H: offline, no offer`).toBe(0);
          expect(await kept(w.app), `${engine} H: offline data`).toEqual(expected);
          expect([w.loads(), w.errors.map((e) => e.message)], `${engine} H`).toEqual([0, []]);
          await offline(false);
          // RECONNECT checks: quiet for the release it runs…
          const reconnect = () => w.page.evaluate(() => window.dispatchEvent(new Event('online')));
          await reconnect();
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine} H: reconnect, no offer`).toBe(0);
          // …and offering a different one found on reconnect alone.
          h.serve(b.A);
          await reconnect();
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          expect([w.loads(), w.errors.map((e) => e.message)], `${engine} H: reconnect`).toEqual([0, []]);
          await ctx.close();

          // --- (I) A failure that is not removed code is itself. A window the
          // network served loads each route's code from the host: a route that
          // throws, or a host that refuses it, is the page's own error — never
          // an update offered, never a reload. So is a route of an OLDER
          // release that ran and threw while the host serves another index
          // (`old code throws`, A the only worker): a module that ran is never
          // read as removed code, whatever index is served.
          for (const failure of ['throws', 'refused', 'old code throws'] as const) {
            h.serve(failure === 'old code throws' ? b.A : b.V2);
            ctx = await fresh();
            w = await openWindow(ctx, h);
            await untilActive(w);
            expect((await runs(w)).controlled, `${engine} I: uncontrolled`).toBe(false);
            if (failure === 'throws') h.serve(broken);
            else if (failure === 'old code throws') h.serve(mixed);
            else h.refuse((path) => path.endsWith(moreChunk), 503);
            // No error boundary catches a route: the error IS the outcome.
            const surfaced = w.page.waitForEvent('pageerror', { timeout: 20_000 });
            await w.page.getByRole('link', { name: 'More' }).click();
            const error = await surfaced;
            if (failure !== 'refused') expect(error.message, `${engine} I: ${failure}`).toBe(RUNTIME_ERROR);
            await quietWindow(w.app, 1_500);
            expect(await w.page.getByText(OFFER).count(), `${engine} I: ${failure}, no offer`).toBe(0);
            expect(w.loads(), `${engine} I: ${failure}, no reload`).toBe(0);
            h.refuse(null);
            await ctx.close();
          }
        } finally {
          await h.close();
        }
      });
    }
  }, 900_000);

  it('an unchanged app rebuilds byte for byte and offers no update', async () => {
    const b = builds();
    // B — only the listed inputs, A's stamp — equals A, every file, sw.js and its manifest included.
    const files = filesIn(b.A);
    expect(filesIn(b.B)).toEqual(files);
    expect(files).toContain('sw.js');
    expect(files.filter((f) => !readFileSync(join(b.A, f)).equals(readFileSync(join(b.B, f))))).toEqual([]);
    // A different stamp is a different worker.
    expect(readFileSync(join(b.V2, 'sw.js')).equals(readFileSync(join(b.A, 'sw.js')))).toBe(false);

    for (const engine of ['chromium', 'webkit'] as Engine[]) {
      await withBrowser(engine, async (browser) => {
        const h = await host(b.A);
        try {
          const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
          const w = await openWindow(ctx, h);
          await untilActive(w);
          await w.page.reload();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          const before = w.loads();
          await w.page.evaluate(() =>
            navigator.serviceWorker.getRegistration().then((reg) => {
              (window as unknown as { __found: number }).__found = 0;
              reg!.addEventListener('updatefound', () => ((window as unknown as { __found: number }).__found += 1));
            }),
          );
          h.serve(b.B);
          // Each check really asks: the registration's own update() settles each time.
          const check = async () => {
            await foreground(w);
            await w.page.evaluate(() => navigator.serviceWorker.getRegistration().then((reg) => reg!.update()));
          };
          await check();
          await check();
          await check();
          await quietWindow(w.app, 1_500);
          expect(await w.page.evaluate(() => (window as unknown as { __found: number }).__found), `${engine}: no update found`).toBe(0);
          expect(await w.page.getByText(OFFER).count(), `${engine}: no offer`).toBe(0);
          expect([w.loads() - before, w.errors.map((e) => e.message)], engine).toEqual([0, []]);
          await ctx.close();
        } finally {
          await h.close();
        }
      });
    }
  }, 900_000);
});
