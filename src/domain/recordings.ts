import type { LessonRecording } from './types';

// ---------------------------------------------------------------------------
// Class-recording references. The app stores WHERE a recording is, never the
// bytes: a relative path under a NAS base URL (set in Settings) or a full
// https:// URL. Resolving a reference is pure; the video is only ever fetched
// when the user explicitly opens it, never at startup.
// ---------------------------------------------------------------------------

const HTTP_RE = /^https?:\/\//i;

/** Format a byte count for display (e.g. "686 MB"). */
export function formatFileSize(bytes: number | undefined): string | null {
  if (!bytes || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.round(bytes / 1024)} KB`;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}

/**
 * Normalise a user-entered NAS base URL to a valid http(s) origin+path.
 * - Missing scheme → assume `https://` (the app runs on an HTTPS origin, so a
 *   bare host like `nas.example.ts.net` would otherwise be treated as a
 *   relative path and every recording would resolve to the same in-app route).
 * - Validates with `new URL`; only http/https accepted.
 * - Strips a trailing slash.
 * Returns null when the value is blank or unparseable.
 *
 * A BASE IS AN ORIGIN AND A PATH, AND NOTHING ELSE. A credential, a query or a
 * fragment is REFUSED here rather than carried, because every caller appends a
 * path AFTER whatever this returns: `https://user:pass@nas/media?token=secret`
 * would make "Open archive root" `…?token=secret/` and a file
 * `…?token=secret/session-1/x.mp4` — a password on screen in a device URL, and
 * a URL that addresses no file. It is not STRIPPED into something openable
 * either: a rewritten base names a different server, and the owner is the only
 * one who can say what they meant. This is the ONE boundary — `resolveRecording`,
 * `relativizeReference`, `archiveRootUrl`, `describeArchiveAccess` and the
 * reconciler's `verifiedBase` (through `archiveRootUrl`) all pass through it.
 */
const ANY_SCHEME_RE = /^[a-z][a-z0-9+.-]*:\/\//i;

export function normalizeBaseUrl(raw: string | undefined): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return null;
  // A string that already carries a scheme must be http(s); don't silently
  // rewrite ftp://, file://, etc. into https://.
  if (ANY_SCHEME_RE.test(trimmed) && !HTTP_RE.test(trimmed)) return null;
  const withScheme = HTTP_RE.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password || url.search || url.hash) return null;
  return url.toString().replace(/\/+$/, '');
}

export type RecordingResolution =
  | { status: 'ok'; url: string }
  | { status: 'no-base' }
  | { status: 'bad-base' }
  | { status: 'unsafe' }
  | { status: 'empty' };

/**
 * A stored RELATIVE reference is a path of plain segments under the media
 * base, and nothing else. Traversal, an absolute path, a backslash, an
 * embedded credential and a percent-encoded separator are all REFUSED rather
 * than escaped into something that resolves: each of them is an attempt to
 * leave the base the owner configured, and `encodeURIComponent` would turn
 * `../` into a literal segment that silently 404s instead of saying so.
 */
function isSafeRelativeReference(p: string): boolean {
  if (/%2f|%5c/i.test(p)) return false;
  if (p.includes('\\') || p.includes('@')) return false;
  return p
    .replace(/^\/+/, '')
    .split('/')
    .filter(Boolean)
    .every((seg) => seg !== '.' && seg !== '..');
}

/**
 * Resolve a recording reference to an openable URL, distinguishing WHY it
 * can't resolve so the UI can react (prompt for a base, warn about a bad one,
 * etc.). Full http(s) paths pass through the `URL` parser rather than
 * `encodeURI` — it escapes a raw unsafe character (a literal space) the same
 * way, but leaves an already-valid `%XX` escape alone instead of re-encoding
 * its `%` into `%25`, which is what a retained foreign or query-bearing URL
 * (percent-encoded Farsi filename, `?download=1`) already carries. Relative
 * paths join under the normalised base with each segment URL-encoded (spaces,
 * Farsi filenames).
 *
 * A stored ABSOLUTE url is opened as the owner saved it, credentials included:
 * that is their own authored link, not this device's configured base, and
 * nothing here mints one (`isSafeRelativeReference` refuses `@`, and
 * `relativizeReference` only ever writes a path beneath a base that has none).
 */
export function resolveRecording(
  baseUrl: string | undefined,
  ref: Pick<LessonRecording, 'path'>,
): RecordingResolution {
  const p = ref.path.trim();
  if (!p) return { status: 'empty' };
  if (HTTP_RE.test(p)) {
    try {
      return { status: 'ok', url: new URL(p).toString() };
    } catch {
      return { status: 'ok', url: encodeURI(p) };
    }
  }

  const raw = (baseUrl ?? '').trim();
  if (!raw) return { status: 'no-base' };
  const base = normalizeBaseUrl(raw);
  if (!base) return { status: 'bad-base' };
  if (!isSafeRelativeReference(p)) return { status: 'unsafe' };

  const rel = p
    .replace(/^\/+/, '')
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  // `base` is a validated absolute URL; append the encoded relative path.
  return { status: 'ok', url: `${base}/${rel}` };
}

/**
 * Why a NEWLY ENTERED reference — on an item or on a lesson — may not be saved,
 * or null. Checked before the durable write, at the store, so no screen can
 * skip it: an https link must parse and carry no sign-in (this app never
 * stores a credential, and a stored one would be printed and synced), a
 * non-web scheme is not a reference at all, and a relative path must stay
 * beneath the media base. Records already saved are never re-judged here.
 */
export function newReferenceRefusal(path: string): string | null {
  const p = path.trim();
  if (!p) return 'Type a path or paste a link first.';
  if (HTTP_RE.test(p)) {
    let url: URL;
    try {
      url = new URL(p);
    } catch {
      return 'That link is not a usable web address.';
    }
    if (url.username || url.password) return 'That link carries a sign-in (a user name or password). Add it without one — this app never stores credentials.';
    if (!url.hostname) return 'That link is not a usable web address.';
    return null;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(p)) return 'Only an https link, or a path under your media base, can be added.';
  if (!isSafeRelativeReference(p)) return 'That path points outside your media base, so it cannot be added.';
  return null;
}

/**
 * A stored path or title as it may be SHOWN, visibly or to a screen reader:
 * the sign-in of EVERY link written in it — the whole text, or a link inside a
 * descriptive title — is never printed on a new screen. The stored record is
 * never rewritten.
 */
export function displayReferencePath(text: string): string {
  return text.trim().replace(/([a-z][a-z0-9+.-]*:\/\/)[^/?#]*@/gi, '$1');
}

/** Openable URL, or null. Thin wrapper over {@link resolveRecording}. */
export function resolveRecordingUrl(baseUrl: string | undefined, ref: Pick<LessonRecording, 'path'>): string | null {
  const r = resolveRecording(baseUrl, ref);
  return r.status === 'ok' ? r.url : null;
}

/** Whether opening this reference needs a NAS base URL that isn't set yet. */
export function needsBaseUrl(baseUrl: string | undefined, ref: Pick<LessonRecording, 'path'>): boolean {
  return resolveRecording(baseUrl, ref).status === 'no-base';
}

/** Decode a stored-relative path segment-wise; `resolveRecording` re-encodes. */
function decodeSegments(rel: string): string {
  return rel
    .split('/')
    .map((seg) => {
      try {
        return decodeURIComponent(seg);
      } catch {
        return seg; // malformed %-escape: leave it exactly as given
      }
    })
    .join('/');
}

/**
 * Store a pasted reference TRANSPORT-INDEPENDENTLY.
 *
 * Browsing the NAS and pasting a file's URL is the whole point of the Browse
 * link — but an absolute URL saved verbatim is PINNED TO ONE ROUTE to the NAS:
 * it dies on a phone away from home, and everywhere at once if the base URL
 * ever changes. So a URL that sits UNDER the configured base is stored as the
 * path beneath it, which every device then resolves through its own base.
 *
 * Everything else is left EXACTLY as given, because guessing is worse than
 * leaving it alone: a different origin is a deliberate external link, a URL
 * carrying a query or fragment is not a plain file path, and a blank or
 * unparseable base is not something to reason from at all.
 *
 * A stored path is decoded (`resolveRecording` encodes each segment on the way
 * out), so a Farsi filename copied from a directory listing survives the round
 * trip instead of being double-escaped into a dead link.
 */
export function relativizeReference(baseUrl: string | undefined, pasted: string): string {
  const raw = pasted.trim();
  if (!raw || !HTTP_RE.test(raw)) return raw; // already a relative path
  const base = normalizeBaseUrl(baseUrl);
  if (!base) return raw;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return raw;
  }
  if (url.search || url.hash) return raw;

  // Compare normalised forms (host case, default ports) and require the path
  // BOUNDARY, so `…/media` never swallows `…/mediaXYZ/`.
  const prefix = `${base}/`;
  const abs = url.toString();
  if (!abs.startsWith(prefix)) return raw;
  const relative = decodeSegments(abs.slice(prefix.length));
  // DECODING CAN CREATE A PATH THE RAW URL DID NOT HAVE. `…%2F..%2Fx.mp4` is
  // ONE segment in the URL and three after decoding, the middle one being a
  // step out of the base — storing that would be storing a reference to a file
  // outside the archive the owner configured. It is not rewritten into
  // something safe (that would name a different file again): the pasted value
  // is kept exactly as given, and `resolveRecording` refuses to open it.
  if (!relative || !isSafeRelativeReference(relative)) return raw;
  return relative;
}

// ---------------------------------------------------------------------------
// Archive media access, stated honestly.
// ---------------------------------------------------------------------------

/**
 * The archive ROOT for a configured base — what "Open archive root" opens.
 *
 * Deliberately NOT a media filename. Probing one particular clip proves only
 * that that clip exists: it fails for a file that was renamed, and it passes
 * for a base whose other thousand files are unreachable. The root is the thing
 * the owner actually configured, so it is the thing to open.
 */
export function archiveRootUrl(baseUrl: string | undefined): string | null {
  const base = normalizeBaseUrl(baseUrl);
  return base ? `${base}/` : null;
}

export interface ArchiveAccess {
  /** What is KNOWN about the published index — this app fetched it, or did not. */
  index: string;
  /** What is known about the MEDIA — which, from here, is almost nothing. */
  media: string;
}

/**
 * Two separate statements, because they are two separate facts.
 *
 * Reading the index proves GitHub answered; it says nothing whatever about
 * whether the NAS is reachable from this device. And a failed media request
 * from a web page cannot tell a certificate rejection, a CORS refusal and a
 * network outage apart from a missing file — so this never calls any of them
 * absence. The honest report is "the app cannot check this from here; open the
 * archive root and see".
 */
export function describeArchiveAccess(input: {
  /** When THIS device fetched the index now on screen. */
  indexFetchedAt?: string | null;
  /** When THIS device last accepted an index — never when the index itself changed. */
  indexAcceptedAt?: string | null;
  baseUrl?: string;
}): ArchiveAccess {
  const base = normalizeBaseUrl(input.baseUrl);
  const facts = [
    input.indexFetchedAt ? `Index fetched ${input.indexFetchedAt}.` : '',
    input.indexAcceptedAt ? `Last accepted on this device ${input.indexAcceptedAt}.` : '',
  ].filter(Boolean);
  return {
    index: facts.length > 0 ? facts.join(' ') : 'No index has been accepted on this device yet.',
    media: !input.baseUrl?.trim()
      ? 'No media base is set on this device, so files cannot be opened here.'
      : !base
        ? 'This device’s media base is not a usable http(s) address. A base is a plain http(s) address and folder — it may not carry a username, a password, a query or a #fragment.'
        : 'Files open directly from this device’s media base. The app cannot verify from here that the archive is reachable — open the archive root to check.',
  };
}
