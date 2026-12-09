import { useEffect, useRef, useSyncExternalStore } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { hasUnfinishedPractice } from '../domain';
import { useStore, useWindowHold } from '../store/useStore';
import { useSyncStatus } from '../store/githubSync';
import { isStaleWindow, onStaleWindow } from '../store/idb';
import { useViewportGuard } from './useViewportGuard';
import { offerShownOn, reloadToUpdate, useAppUpdate, useOpenScreens, useRouteRecovery } from './appUpdate';
import {
  CompassIcon,
  ItemsIcon,
  MoonIcon,
  MoreIcon,
  PathIcon,
  PlayIcon,
  SunIcon,
  TodayIcon,
} from './icons';

export default function Layout() {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  // Undo iOS's layout-viewport displacement when the keyboard opens/closes.
  useViewportGuard();

  // Only <main> scrolls (the shell is fixed-height) — reset it so every
  // route opens at the top.
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [location.pathname]);

  // Hide chrome during focused practice to keep attention on the timer.
  const focused =
    location.pathname === '/active' ||
    location.pathname === '/close' ||
    location.pathname.startsWith('/routine');

  const isDark = theme === 'dark';
  const ThemeIcon = isDark ? SunIcon : MoonIcon;

  return (
    <div className="app">
      <header className="app-header">
        <NavLink to="/" className="wordmark">
          <CompassIcon className="mark" />
          <span>Practice Compass</span>
        </NavLink>
        <button
          className="btn btn-ghost btn-sm"
          aria-label="Toggle light or dark theme"
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
        >
          <ThemeIcon width={18} height={18} />
        </button>
      </header>

      {/* Navigation sits BEFORE the page content in the DOM (screen readers
          and keyboard users reach it first); CSS places it at the visual
          bottom on phones and under the header on wide screens. Five equal,
          stable targets — Today carries the primary Start action, so the bar
          needs no raised centre button. */}
      {!focused && (
        <nav className="tabbar" aria-label="Primary">
          <div className="tabbar-inner">
            <NavLink to="/" end className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
              <TodayIcon />
              <span>Today</span>
            </NavLink>
            <NavLink to="/repertoire" className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
              <PathIcon />
              <span>Repertoire</span>
            </NavLink>
            <NavLink to="/start" className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
              <PlayIcon />
              <span>Start</span>
            </NavLink>
            <NavLink to="/lessons" className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
              <ItemsIcon />
              <span>Lessons</span>
            </NavLink>
            <NavLink to="/more" className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
              <MoreIcon />
              <span>More</span>
            </NavLink>
          </div>
        </nav>
      )}

      <main className="main" ref={mainRef}>
        <div className={`main-inner${pageWidthClass(location.pathname)}`}>
          <StaleWindowNotice />
          <LayoutUpdateBanner />
          <SyncNotice pathname={location.pathname} />
          <Outlet />
        </div>
      </main>
    </div>
  );
}

/**
 * Another window of this app replaced the data after this one opened: this
 * window's copy is obsolete, and storage refuses its writes so it can never
 * overwrite the new one. Said plainly, everywhere, with the one way on — and
 * only a tap reloads.
 */
function StaleWindowNotice() {
  const stale = useSyncExternalStore(onStaleWindow, isStaleWindow);
  if (!stale) return null;
  return (
    <div className="card card-accent stack-sm" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
      <span className="small" dir="ltr">
        Another window changed this app’s data after this one opened. This window can no longer save — reload it to see the current copy.
      </span>
      <button type="button" className="btn btn-sm" style={{ alignSelf: 'flex-start', minHeight: 44 }} onClick={() => window.location.reload()}>
        Reload this window
      </button>
    </div>
  );
}

/**
 * Per-route page widths: focused practice stays narrow, Today comfortable,
 * browsing/notes screens use real desktop room (CSS caps them on phones).
 */
function pageWidthClass(pathname: string): string {
  if (pathname === '/active' || pathname === '/close' || pathname.startsWith('/routine')) return ' main-inner--narrow';
  if (
    pathname.startsWith('/repertoire') ||
    pathname.startsWith('/items') ||
    pathname.startsWith('/pathway') ||
    pathname.startsWith('/lessons') ||
    pathname.startsWith('/materials') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/insights') ||
    pathname.startsWith('/report')
  )
    return ' main-inner--wide';
  return '';
}

/**
 * Honest PWA updates: a new release shows this banner, and one tap reloads THIS
 * window into it — no reinstalling (src/components/appUpdate.ts decides when).
 * It waits while practice or something only memory holds needs the window,
 * and stands in for a screen whose code an update removed (`RouteRecovery`).
 */
function LayoutUpdateBanner() {
  const hold = useWindowHold();
  const open = useOpenScreens();
  return offerShownOn(useAppUpdate(), open.recovery, { ...hold, practice: hold.practice || open.practice }) ? <UpdateBanner /> : null;
}

/**
 * In place of a route whose code an update removed — wherever the router puts
 * that route, at any path that reaches it. The banner above is its way
 * forward; while something only memory holds would be lost by a reload, it
 * says so instead.
 */
export function RouteRecovery({ fallback }: { fallback: ServiceWorker | null }) {
  useRouteRecovery(fallback);
  const { unsaved } = useWindowHold();
  const { offer } = useAppUpdate();
  if (!unsaved && offer) return null;
  return (
    <p className="small dim" role="status" style={{ textAlign: 'start' }}>
      <span dir="ltr">{unsaved
        ? 'This screen needs to reload. Save or finish your unsaved work before reloading.'
        : 'This screen could not load. Return to Today or wait for a version that can open it.'}</span>
    </p>
  );
}

/** "A new version is ready." with its Reload — wherever the offer is shown. */
export function UpdateBanner() {
  const { offer, recoveryOnly } = useAppUpdate();
  if (!offer) return null;
  return (
    <div className="card card-accent row between small" style={{ marginBottom: 'var(--space-4)' }}>
      <span>{recoveryOnly ? 'Reload to open this screen.' : 'A new version is ready.'}</span>
      <button className="btn btn-primary btn-sm" style={{ flex: 'none' }} onClick={reloadToUpdate}>
        Reload
      </button>
    </div>
  );
}

/**
 * Calm, non-blocking notice when sync needs a decision, hit an error, or is
 * WAITING. The deferral must be visible here and not only in Settings: an
 * unbounded, invisible sync outage is exactly what a forgotten block used to
 * cause. It says what it is waiting for, and Resume points at the practice
 * screen where Finish, correcting the minutes, and Discard are all one tap
 * away — the app never resolves it by discarding the practice.
 *
 * Resume is keyed on the SESSION EXISTING, not on the phase. A deferral raised
 * because practice was RECORDED mid-sync has no session to resume — offering a
 * link to /active there would be a dead control that bounces straight back,
 * and that deferral needs no tap at all: it clears itself on the next sync.
 */
function SyncNotice({ pathname }: { pathname: string }) {
  const phase = useSyncStatus((s) => s.phase);
  const message = useSyncStatus((s) => s.message);
  const unfinished = useStore((s) => hasUnfinishedPractice(s));
  if (pathname === '/settings') return null; // Settings shows the full panel.
  if (phase !== 'conflict' && phase !== 'error' && phase !== 'deferred') return null;
  if (phase === 'deferred') {
    return (
      <div className="card card-quiet row between small" style={{ marginBottom: 'var(--space-4)' }}>
        <span className="dim">Sync is waiting: {message}</span>
        {unfinished && (
          <NavLink to="/active" className="link" style={{ flex: 'none' }}>
            Resume
          </NavLink>
        )}
      </div>
    );
  }
  return (
    <div className="card card-quiet row between small" style={{ marginBottom: 'var(--space-4)' }}>
      <span className="dim">
        {phase === 'conflict' ? 'Sync needs a decision.' : `Sync problem: ${message}`}
      </span>
      <NavLink to="/settings" className="link" style={{ flex: 'none' }}>
        Open Settings
      </NavLink>
    </div>
  );
}
