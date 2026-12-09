import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';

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
//   • a verified waiting worker takes precedence. An unknown candidate does
//     not mask a verified serving release. A page served by the network
//     checks for updates before it judges the active worker;
////   • a worker that has not answered (an older worker that does not know the
//     question, one busy starting) is no offer yet, and is asked again at the
//     next check;
//   • a route whose code an update removed (`routeCodeMissing`) — proved,
//     never inferred from another build being served. Any other failure — the
//     page's own bug, the dev server, the network — surfaces as itself.
//
// PRACTICE OWNS THE WINDOW. The app says what this window holds
// (`WindowHold`): practice under way, or something only memory has — a write
// that has not landed, a close draft, a teacher question or notes waiting for
// a durable copy. While it holds practice the offer waits, except on a screen standing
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
  recoveryOnly?: true;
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
const identities = new WeakMap<ServiceWorker, Identity>();
const watched = new WeakSet<ServiceWorker>();
/** Workers asked since the last check: an unanswered one is asked again at the next. */
let asked = new WeakSet<ServiceWorker>();
/** The worker the offer is FOR: the newest one, which answered a release other than this page's. */
let offered: ServiceWorker | null = null;
/** Whether the active worker may be judged (see the header): at once under a worker, after a settled check otherwise. */
let activeJudged = false;
/** Recovery may use this release's precache, just while the failed route is open. */
let recovery: { fallback: ServiceWorker | null } | null = null;
/** The one armed Reload tap: the worker it told to take over, and how to disarm it. */
let attempt: { worker: ServiceWorker; disarm: () => void } | null = null;

/** Screens open now that hold the window for practice the store no longer runs, or stand in for removed code. */
const screens: Record<Screen, { open: number; listeners: Set<() => void> }> = {
  practice: { open: 0, listeners: new Set() },
  recovery: { open: 0, listeners: new Set() },
};

function publish(next: UpdateState): void {
  if (next.offer === state.offer && next.recoveryOnly === state.recoveryOnly) return;
  state = next;
  for (const fn of listeners) fn();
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

function serving(worker: ServiceWorker): boolean {
  const controller = navigator.serviceWorker.controller;
  return registration?.active === worker && worker.state === 'activated' && (!controller || controller === worker);
}

function waiting(worker: ServiceWorker): boolean {
  return registration?.waiting === worker && worker.state === 'installed';
}

function evaluate(): void {
  const reg = registration;
  if (!reg) return;
  const { active, waiting: candidate } = reg;
  if (candidate && !identities.has(candidate)) ask(candidate);
  const canJudgeActive = active && (navigator.serviceWorker.controller === active ||
    (activeJudged && (!reg.installing || identities.has(active))));
  if (canJudgeActive && !identities.has(active)) ask(active);
  offered = candidate && waiting(candidate) && identities.get(candidate) === 'different'
    ? candidate
    : canJudgeActive && serving(active) && identities.get(active) === 'different' &&
      !(candidate && identities.get(candidate) === 'current')
      ? active
      : null;
  const target = reloadTarget();
  publish(target && target !== offered ? { offer: true, recoveryOnly: true } : { offer: target !== null });
}

function reloadTarget(): ServiceWorker | null {
  if (offered && (serving(offered) || waiting(offered))) return offered;
  const fallback = recovery?.fallback;
  return fallback && serving(fallback) ? fallback : null;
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

/** Check the worker and the window again at the point of navigation. */
function leave(worker: ServiceWorker, route: typeof recovery): void {
  if (navigating || !serving(worker) || (route && route !== recovery) || !canLeave(!!route, holdNow())) return;
  navigating = true;
  location.reload();
}

/** Tell the waiting worker to take over and follow only that worker. */
function takeOver(worker: ServiceWorker, route: typeof recovery): void {
  if (attempt?.worker !== worker) {
    attempt?.disarm();
    const previousController = navigator.serviceWorker.controller;
    const follow = () => {
      const controller = navigator.serviceWorker.controller;
      if (serving(worker)) {
        disarm();
        leave(worker, route);
      } else if (worker.state === 'redundant' || (registration?.active !== worker && registration?.waiting !== worker) ||
          (controller && controller !== previousController && controller !== worker)) {
        disarm();
      }
    };
    const disarm = () => {
      navigator.serviceWorker.removeEventListener('controllerchange', follow);
      worker.removeEventListener('statechange', follow);
      if (attempt?.worker === worker) attempt = null;
    };
    attempt = { worker, disarm };
    navigator.serviceWorker.addEventListener('controllerchange', follow);
    worker.addEventListener('statechange', follow);
  }
  try {
    worker.postMessage({ type: 'SKIP_WAITING' });
  } catch {
    attempt?.disarm();
  }
}

/** The Reload tap belongs to this window and to the worker it was offered. */
export function reloadToUpdate(): void {
  if (navigating || !offerShownOn(state, recovery !== null, holdNow())) return;
  const target = reloadTarget();
  if (!target) return;
  if (waiting(target)) {
    takeOver(target, recovery);
  } else {
    attempt?.disarm();
    leave(target, recovery);
  }
}

function hasCachedRoute(worker: ServiceWorker, assets: string[]): Promise<boolean> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (available: boolean) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(available);
    };
    const timeout = setTimeout(() => finish(false), 1500);
    channel.port1.onmessage = (event) => finish(event.data === true);
    try {
      worker.postMessage({ type: 'HAS_ROUTE', assets }, [channel.port2]);
    } catch {
      finish(false);
    }
  });
}

/** A browser module-load failure, a missing asset of that route and a live way forward. */
export async function routeCodeMissing(error: unknown, assets?: string[]): Promise<{ fallback: ServiceWorker | null } | null> {
  if (!started || !assets?.length || !(error instanceof TypeError) ||
      !(error.message.startsWith('Failed to fetch dynamically imported module') ||
        error.message === 'Importing a module script failed.')) return null;
  const controller = navigator.serviceWorker.controller;
  const responses = await Promise.all(assets.map(async (asset) => {
    try {
      return (await fetch(`${import.meta.env.BASE_URL}${asset}`, { cache: 'no-store' })).status;
    } catch {
      return 0;
    }
  }));
  if (navigator.serviceWorker.controller !== controller || !responses.includes(404)) return null;
  if (reloadTarget()) return { fallback: null };
  // An uncontrolled page can recover onto the same build if the active
  // worker actually has the route in its precache.
  const active = registration?.active;
  if (!controller && active && serving(active) && identities.get(active) === 'current') {
    const entry = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src;
    if (entry && await hasCachedRoute(active, [entry, ...assets]) && serving(active)) return { fallback: active };
  }
  return null;
}

/**
 * Whether the offer shows while the window holds `hold`. It waits while
 * memory alone holds something, and while practice is under way — except on
 * a screen standing in for removed code (`recovering`), where it is the way
 * forward.
 */
export function offerShownOn(s: UpdateState, recovering: boolean, hold: WindowHold): boolean {
  return s.offer && canLeave(recovering, hold);
}

function canLeave(recovering: boolean, hold: WindowHold): boolean {
  return !hold.unsaved && (!hold.practice || recovering);
}

/** A screen of `kind` opens; the returned function closes it. */
export function openScreen(kind: Screen, fallback: ServiceWorker | null = null): () => void {
  const route = kind === 'recovery' ? { fallback } : null;
  if (route) recovery = route;
  const screen = screens[kind];
  const changed = (by: number) => {
    screen.open += by;
    screen.listeners.forEach((fn) => fn());
  };
  changed(1);
  if (route) evaluate();
  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    if (route && recovery === route) recovery = null;
    changed(-1);
    if (route) evaluate();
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
export function useRouteRecovery(fallback: ServiceWorker | null): void {
  useLayoutEffect(() => openScreen('recovery', fallback), [fallback]);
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
