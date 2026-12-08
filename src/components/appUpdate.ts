import { useEffect, useSyncExternalStore } from 'react';

// ---------------------------------------------------------------------------
// Taking a new version: ONE controller per page, started with the page
// (main.tsx), never with a component — one registration, one set of
// listeners, one hourly, foreground and reconnect check.
//
// It offers "A new version is ready." exactly when a worker ready to serve
// this window carries a DIFFERENT RELEASE from the one this window runs:
//   • the release is the build stamp (scripts/app-version.mjs): the page has
//     it compiled in, and each worker answers with the one compiled into ITS
//     OWN bytes (src/sw.ts). Every worker is ASKED — the one this page loaded
//     under too, which may have been replaced before this code ran — and
//     never labelled by where it sits; a re-installed worker of the same
//     release is never an offer;
//   • the newest worker is the one waiting, else the active one. While one is
//     installing the verdict waits for it. A page the network served judges
//     the active worker only once an update check has settled: an older
//     worker beside it is replaced by that check, never offered;
//   • a worker that has not answered (an older worker that does not know the
//     question, one busy starting) is no offer yet, and is asked again at the
//     next check;
//   • a route whose code an update removed (`routeCodeMissing`) — proved,
//     never inferred from another build being served. Any other failure — the
//     page's own bug, the dev server, the network — surfaces as itself.
//
// PRACTICE OWNS THE WINDOW. The app says what this window holds
// (`WindowHold`): practice under way, or something only memory has — a write
// that has not landed, a close draft, a teacher question waiting for its
// save. While it holds practice the offer waits, except on a screen standing
// in for removed code, where it is the way forward; while memory alone holds
// something it waits EVERYWHERE, that screen included. A screen showing
// practice the store no longer runs (a routine's completion) holds the window
// itself while it is open (`useHoldForPractice`). The same judgement is made
// again at the moment of reloading, so a tap made at a break never reloads
// practice — or words — that arrived since.
//
// Only the Reload tap reloads, only its own window, at most once, and only
// onto the worker the offer was made for: a waiting one is told to
// SKIP_WAITING, and the reload follows once THAT worker controls or
// activates; an active one is simply reloaded onto. A tap whose worker was
// superseded, or whose reload the window refused, is over: nothing of it
// stays armed, and the next tap starts afresh. Nothing else ever reloads a
// window.
//
// Inert outside a production build, and a failed registration is absorbed:
// the dev server registers nothing and shows nothing.
// ---------------------------------------------------------------------------

export interface UpdateState {
  /** A different release is ready, or this page's code is gone. */
  offer: boolean;
}

/** What this window holds that a reload would cost. */
export interface WindowHold {
  /** A block, routine or session plan under way — running, paused or closing. */
  practice: boolean;
  /** Something only memory holds: a write not landed, a close draft, a question's unsaved words. */
  unsaved: boolean;
}

type Identity = 'current' | 'different';
type Screen = 'practice' | 'recovery';

const HOURLY_MS = 60 * 60 * 1000;
const INITIAL: UpdateState = { offer: false };
const FREE: WindowHold = { practice: false, unsaved: false };

let state: UpdateState = INITIAL;
const listeners = new Set<() => void>();
let started = false;
let navigating = false;
let release = '';
let holds: () => WindowHold = () => FREE;
let registration: ServiceWorkerRegistration | null = null;
let entry: string | null = null;
const identities = new WeakMap<ServiceWorker, Identity>();
const watched = new WeakSet<ServiceWorker>();
/** Workers asked since the last check: an unanswered one is asked again at the next. */
let asked = new WeakSet<ServiceWorker>();
/** The worker the offer is FOR: the newest one, which answered a release other than this page's. */
let offered: ServiceWorker | null = null;
/** Whether the active worker may be judged (see the header): at once under a worker, after a settled check otherwise. */
let activeJudged = false;
/** This page's own build is gone and a reload has a whole build to land on (`routeCodeMissing`). */
let removed = false;
/** The one armed Reload tap: the worker it told to take over, and how to disarm it. */
let attempt: { worker: ServiceWorker; disarm: () => void } | null = null;

/** Screens open now that hold the window for practice the store no longer runs, or stand in for removed code. */
const screens: Record<Screen, { open: number; listeners: Set<() => void> }> = {
  practice: { open: 0, listeners: new Set() },
  recovery: { open: 0, listeners: new Set() },
};

function publish(next: UpdateState): void {
  if (next.offer === state.offer) return;
  state = next;
  for (const fn of listeners) fn();
}

/** An entry script's name relative to the app's base — the name a worker precaches it under. */
function entryName(src: string | null | undefined, base: string): string | null {
  if (!src) return null;
  const path = new URL(src, location.href).pathname;
  const basePath = new URL(base, location.href).pathname;
  return path.startsWith(basePath) ? path.slice(basePath.length) : null;
}

/** Ask `worker` which release it carries; its answer, whenever it comes, labels that worker alone. */
function ask(worker: ServiceWorker): void {
  if (asked.has(worker) || worker.state === 'installing' || worker.state === 'redundant') return;
  asked.add(worker);
  const channel = new MessageChannel();
  channel.port1.onmessage = (event: MessageEvent) => {
    if (typeof event.data !== 'string') return;
    identities.set(worker, event.data === release ? 'current' : 'different');
    channel.port1.close();
    evaluate();
  };
  try {
    worker.postMessage({ type: 'RELEASE' }, [channel.port2]);
  } catch {
    // Not answerable now: asked again at the next check.
  }
}

function evaluate(): void {
  const reg = registration;
  if (!reg) return;
  // The controller is asked too: offline, its answer is what proves removed code.
  const controller = navigator.serviceWorker.controller;
  if (controller && !identities.has(controller)) ask(controller);
  if (!reg.installing) {
    const newest = reg.waiting ?? (activeJudged ? reg.active : null);
    if (newest && !identities.has(newest)) ask(newest);
    offered = newest && identities.get(newest) === 'different' ? newest : null;
  }
  publish({ offer: removed || offered !== null });
}

function watch(worker: ServiceWorker): void {
  if (watched.has(worker)) return;
  watched.add(worker);
  worker.addEventListener('statechange', evaluate);
}

function wire(reg: ServiceWorkerRegistration): void {
  registration = reg;
  for (const w of [reg.active, reg.waiting, reg.installing]) if (w) watch(w);
  reg.addEventListener('updatefound', () => {
    if (reg.installing) watch(reg.installing);
    evaluate();
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const now = navigator.serviceWorker.controller;
    if (now) watch(now);
    evaluate();
  });
  // Each check also asks again whatever has not answered yet. A check that
  // settled installs whatever the host serves that the active worker is not.
  const check = () => {
    asked = new WeakSet();
    void reg
      .update()
      .then(() => void (activeJudged = true), () => undefined)
      .then(evaluate);
  };
  setInterval(check, HOURLY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
  window.addEventListener('online', check);
  activeJudged = !!navigator.serviceWorker.controller;
  if (activeJudged) evaluate();
  else check();
}

/**
 * Start the page's update controller, once. Call it from main.tsx at load.
 * `holds` says what this window holds right now (see `WindowHold`).
 */
export function startAppUpdates(options: { production?: boolean; release?: string; holds?: () => WindowHold } = {}): void {
  if (started || !(options.production ?? import.meta.env.PROD)) return;
  if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
  started = true;
  release = options.release ?? __APP_VERSION__;
  if (options.holds) holds = options.holds;
  const base = import.meta.env.BASE_URL;
  entry = entryName(document.querySelector('script[type="module"][src]')?.getAttribute('src'), base);
  try {
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).then(wire, () => undefined);
  } catch {
    // No registration on this page: nothing to offer, nothing broken.
  }
}

/** What this window holds now: the app's own facts, and any screen holding it. */
function holdNow(): WindowHold {
  const hold = holds();
  return screens.practice.open > 0 ? { ...hold, practice: true } : hold;
}

/** Leave for the newest release — only if this window may be left NOW, never on a tap's say-so alone. */
function leave(): void {
  if (navigating || !offerShownOn(state, screens.recovery.open > 0, holdNow())) return;
  navigating = true;
  location.reload();
}

/** Tell the waiting worker the offer is for to take over, and reload once IT has. */
function takeOver(waiting: ServiceWorker): void {
  // Already told: say it again (harmless), arm nothing more.
  if (attempt?.worker === waiting) {
    waiting.postMessage({ type: 'SKIP_WAITING' });
    return;
  }
  attempt?.disarm();
  const onControl = () => {
    if (navigator.serviceWorker.controller !== waiting) return;
    disarm();
    leave();
  };
  const onState = () => {
    if (waiting.state !== 'activated' && waiting.state !== 'redundant') return;
    disarm();
    // Superseded before it took over: this tap is over; the next one takes the newer worker.
    if (waiting.state === 'activated') leave();
  };
  const disarm = () => {
    navigator.serviceWorker.removeEventListener('controllerchange', onControl);
    waiting.removeEventListener('statechange', onState);
    if (attempt?.worker === waiting) attempt = null;
  };
  attempt = { worker: waiting, disarm };
  navigator.serviceWorker.addEventListener('controllerchange', onControl);
  waiting.addEventListener('statechange', onState);
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

/** The Reload tap: in this window only, at most once, onto the worker the offer was made for. */
export function reloadToUpdate(): void {
  if (navigating) return;
  const target = offered;
  if (target && target === registration?.waiting) {
    takeOver(target);
    return;
  }
  attempt?.disarm();
  // Already serving (another window took it), or this page's own build is gone: reload onto it.
  // A worker the offer was not made for — one that superseded it unasked — is never told anything.
  if (target ? target === registration?.active : removed) leave();
}

/**
 * A route's code failed to load with `error`. True — and the update offered
 * in its place, never a reload by itself — only when an update removed it:
 *   • it failed to LOAD: the engine's TypeError for a module it could not
 *     fetch, never a value a module that ran threw;
 *   • this page's own build is no longer served on the path its code loads
 *     by: its entry, asked of its controller (else the network), answers
 *     Not Found — or, failing or unreachable, its controller said it carries another
 *     release, whose precache holds none of this one;
 *   • a reload has a whole build to land on: an active worker's precache.
 * False otherwise, so the caller rethrows the original error. Never throws.
 */
export async function routeCodeMissing(error: unknown): Promise<boolean> {
  if (!started || !entry || !(error instanceof TypeError)) return false;
  let served: boolean | null = null;
  try {
    const answer = await fetch(`${import.meta.env.BASE_URL}${entry}`, { cache: 'no-store' });
    // Not found is gone; a host that fails (5xx) is a network failure, never proof.
    served = answer.ok ? true : answer.status === 404 ? false : null;
  } catch {
    // Unreachable: only the controller's own answer can prove anything now.
  }
  const controller = navigator.serviceWorker.controller;
  const gone = served === false ? !!registration?.active : served === null && !!controller && identities.get(controller) === 'different';
  if (gone) {
    removed = true;
    publish({ offer: true });
  }
  return gone;
}

/**
 * Whether the offer shows while the window holds `hold`. It waits while
 * memory alone holds something, and while practice is under way — except on
 * a screen standing in for removed code (`recovering`), where it is the way
 * forward.
 */
export function offerShownOn(s: UpdateState, recovering: boolean, hold: WindowHold): boolean {
  return s.offer && !hold.unsaved && (!hold.practice || recovering);
}

/** A screen of `kind` opens; the returned function closes it. */
export function openScreen(kind: Screen): () => void {
  const screen = screens[kind];
  const changed = (by: number) => {
    screen.open += by;
    screen.listeners.forEach((fn) => fn());
  };
  changed(1);
  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    changed(-1);
  };
}

function useScreenOpen(kind: Screen): boolean {
  const screen = screens[kind];
  return useSyncExternalStore(
    (fn) => {
      screen.listeners.add(fn);
      return () => screen.listeners.delete(fn);
    },
    () => screen.open > 0,
    () => false,
  );
}

/**
 * Hold this window for practice while `on` — from a screen that still shows
 * practice after the store has let it go (a routine's completion). Released
 * when the screen goes.
 */
export function useHoldForPractice(on: boolean): void {
  useEffect(() => (on ? openScreen('practice') : undefined), [on]);
}

/** This screen stands in for a route whose code an update removed: the offer is its way forward. */
export function useRouteRecovery(): void {
  useEffect(() => openScreen('recovery'), []);
}

/** Which screens are open now, for the banner. */
export function useOpenScreens(): Record<Screen, boolean> {
  return { practice: useScreenOpen('practice'), recovery: useScreenOpen('recovery') };
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The page's update offer as it stands. */
export function readAppUpdate(): UpdateState {
  return state;
}

/** The page's update offer, for the banner. */
export function useAppUpdate(): UpdateState {
  return useSyncExternalStore(subscribe, readAppUpdate, () => INITIAL);
}
