import { useEffect, useSyncExternalStore } from 'react';
import { matchPath } from 'react-router-dom';

// ---------------------------------------------------------------------------
// Taking a new version: ONE controller per page, started with the page
// (main.tsx), never with a component — one registration, one set of
// listeners, one hourly, foreground and reconnect check.
//
// It offers "A new version is ready." exactly when a worker ready to serve
// this window carries a DIFFERENT RELEASE from the one this window runs:
//   • the release is the build stamp (scripts/app-version.mjs): the page has
//     it compiled in, and each worker answers with the one compiled into ITS
//     OWN bytes (src/sw.ts) — so a re-installed worker of the same release,
//     the same app with other worker bytes, is never an offer, and a waiting
//     worker is asked about itself, never judged by whatever the host serves;
//   • the newest worker is the one waiting, else the active one; the worker
//     this page loaded under — or, for a page the network served, the one
//     already active beside it — is never an offer;
//   • a worker that has not answered (an older worker that does not know the
//     question, one busy starting) is no offer yet, and is asked again at the
//     next check;
//   • a route whose code an update removed (`routeCodeMissing`): its import
//     failed AND the app now serves a build whose entry is not this page's.
//     Any other failure — the page's own bug, the dev server, the network —
//     is not an update and surfaces as itself.
//
// PRACTICE OWNS THE WINDOW. The app says what this window holds
// (`WindowHold`): practice under way, or a write only memory has. While it
// holds practice the offer waits — except on a route an update removed, where
// it is the way forward — and while a write has not landed it waits
// everywhere. A screen showing practice the store no longer runs (a routine's
// completion) holds the window itself while it is open (`useHoldForPractice`).
// The same judgement is made again at the moment of reloading, so a tap made
// at a break never reloads practice begun since.
//
// Only the Reload tap reloads, only its own window, at most once: a waiting
// worker is told to SKIP_WAITING, and the reload follows once THAT worker
// controls or activates. A tap whose worker was superseded, or whose reload
// the window refused, is over: nothing of it stays armed, and the next tap
// starts afresh. Nothing else ever reloads a window.
//
// Inert outside a production build, and a failed registration is absorbed:
// the dev server registers nothing and shows nothing.
// ---------------------------------------------------------------------------

export interface UpdateState {
  /** A different release is ready, or a route's code is gone. */
  offer: boolean;
  /** Routes whose code an update removed: the offer stands in for each. */
  missingRoutes: readonly string[];
}

/** What this window holds that a reload would cost. */
export interface WindowHold {
  /** A block, routine or session plan under way — running, paused or closing. */
  practice: boolean;
  /** A write that has not landed: in flight, or failed and only in memory. */
  unsaved: boolean;
}

type Identity = 'current' | 'different';

const HOURLY_MS = 60 * 60 * 1000;
const INITIAL: UpdateState = { offer: false, missingRoutes: [] };
const FREE: WindowHold = { practice: false, unsaved: false };

let state: UpdateState = INITIAL;
const listeners = new Set<() => void>();
let started = false;
let navigating = false;
let release = '';
let holds: () => WindowHold = () => FREE;
/** Screens open now that hold the window for practice the store no longer runs. */
let screenHolds = 0;
const screenListeners = new Set<() => void>();
let registration: ServiceWorkerRegistration | null = null;
let entry: string | null = null;
const identities = new WeakMap<ServiceWorker, Identity>();
const watched = new WeakSet<ServiceWorker>();
/** Workers asked since the last check: an unanswered one is asked again at the next. */
let asked = new WeakSet<ServiceWorker>();
/** The one armed Reload tap: the worker it told to take over, and how to disarm it. */
let attempt: { worker: ServiceWorker; disarm: () => void } | null = null;

function publish(next: Partial<UpdateState>): void {
  const merged = { ...state, ...next };
  if (merged.offer === state.offer && merged.missingRoutes === state.missingRoutes) return;
  state = merged;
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
  const newest = reg.waiting ?? reg.active;
  if (newest && !identities.has(newest)) ask(newest);
  publish({ offer: state.missingRoutes.length > 0 || (!!newest && identities.get(newest) === 'different') });
}

function watch(worker: ServiceWorker): void {
  if (watched.has(worker)) return;
  watched.add(worker);
  worker.addEventListener('statechange', evaluate);
}

function wire(reg: ServiceWorkerRegistration): void {
  registration = reg;
  // A page the network served loaded beside whatever was already active: that worker is never its offer.
  if (!navigator.serviceWorker.controller && reg.active && !identities.has(reg.active)) identities.set(reg.active, 'current');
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
  // Each check also asks again whatever has not answered yet.
  const check = () => {
    asked = new WeakSet();
    void reg.update().catch(() => undefined).then(evaluate);
  };
  setInterval(check, HOURLY_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
  window.addEventListener('online', check);
  evaluate();
}

/**
 * Start the page's update controller, once. Call it from main.tsx at load:
 * the controller this page was loaded under runs this page's release.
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
  const controller = navigator.serviceWorker.controller;
  if (controller) identities.set(controller, 'current');
  try {
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).then(wire, () => undefined);
  } catch {
    // No registration on this page: nothing to offer, nothing broken.
  }
}

/** The route the window shows now — the app routes by hash (main.tsx). */
function routeNow(): string {
  return location.hash.replace(/^#/, '').split(/[?#]/)[0] || '/';
}

/** What this window holds now: the app's own facts, and any screen holding it. */
function holdNow(): WindowHold {
  const hold = holds();
  return screenHolds > 0 ? { ...hold, practice: true } : hold;
}

/** Leave for the newest release — only if this window may be left NOW, never on a tap's say-so alone. */
function leave(): void {
  if (navigating || !offerShownOn(state, routeNow(), holdNow())) return;
  navigating = true;
  location.reload();
}

/** The Reload tap: in this window only, at most once, onto the newest release found. */
export function reloadToUpdate(): void {
  if (navigating) return;
  const waiting = registration?.waiting;
  if (!waiting) {
    attempt?.disarm();
    leave();
    return;
  }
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

/**
 * `route`'s code failed to load. True — and the update offered in its place,
 * never a reload — only when an update removed it: this production page's
 * controller runs, and the app now serves an entry that is not this page's
 * (a controlled page asks its worker's precache, an uncontrolled one the
 * network). False otherwise, so the caller rethrows the original error.
 * Never throws.
 */
export async function routeCodeMissing(route: string): Promise<boolean> {
  if (!started || !entry) return false;
  const base = import.meta.env.BASE_URL;
  let served: string | null = null;
  try {
    const r = await fetch(`${base}index.html`, { cache: 'no-store' });
    if (r.ok) served = entryName(/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/.exec(await r.text())?.[1], base);
  } catch {
    // Unreachable: nothing proves an update.
  }
  if (served === null || served === entry) return false;
  if (!state.missingRoutes.includes(route)) publish({ missingRoutes: [...state.missingRoutes, route], offer: true });
  return true;
}

/**
 * Whether the offer shows on `pathname` while the window holds `hold`. It
 * waits while a write has not landed, and while practice is under way — except
 * on a route an update removed (matched as the router matches it), where it is
 * the way forward.
 */
export function offerShownOn(s: UpdateState, pathname: string, hold: WindowHold): boolean {
  if (!s.offer || hold.unsaved) return false;
  return !hold.practice || s.missingRoutes.some((route) => matchPath({ path: route, end: true }, pathname) !== null);
}

/**
 * Hold this window for practice while `on` — from a screen that still shows
 * practice after the store has let it go (a routine's completion). Released
 * when the screen goes.
 */
export function useHoldForPractice(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    screenHolds += 1;
    screenListeners.forEach((fn) => fn());
    return () => {
      screenHolds -= 1;
      screenListeners.forEach((fn) => fn());
    };
  }, [on]);
}

/** Whether a screen holds the window for practice, for the banner. */
export function useScreenHold(): boolean {
  return useSyncExternalStore(
    (fn) => {
      screenListeners.add(fn);
      return () => screenListeners.delete(fn);
    },
    () => screenHolds > 0,
    () => false,
  );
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
