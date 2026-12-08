import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { WindowHold } from './appUpdate';
import {
  UPDATE_OFFER as OFFER,
  buildCommit,
  entryOf,
  foreground as foregroundWindow,
  host,
  openSettings,
  openWindow,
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
} from '../../tests/practiceBrowser';

// ---------------------------------------------------------------------------
// The update controller against a fake service-worker container: workers
// install, wait, activate (by this window's tap, another window's, or as a
// first install), get superseded, and a route's code goes missing. Each worker
// answers RELEASE with the release compiled into it — or never, as a worker
// built before that question existed — through a fake message channel whose
// answers the test can hold and deliver late. `fetch` answers with the
// server's index.html, which names that build's entry: the evidence that a
// route's failed code was an update's. The window's hold (practice, an
// unlanded write) and its route are the test's to set.
//
// It is the cheap harness for the orders a real browser will not produce on
// demand: late answers, silent workers, a tap that lands while practice has
// begun. The release check below ALSO runs real production builds on a local
// host in Chromium and WebKit (tests/practiceBrowser.ts); the full upgrade
// journey is tests/app-update.browser.test.ts.
// ---------------------------------------------------------------------------

// Why the production half lives HERE, not under tests/: an acceptance check's
// test name must match exactly one test, and this check's fake-worker half
// needs real timers the tests/ journey scanner refuses. The asset-only
// positive control — a commit changing only public/icon.svg advances the
// release identity — is the build-stamp test (tests/app-version.test.ts, ac-5).

/** The release the owner's devices run today (2026-11-30·c1b85b3): its worker predates RELEASE. */
const SHIPPED = 'c1b85b3';

type Build = string;
const indexHtml = (b: Build) => `<!doctype html><script type="module" crossorigin src="/assets/index-${b}.js"></script>`;
const FREE: WindowHold = { practice: false, unsaved: false };

class FakeWorker extends EventTarget {
  state = 'installing';
  readonly scriptURL = 'https://app.test/sw.js';
  readonly posted: { type?: string }[] = [];
  readonly build: Build;
  /** False: a worker built before RELEASE existed, which never answers it. */
  readonly answers: boolean;
  private readonly world: World;
  constructor(build: Build, world: World, answers = true) {
    super();
    this.build = build;
    this.world = world;
    this.answers = answers;
  }
  postMessage(message: { type?: string }, transfer?: { postMessage(d: unknown): void }[]) {
    if (this.world.postThrows) throw new DOMException('not now', 'InvalidStateError');
    this.posted.push(message);
    if (message?.type === 'SKIP_WAITING' && !this.world.slowActivation && this.world.reg.waiting === this) this.world.activate(this);
    if (message?.type === 'RELEASE' && this.answers) {
      const answer = () => transfer?.[0]?.postMessage(this.build);
      if (this.world.holdAnswers) this.world.heldAnswers.push(answer);
      else answer();
    }
  }
  asked(): number {
    return this.posted.filter((m) => m.type === 'RELEASE').length;
  }
  skips(): number {
    return this.posted.filter((m) => m.type === 'SKIP_WAITING').length;
  }
  setState(s: string) {
    this.state = s;
    this.dispatchEvent(new Event('statechange'));
  }
}

/** A message channel whose answer arrives on a later microtask, as a real one does. */
class FakeChannel {
  port1: { onmessage: ((e: { data: unknown }) => void) | null; close(): void } = { onmessage: null, close: () => undefined };
  port2 = { postMessage: (data: unknown) => queueMicrotask(() => this.port1.onmessage?.({ data })) };
}

class World {
  server: Build;
  registerFails = false;
  updateFails = false;
  offline = false;
  indexStatus = 200;
  postThrows = false;
  slowActivation = false;
  holdAnswers = false;
  heldAnswers: (() => void)[] = [];
  hold: WindowHold = FREE;
  route = '/';
  fetched = 0;
  reloads = 0;
  listeners = 0;
  intervals = 0;
  reg = Object.assign(new EventTarget(), {
    installing: null as FakeWorker | null,
    waiting: null as FakeWorker | null,
    active: null as FakeWorker | null,
    updates: 0,
    update: () => {
      this.reg.updates += 1;
      return this.updateFails ? Promise.reject(new TypeError('sw.js: 503')) : Promise.resolve();
    },
  });
  container = Object.assign(new EventTarget(), {
    controller: null as FakeWorker | null,
    registered: 0,
    register: () => {
      this.container.registered += 1;
      return this.registerFails ? Promise.reject(new Error('refused')) : Promise.resolve(this.reg);
    },
  });
  readonly page: Build;
  constructor(page: Build) {
    this.page = page;
    this.server = page;
  }
  /** The browser finds a worker carrying `build` on the server and starts installing it. */
  find(build: Build, answers = true): FakeWorker {
    const w = new FakeWorker(build, this, answers);
    this.server = build;
    this.reg.installing = w;
    this.reg.dispatchEvent(new Event('updatefound'));
    return w;
  }
  /** It finishes installing: it waits behind an active worker (superseding one already waiting), or activates. */
  installed(w: FakeWorker) {
    this.reg.installing = null;
    if (!this.reg.active) return this.activate(w);
    const old = this.reg.waiting;
    this.reg.waiting = w;
    w.setState('installed');
    old?.setState('redundant');
  }
  /** Activation — a SKIP_WAITING, another window's, or a first install. Controlled windows move to it. */
  activate(w: FakeWorker) {
    const old = this.reg.active;
    if (this.reg.waiting === w) this.reg.waiting = null;
    this.reg.active = w;
    w.setState('activated');
    old?.setState('redundant');
    if (this.container.controller) {
      this.container.controller = w;
      this.container.dispatchEvent(new Event('controllerchange'));
    }
  }
  /** Deliver every held RELEASE answer, oldest first. */
  answerLate() {
    this.holdAnswers = false;
    for (const answer of this.heldAnswers.splice(0)) answer();
  }
}

const flush = async () => {
  for (let i = 0; i < 5; i += 1) await new Promise((r) => setTimeout(r, 0));
};

type Page = Awaited<ReturnType<typeof openPage>>;

/** A fresh page running `world.page`'s release, loaded under `controller` (or none). */
async function openPage(world: World, opts: { controller?: FakeWorker | null; production?: boolean; noServiceWorker?: boolean } = {}) {
  vi.resetModules();
  world.container.controller = opts.controller ?? null;
  const counted = <T extends EventTarget>(t: T): T => {
    const add = t.addEventListener.bind(t);
    t.addEventListener = ((type: string, fn: EventListenerOrEventListenerObject | null, o?: AddEventListenerOptions | boolean) => {
      world.listeners += 1;
      add(type, fn, o);
    }) as T['addEventListener'];
    return t;
  };
  const doc = counted(new EventTarget());
  const win = counted(new EventTarget());
  counted(world.container);
  counted(world.reg);
  vi.stubGlobal('navigator', opts.noServiceWorker ? {} : { serviceWorker: world.container });
  vi.stubGlobal('window', win);
  vi.stubGlobal('MessageChannel', FakeChannel);
  vi.stubGlobal(
    'document',
    Object.assign(doc, { visibilityState: 'visible', querySelector: () => ({ getAttribute: () => `/assets/index-${world.page}.js` }) }),
  );
  vi.stubGlobal('location', {
    href: 'https://app.test/',
    get hash() {
      return `#${world.route}`;
    },
    reload: () => (world.reloads += 1),
  });
  vi.stubGlobal('fetch', async () => {
    world.fetched += 1;
    if (world.offline) throw new TypeError('Failed to fetch');
    return { ok: world.indexStatus === 200, status: world.indexStatus, text: async () => indexHtml(world.server) };
  });
  vi.stubGlobal('setInterval', () => (world.intervals += 1));
  const m = await import('./appUpdate');
  m.startAppUpdates({ production: opts.production ?? true, release: world.page, holds: () => world.hold });
  await flush();
  const offer = () => m.readAppUpdate().offer;
  /** The foreground check, as returning to the window makes it. */
  const foreground = async () => {
    doc.dispatchEvent(new Event('visibilitychange'));
    await flush();
  };
  return { m, doc, win, offer, foreground };
}

/** Tap Reload `times` times, as fast as a finger can; let every consequence land. */
async function tap(page: Page, times: number) {
  for (let i = 0; i < times; i += 1) page.m.reloadToUpdate();
  await flush();
}

/** A page controlled by its own release's worker, with that worker active. */
async function controlledPage(release: Build) {
  const world = new World(release);
  const own = new FakeWorker(release, world);
  world.installed(own);
  const page = await openPage(world, { controller: own });
  return { world, own, page };
}

afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(removeBuilds);

describe('the update controller', () => {
  it('a replacement worker for the running release stays quiet and the next real release is offered', async () => {
    // --- FIRST / UNCONTROLLED LAUNCH: the page's own release installs quietly
    {
      const world = new World('V2');
      const page = await openPage(world);
      const own = world.find('V2');
      world.installed(own);
      await flush();
      expect([page.offer(), own.asked(), world.reloads], 'first install').toEqual([false, 1, 0]);
    }

    // --- CONTROLLED V2 → V3, the same release in other worker bytes → V4 ----
    {
      const { world, page } = await controlledPage('V2');
      const v3 = world.find('V2');
      world.installed(v3);
      await flush();
      expect([page.offer(), world.reg.waiting === v3, v3.asked()], 'same release waiting').toEqual([false, true, 1]);
      // Repeated checks — foreground, reconnect, offline or not — stay quiet,
      // and a worker that answered is never asked again.
      await page.foreground();
      world.offline = true;
      await page.foreground();
      page.win.dispatchEvent(new Event('online'));
      await flush();
      expect([page.offer(), v3.asked(), world.reg.updates], 'repeated checks').toEqual([false, 1, 3]);
      // A genuinely different release supersedes it: never stalled behind it.
      const v4 = world.find('V4');
      world.installed(v4);
      await flush();
      expect([page.offer(), v3.state, world.reloads], 'next real release').toEqual([true, 'redundant', 0]);
    }

    // --- UNKNOWN: a worker that never answers (built before the question) ---
    {
      const { world, page } = await controlledPage('V2');
      const old = world.find('V1', false);
      world.installed(old);
      await flush();
      expect([page.offer(), old.asked()], 'silent worker').toEqual([false, 1]);
      // Unknown is retryable: every check asks again, and stays quiet.
      await page.foreground();
      await page.foreground();
      expect([page.offer(), old.asked()], 'asked again').toEqual([false, 3]);
      // A worker that cannot take the question right now: no offer, no throw, asked again later.
      world.postThrows = true;
      await page.foreground();
      expect(page.offer(), 'unanswerable').toBe(false);
      world.postThrows = false;
      // A check that fails outright (offline, a non-OK sw.js) changes nothing.
      world.updateFails = true;
      await page.foreground();
      expect([page.offer(), world.reloads], 'failed check').toEqual([false, 0]);
      world.updateFails = false;
      // A real release supersedes the silent one.
      world.installed(world.find('V3'));
      await flush();
      expect(page.offer(), 'real release after a silent one').toBe(true);
    }

    // --- LATE ANSWERS label their own worker, never the newest --------------
    {
      const { world, page } = await controlledPage('V2');
      world.holdAnswers = true;
      const other = world.find('V5');
      world.installed(other);
      await flush();
      // Superseded before it answered, by a worker of this page's own release.
      const same = world.find('V2');
      world.installed(same);
      await flush();
      expect([page.offer(), world.heldAnswers.length], 'both unanswered').toEqual([false, 2]);
      world.answerLate();
      await flush();
      expect([page.offer(), other.state], "a superseded worker's late answer").toEqual([false, 'redundant']);
      // …and the other way round: a different release supersedes a same-release
      // worker whose answer arrives after it.
      world.holdAnswers = true;
      const sameAgain = world.find('V2');
      world.installed(sameAgain);
      await flush();
      const next = world.find('V6');
      world.installed(next);
      await flush();
      world.answerLate();
      await flush();
      expect([page.offer(), sameAgain.state], 'late "current" for a superseded worker').toEqual([true, 'redundant']);
    }

    // --- UNCONTROLLED, an older worker already active beside the page -------
    {
      const world = new World('V2');
      world.reg.active = new FakeWorker('V1', world);
      world.reg.active.state = 'activated';
      const page = await openPage(world);
      expect(page.offer(), 'older active beside a network page').toBe(false);
      // The page's own release then installs behind it: still nothing to offer.
      world.installed(world.find('V2'));
      await flush();
      expect(page.offer(), 'own release waiting').toBe(false);
    }

    // --- THE PRODUCTION HOST, in both engines --------------------------------
    // V2 and V4 are real builds with different stamps; V3 is V2 with only its
    // worker's bytes changed (as a re-installed worker of the same release);
    // SHIPPED is the release on the owner's devices, built from git, whose
    // worker never answers RELEASE. What the page RUNS is read apart from the
    // detector: its entry chunk, its controller, and the stamp Settings names.
    vi.unstubAllGlobals();
    const V2 = viteBuild('stamp-V2');
    const V3 = workerVariant(V2, 'V3');
    const V4 = viteBuild('stamp-V4');
    const OLD = buildCommit(SHIPPED, 'stamp-shipped');
    const [entryV2, entryV4] = [entryOf(V2), entryOf(V4)];
    expect([entryOf(V3), entryV4 === entryV2]).toEqual([entryV2, false]);
    for (const engine of ['chromium', 'webkit'] as Engine[]) {
      await withBrowser(engine, async (browser) => {
        const h = await host(V2);
        try {
          const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
          // First, uncontrolled launch: its own release installs quietly.
          let w = await openWindow(ctx, h);
          await untilActive(w);
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine}: first launch`).toBe(0);
          expect(await runs(w)).toEqual({ controlled: false, entry: entryV2 });
          await w.page.reload();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          expect(await runs(w)).toEqual({ controlled: true, entry: entryV2 });

          // V3 — the same release in another worker — waits: quiet across
          // repeated checks, a reload and a reopen.
          h.serve(V3);
          await foregroundWindow(w);
          await untilWaiting(w);
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine}: V3 waiting`).toBe(0);
          await w.page.reload();
          await w.page.getByRole('navigation', { name: 'Primary' }).waitFor();
          for (let i = 0; i < 3; i += 1) {
            await foregroundWindow(w);
            await w.page.evaluate(() => navigator.serviceWorker.getRegistration().then((reg) => reg!.update()));
          }
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine}: V3 after reload and checks`).toBe(0);
          expect(await runs(w), `${engine}: still V2`).toEqual({ controlled: true, entry: entryV2 });
          // Reopen: with no window left the waiting V3 takes over, serving V2's app.
          await w.page.close();
          w = await openWindow(ctx, h);
          await openSettings(w.app);
          await w.page.getByText('build stamp-V2').waitFor({ timeout: 20_000 });
          expect(await w.page.evaluate(() => navigator.serviceWorker.getRegistration().then((reg) => !!reg?.waiting)), `${engine}: V3 took over`).toBe(false);
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine}: reopened under V3`).toBe(0);
          expect(await runs(w)).toEqual({ controlled: true, entry: entryV2 });

          // A worker that cannot say its release — the shipped one — waits: no
          // offer, and each check asks again. A host that is down, or answers
          // not-OK, changes nothing either.
          h.serve(OLD);
          await foregroundWindow(w);
          await untilWaiting(w);
          await foregroundWindow(w);
          await quietWindow(w.app, 1_500);
          expect(await w.page.getByText(OFFER).count(), `${engine}: silent worker`).toBe(0);
          for (const status of [503, 404]) {
            h.refuse(() => true, status);
            await foregroundWindow(w);
            await quietWindow(w.app, 1_000);
            expect(await w.page.getByText(OFFER).count(), `${engine}: host ${status}`).toBe(0);
          }
          h.refuse(null);

          // The next REAL release supersedes it, is offered, and one tap lands on it.
          h.serve(V4);
          await foregroundWindow(w);
          await w.page.getByText(OFFER).waitFor({ timeout: 20_000 });
          const before = w.loads();
          await tapReload(w);
          expect(await runs(w), `${engine}: V4`).toEqual({ controlled: true, entry: entryV4 });
          await w.page.getByText('build stamp-V4').waitFor({ timeout: 20_000 });
          await foregroundWindow(w);
          await quietWindow(w.app, 1_500);
          expect([w.loads() - before, await w.page.getByText(OFFER).count(), w.errors.map((e) => e.message)], `${engine}: landed`).toEqual([1, 0, []]);
          await ctx.close();
        } finally {
          await h.close();
        }
      });
    }
  }, 600_000);

  it('the update offer follows the live registration and only the tapping window reloads', async () => {
    // --- OUTSIDE A PRODUCTION BUILD: nothing registers, nothing throws ------
    {
      const world = new World('A');
      const page = await openPage(world, { production: false });
      expect([world.container.registered, world.listeners, world.intervals, page.offer()]).toEqual([0, 0, 0, false]);
      // A route that fails to load in development is its own error, never an update.
      world.server = 'V2';
      expect([await page.m.routeCodeMissing('/more'), page.m.readAppUpdate(), world.fetched]).toEqual([false, { offer: false, missingRoutes: [] }, 0]);
      const bare = await openPage(new World('A'), { noServiceWorker: true });
      expect(bare.offer()).toBe(false);
      const refusing = new World('A');
      refusing.registerFails = true;
      const refused = await openPage(refusing);
      expect([refusing.container.registered, refused.offer()]).toEqual([1, false]);
    }

    for (const taps of [1, 3]) {
      // --- UNCONTROLLED: the first install of THIS page's release is no offer --
      {
        const world = new World('A');
        const first = world.find('A'); // found at registration
        const page = await openPage(world);
        world.installed(first);
        await flush();
        expect(page.offer(), 'own first install').toBe(false);
        // …and a later release waits behind it: offered, never applied by itself.
        const v2 = world.find('V2');
        world.installed(v2);
        await flush();
        expect(page.offer(), 'later update, uncontrolled').toBe(true);
        const now = page.m.readAppUpdate();
        expect(page.m.offerShownOn(now, '/close', { practice: true, unsaved: false }), 'waits while practice holds the window').toBe(false);
        expect(page.m.offerShownOn(now, '/', { practice: false, unsaved: true }), 'waits while a write has not landed').toBe(false);
        expect(page.m.offerShownOn(now, '/', FREE), 'shown at a break').toBe(true);
        expect(world.reloads).toBe(0);
        await tap(page, taps);
        // SKIP_WAITING once; the reload follows its activation, exactly once.
        expect([v2.skips(), world.reg.active?.build, world.reloads], `taps ${taps}`).toEqual([1, 'V2', 1]);
      }
      // The same first install, found only after registration resolved.
      {
        const world = new World('A');
        const page = await openPage(world);
        world.installed(world.find('A'));
        await flush();
        expect(page.offer(), 'own first install, found later').toBe(false);
      }

      // --- UNCONTROLLED: a NEWER release is the first install (found early) --
      {
        const world = new World('A');
        const v2 = world.find('V2');
        const page = await openPage(world);
        world.installed(v2);
        await flush();
        expect([page.offer(), world.reg.waiting, world.reloads], 'found early').toEqual([true, null, 0]);
        await tap(page, taps);
        expect(world.reloads, `found early, taps ${taps}`).toBe(1);
      }
      // …or found later and activated without waiting.
      {
        const world = new World('A');
        const page = await openPage(world);
        world.installed(world.find('V2'));
        await flush();
        expect([page.offer(), world.reloads], 'activated without waiting').toEqual([true, 0]);
        await tap(page, taps);
        expect(world.reloads).toBe(1);
      }

      // --- CONTROLLED: waiting at registration, and found later --------------
      for (const when of ['at registration', 'later'] as const) {
        const world = new World('A');
        const a = new FakeWorker('A', world);
        world.installed(a);
        const pending = when === 'at registration' ? world.find('V2') : null;
        if (pending) world.installed(pending);
        const page = await openPage(world, { controller: a });
        const v2 = pending ?? world.find('V2');
        if (!pending) {
          expect(page.offer(), 'installing is not yet an offer').toBe(false);
          world.installed(v2);
          await flush();
        }
        expect([page.offer(), world.reloads], when).toEqual([true, 0]);
        await tap(page, taps);
        expect([v2.skips(), world.container.controller?.build, world.reloads], `${when}, taps ${taps}`).toEqual([1, 'V2', 1]);
      }

      // --- CONTROLLED: a newer waiting worker supersedes the waiting one -----
      {
        const { world, page } = await controlledPage('A');
        const v2 = world.find('V2');
        world.installed(v2);
        const v3 = world.find('V3');
        world.installed(v3);
        await flush();
        expect([page.offer(), v2.state, world.reloads], 'superseded').toEqual([true, 'redundant', 0]);
        await tap(page, taps);
        expect([v2.skips(), v3.skips(), world.reg.active?.build, world.reloads]).toEqual([0, 1, 'V3', 1]);
      }

      // --- CONTROLLED: another window takes the update — this one never reloads by itself
      {
        const { world, page } = await controlledPage('A');
        const v2 = world.find('V2');
        world.installed(v2);
        world.activate(v2); // the OTHER window's Reload
        await flush();
        expect([page.offer(), world.container.controller?.build, world.reloads], 'other window').toEqual([true, 'V2', 0]);
        await tap(page, taps);
        // Nothing waits now: this window's own tap reloads it directly, once.
        expect([v2.skips(), world.reloads]).toEqual([0, 1]);
      }

      // --- A ROUTE WHOSE CODE IS GONE: only an update's removal is the offer,
      // never a reload by itself; over practice, only for practice's own route
      for (const controlled of [true, false]) {
        const world = new World('A');
        const a = new FakeWorker('A', world);
        world.installed(a);
        const page = await openPage(world, { controller: controlled ? a : null });
        const now = () => page.m.readAppUpdate();
        const practising = { practice: true, unsaved: false };
        expect(page.offer()).toBe(false);
        // The app still serves this page's build: the failure is the page's own.
        expect(await page.m.routeCodeMissing('/more')).toBe(false);
        // Unreachable, or answered not-OK: nothing proves an update either.
        world.server = 'V2';
        world.offline = true;
        expect(await page.m.routeCodeMissing('/more')).toBe(false);
        world.offline = false;
        world.indexStatus = 503;
        expect(await page.m.routeCodeMissing('/more')).toBe(false);
        expect([now(), world.reloads]).toEqual([{ offer: false, missingRoutes: [] }, 0]);
        // Another build is served: More's code was removed by an update.
        world.indexStatus = 200;
        expect(await page.m.routeCodeMissing('/more')).toBe(true);
        expect([now(), world.reloads]).toEqual([{ offer: true, missingRoutes: ['/more'] }, 0]);
        expect(page.m.offerShownOn(now(), '/more', FREE), 'in place of the missing route').toBe(true);
        // Practice holds the window: the close screen's code still loaded, so the offer waits there.
        expect(page.m.offerShownOn(now(), '/close', practising), "another route's code over practice").toBe(false);
        expect(page.m.offerShownOn(now(), '/', FREE), 'at a break').toBe(true);
        // The close screen's OWN code gone: the offer stands in for it, at every spelling the router accepts.
        expect(await page.m.routeCodeMissing('/close')).toBe(true);
        for (const spelling of ['/close', '/close/', '/Close'])
          expect(page.m.offerShownOn(now(), spelling, practising), `the close screen's own code at ${spelling}`).toBe(true);
        // …but never over a write only memory holds.
        expect(page.m.offerShownOn(now(), '/close', { practice: true, unsaved: true }), 'unlanded write').toBe(false);
        expect(world.reloads).toBe(0);
        // Tapped on that route, mid-practice: the way forward is taken.
        world.route = '/close/';
        world.hold = practising;
        await tap(page, taps);
        expect(world.reloads).toBe(1);
      }
    }

    // --- TAP OWNERSHIP: an expired tap leaves nothing armed -----------------
    // The tapped worker is superseded before it takes over, then an UNRELATED
    // controller change (another window takes the newer worker): zero reloads.
    // A fresh tap then reloads once.
    {
      const { world, page } = await controlledPage('A');
      world.slowActivation = true;
      const v2 = world.find('V2');
      world.installed(v2);
      await flush();
      await tap(page, 1);
      const v3 = world.find('V3');
      world.installed(v3);
      await flush();
      world.activate(v3); // another window's Reload
      await flush();
      expect([v2.state, world.container.controller?.build, world.reloads], 'expired tap').toEqual(['redundant', 'V3', 0]);
      await tap(page, 1);
      expect(world.reloads, 'fresh tap').toBe(1);
    }
    // A double tap while one is in flight arms nothing more: one reload.
    {
      const { world, page } = await controlledPage('A');
      world.slowActivation = true;
      const v2 = world.find('V2');
      world.installed(v2);
      await flush();
      await tap(page, 3);
      expect([v2.skips(), world.reloads], 'in flight').toEqual([3, 0]);
      world.activate(v2);
      await flush();
      expect(world.reloads, 'double tap').toBe(1);
    }
    // A DELAYED tap: made at a break, its worker takes over only after practice
    // began — or while a write is in flight — and reloads nothing. The offer
    // waits; a fresh tap at the next break reloads once.
    for (const late of ['practice', 'unsaved'] as const) {
      const { world, page } = await controlledPage('A');
      world.slowActivation = true;
      const v2 = world.find('V2');
      world.installed(v2);
      await flush();
      await tap(page, 1);
      world.hold = late === 'unsaved' ? { practice: false, unsaved: true } : { practice: true, unsaved: false };
      world.activate(v2);
      await flush();
      expect([world.container.controller?.build, world.reloads, page.offer()], `delayed tap, ${late}`).toEqual(['V2', 0, true]);
      expect(page.m.offerShownOn(page.m.readAppUpdate(), '/', world.hold), `${late}: offer waits`).toBe(false);
      // A repeated check arms nothing either.
      await page.foreground();
      expect(world.reloads).toBe(0);
      world.hold = FREE;
      await page.foreground();
      expect(world.reloads, `${late}: nothing armed at the break`).toBe(0);
      await tap(page, 2);
      expect(world.reloads, `${late}: fresh tap`).toBe(1);
    }

    // --- THE NEWEST RELEASE LANDED: the reloaded page has nothing to offer --
    {
      const world = new World('V2');
      const v2 = new FakeWorker('V2', world);
      world.installed(v2);
      const page = await openPage(world, { controller: v2 });
      expect(page.offer()).toBe(false);
      // ONE registration, one set of listeners and one hourly check per page,
      // however often it is started again (React remounts, StrictMode).
      const before = [world.container.registered, world.listeners, world.intervals];
      expect(before).toEqual([1, 4, 1]); // updatefound, controllerchange, visibilitychange, online
      page.m.startAppUpdates({ production: true });
      page.m.startAppUpdates({ production: true });
      await flush();
      expect([world.container.registered, world.listeners, world.intervals]).toEqual(before);
      // The foreground and reconnect checks ask the registration, nothing else.
      await page.foreground();
      page.win.dispatchEvent(new Event('online'));
      await flush();
      expect([world.reg.updates, world.reloads]).toEqual([2, 0]);
    }
  });
});
