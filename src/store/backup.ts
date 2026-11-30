import { createSeedDB, decideReplacement, emptyDB, installDatabase, mediaRoot, nowISO, parseImport, SCHEMA_VERSION, type PracticeDB } from '../domain';
import { installSnapshot, readDurableCopy, storageSettled, type AttachmentBlob } from './idb';
import { useHydrationStatus, useStore } from './useStore';

// ---------------------------------------------------------------------------
// Full backup = the JSON data PLUS the attachment file bytes (base64), so a
// single file is a complete, portable copy of everything. Save it to your NAS
// / iCloud; import restores data and files together.
// ---------------------------------------------------------------------------

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBlob(b64: string, mime: string): Blob {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

interface BackupFile {
  id: string;
  ownerId: string;
  /** Legacy (schema ≤ 5) backups used itemId. */
  itemId?: string;
  mime: string;
  name: string;
  data: string; // base64
}

/** Metadata describing where/when a backup was made (for safe handoff). */
export interface BackupMeta {
  deviceName?: string;
  /** Most recent updatedAt across the data — "how new is this backup". */
  lastModified?: string;
}

const DEVICE_NAME_KEY = 'pc-device-name';

/** Per-device label; deliberately in localStorage, NOT in the backup data. */
export function getDeviceName(): string {
  try {
    return localStorage.getItem(DEVICE_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setDeviceName(name: string): void {
  try {
    localStorage.setItem(DEVICE_NAME_KEY, name.trim());
  } catch {
    /* ignore */
  }
}

const NAS_BASE_URL_KEY = 'pc-nas-base-url';

/**
 * Base URL for resolving relative class-recording paths (e.g. the NAS Tailscale
 * HTTPS root that serves the video folders). Per-device in localStorage — it is
 * environment config, never synced or written into backups, and never a place
 * for a password.
 */
export function getNasBaseUrl(): string {
  try {
    return localStorage.getItem(NAS_BASE_URL_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setNasBaseUrl(url: string): void {
  try {
    localStorage.setItem(NAS_BASE_URL_KEY, url.trim());
  } catch {
    /* ignore */
  }
}

const MEDIA_ROOT_KEY = 'pc-media-root';

/**
 * An EXPLICIT media root for this device, for the case where the shared root
 * cannot be derived from the archive base (a tree laid out differently). Blank
 * is the normal state: `mediaRoot()` derives one from the archive base, which
 * keeps its own stored value and meaning untouched.
 *
 * Per-device in localStorage exactly like the archive base — environment
 * config, never synced, never written into a backup, never a place for a
 * password.
 */
export function getMediaRootOverride(): string {
  try {
    return localStorage.getItem(MEDIA_ROOT_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setMediaRootOverride(url: string): void {
  try {
    localStorage.setItem(MEDIA_ROOT_KEY, url.trim());
  } catch {
    /* ignore */
  }
}

/** The shared media root this device resolves course files against. */
export function getMediaRoot(): string | null {
  return mediaRoot({ archiveBase: getNasBaseUrl(), override: getMediaRootOverride() });
}

/** Most recent updatedAt/createdAt across everything — the data's "age". */
export function lastModifiedOf(db: ReturnType<typeof useStore.getState>['db']): string {
  let max = '';
  const scan = (rows: { updatedAt?: string; createdAt?: string; startedAt?: string }[]) => {
    for (const r of rows) {
      const t = r.updatedAt ?? r.startedAt ?? r.createdAt ?? '';
      if (t > max) max = t;
    }
  };
  scan(db.items);
  scan(db.blocks);
  scan(db.lessons);
  scan(db.materials);
  scan(db.pathwayStages);
  scan(db.attachments);
  return max;
}

/**
 * A backup TOGETHER WITH the local revision it was taken at — both read from
 * STORAGE, with every attachment row, in ONE IndexedDB transaction
 * (`readDurableCopy`). Records and bytes are then one moment's copy by
 * construction: never this window's memory beside bytes another window, an
 * install or a removal wrote meanwhile (a stale window labelling new same-id
 * bytes with its old name and owner), and the revision is the one those
 * records carry, which is what the replacement guard compares. This window's
 * own last write is awaited first; a window another one has moved past is
 * refused, never exported.
 */
export async function buildFullBackupWithRev(now: Date = new Date(), purpose: 'export' | 'sync' = 'export'): Promise<{ text: string; rev: number; missing: string[] }> {
  // An export can rescue the last durable copy. Sync must include the latest save.
  await storageSettled().catch((error: Error) => {
    if (purpose === 'sync') throw new Error(`The latest change could not be saved on this device. Save it before syncing. ${error.message}`);
  });
  const copy = await readDurableCopy();
  const durable = copy.envelope ? (JSON.parse(copy.envelope) as { state: { db: PracticeDB; rev: number } }).state : null;
  // Nothing persisted yet (a first run): the store's own initial state is the whole database.
  const { db, rev } = durable ?? useStore.getState();
  const blobs = copy.blobs;
  // THE EXPORT IS DERIVED FROM THE CANONICAL METADATA, NOT FROM WHATEVER BYTES
  // THIS DEVICE HAPPENS TO HOLD — so a backup this app writes is always one its
  // own importer accepts.
  //
  // `decodeBackupFiles` refuses bytes that the accompanying `data` describes
  // nowhere, and refuses an entry whose owner disagrees with its record. Both
  // are exactly what a blobs-first export can emit, because a blob can outlive
  // the metadata that named it: a state-only import must PRESERVE local bytes
  // (that is its contract) while replacing the database that described them,
  // and `deleteItem`/`deleteLesson`/`resetDemo` remove metadata synchronously
  // while their `void deleteBlob(...)` cleanup can fail on its own. Exporting
  // those leftovers made the app produce a file it then refused — and publish a
  // snapshot every other device refused too, permanently, which is the same
  // one-way trap the state-only guard below exists to prevent from the other
  // side. Unreferenced bytes are simply not part of the database this backup
  // is OF; they are left on the device untouched, never deleted to match.
  //
  // The OTHER direction — metadata this device holds no bytes for — is not
  // fixable here and is not left open either: dropping the metadata would be
  // silent loss of the owner's own record, and refusing to export would leave a
  // device unable to back up at all. It is prevented at the two doors that
  // could ever install it (`decodeBackupFiles` refuses a full backup missing
  // bytes it describes; the state-only check below refuses metadata this device
  // does not hold), and `addAttachment` writes the blob BEFORE the metadata, so
  // no in-app path produces it.
  // Held means bytes of the record's own size: bytes of another size under its id are not its file.
  const recordedSize = new Map(db.attachments.map((a) => [a.id, a.size]));
  const held = new Map(blobs.filter((b) => typeof recordedSize.get(b.id) !== 'number' || recordedSize.get(b.id) === b.blob.size).map((b) => [b.id, b]));
  const files: BackupFile[] = await Promise.all(
    db.attachments
      .filter((a) => held.has(a.id))
      .map(async (a) => {
        const b = held.get(a.id)!;
        return {
          id: a.id,
          // The METADATA's owner, which is the one the importer validates
          // against and the one it writes back onto the blob row.
          ownerId: a.ownerId,
          mime: a.mime || b.blob.type || 'application/octet-stream',
          name: a.name || 'file',
          data: await blobToBase64(b.blob),
        };
      }),
  );
  return {
    text: JSON.stringify({
      app: 'practice-compass',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowISO(now),
      deviceName: getDeviceName() || undefined,
      lastModified: lastModifiedOf(db) || undefined,
      data: db,
      files,
    }),
    rev,
    // Described files this device holds no matching bytes for: the backup is NOT complete, and says so.
    missing: db.attachments.filter((a) => !held.has(a.id)).map((a) => a.name || a.id),
  };
}

/** The backup text alone, for the callers that never install it back. */
export async function buildFullBackup(now: Date = new Date()): Promise<string> {
  return (await buildFullBackupWithRev(now)).text;
}

/** The backup text and the files it could not carry, for the export the owner keeps. */
export async function buildFullBackupReport(now: Date = new Date()): Promise<{ text: string; missing: string[] }> {
  const { text, missing } = await buildFullBackupWithRev(now);
  return { text, missing };
}

/** Peek at a backup's provenance without importing it. */
export function readBackupMeta(text: string): (BackupMeta & { exportedAt?: string }) | null {
  try {
    const parsed = JSON.parse(text) as { exportedAt?: string; deviceName?: string; lastModified?: string };
    return { exportedAt: parsed.exportedAt, deviceName: parsed.deviceName, lastModified: parsed.lastModified };
  } catch {
    return null;
  }
}

/**
 * Names for whatever practice is unfinished right now, for a visible message.
 * Lives here because this module already reads the store; used by both the
 * import refusal below and the sync deferral notice. Never fabricates a title:
 * `decideReplacement` falls back to a neutral phrase when one is missing.
 */
export function unfinishedPracticeLabels(): { itemTitle?: string; routineName?: string } {
  const { active, activeRoutine, db } = useStore.getState();
  return {
    itemTitle: active ? db.items.find((i) => i.id === active.itemId)?.title : undefined,
    routineName: activeRoutine ? db.pathwayRoutines.find((r) => r.id === activeRoutine.routineId)?.name : undefined,
  };
}

export type ImportOutcome =
  | { ok: true; fileCount: number }
  | {
      ok: false;
      error: string;
      /**
       * True when the refusal was a DEFERRAL, not a failure — an automatic sync
       * that will resume by itself. The caller must not dress this as an error:
       * `error` phase is not what App.tsx's retry watches, so reporting one
       * would turn a session that resolves in a minute into a silent outage.
       */
      deferred?: boolean;
    };

type ImportRefusal = Extract<ImportOutcome, { ok: false }>;

/**
 * Is a whole-database replacement refused right now? Read fresh each time it is
 * asked, because the answer can change mid-import — BOTH reasons can arise
 * after the replacement was decided. The intent is the caller's: a sync pull is
 * AUTOMATIC and defers quietly, everything else is DELIBERATE and refuses out
 * loud. `decidedFromRev` is the local revision the replacement was decided
 * against; a different one now means practice was committed in between and
 * installing the snapshot would destroy it.
 */
export function replacementRefusal(intent: 'automatic' | 'deliberate', decidedFromRev: number): ImportRefusal | null {
  const { active, activeRoutine, rev } = useStore.getState();
  const decision = decideReplacement({
    intent,
    session: { active, activeRoutine },
    labels: unfinishedPracticeLabels(),
    revision: { decidedFrom: decidedFromRev, current: rev },
  });
  if (decision.outcome === 'proceed') return null;
  return { ok: false, error: decision.message, deferred: decision.outcome === 'defer' };
}

/**
 * Import a full backup. Decodes and validates EVERYTHING before storage is
 * touched, then installs the database and its files as ONE IndexedDB
 * transaction (`installSnapshot`): storage afterwards holds the old copy or the
 * new one, never old metadata over new bytes or the reverse — including a
 * same-id file whose bytes differ, and a local file the backup does not carry.
 *
 * A `files` key that is ENTIRELY ABSENT (not just an empty array) means this
 * isn't a full backup — e.g. a bare state-only export, or a hand-edited file.
 * That case must never be read as "zero attachments" and wipe every existing
 * blob to match; existing blobs are left untouched, and every attachment it
 * describes must already have bytes on this device. A present `files: []` IS
 * a real full backup with no attachments, and does replace (that's the whole
 * point of restoring to a snapshot).
 *
 * This is the chokepoint for every INBOUND replacement — manual import, a sync
 * pull, conflict-keep-remote, archive restore and cold-start recovery all
 * arrive here — so it is where local practice is protected. The refusal is
 * checked FIRST, before the JSON is even parsed, and AGAIN inside the install
 * transaction immediately before the state is written: a block started, a
 * block finished or an edit made while the install was preparing refuses the
 * whole install, and the transaction rolls every byte back. In-memory state
 * changes only once the transaction has committed, so what the screen says
 * landed is what reopening this device shows.
 *
 * `decidedFromRev` is the local revision this replacement was decided against.
 * A sync pull passes the revision of the snapshot it actually compared, so the
 * guarded window covers the network fetch and the pre-sync archive too — a
 * block finished in there is in neither the archive nor the incoming snapshot.
 * A deliberate caller has no earlier decision point than this call, so it
 * defaults to the revision on entry.
 */
export async function importFullBackup(
  text: string,
  intent: 'automatic' | 'deliberate' = 'deliberate',
  decidedFromRev: number = useStore.getState().rev,
): Promise<ImportOutcome> {
  // A replacement reaching this function is one the owner chose (Import,
  // Restore archive, Keep remote) or a sync pull that slipped past syncNow's
  // own deferral because practice started mid-sync. Either way an unfinished
  // session — running or paused, fresh or stale, ordinary or routine — is
  // never destroyed by it, nor is a block that was started AND FINISHED since
  // the pull was decided, and never silently: every caller already surfaces
  // this error.
  const refusal = replacementRefusal(intent, decidedFromRev);
  if (refusal) return refusal;

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  const validated = parseImport(text);
  if (!validated.ok) return { ok: false, error: validated.error };

  const decoded = decodeBackupFiles((parsed as { files?: unknown }).files, validated.db.attachments);
  if (!decoded.ok) return { ok: false, error: decoded.error };
  const { isFullBackup, rows } = decoded;

  let deferred = false;
  const installed = await installSnapshot({
    blobs: isFullBackup ? rows : null,
    // THE SAME INVARIANT, AT THE OTHER DOOR: after any install, every
    // attachment this database describes has bytes on this device. A
    // state-only file carries none, so it is checked against what this device
    // holds — inside the install, so a deletion meanwhile cannot slip past it.
    requireHeld: isFullBackup ? [] : validated.db.attachments,
    lastCheck: () => {
      const late = replacementRefusal(intent, decidedFromRev);
      deferred = !!late?.deferred;
      return late?.error ?? null;
    },
    envelope: () => envelopeFor(validated.db),
    onCommitted: () => useStore.getState().importDB(validated.db),
  });
  if (!installed.ok) return { ok: false, error: installed.error, ...(installed.kind === 'refused' && deferred ? { deferred: true } : {}) };
  return { ok: true, fileCount: rows.length };
}

/** Exactly what the persist middleware will write once `db` is installed. */
function envelopeFor(db: PracticeDB): string {
  const s = useStore.getState();
  const { partialize, version } = useStore.persist.getOptions();
  const next = { ...s, ...installDatabase({ db, sessionInstrumentId: s.sessionInstrumentId }), rev: s.rev + 1 };
  return JSON.stringify({ state: partialize ? partialize(next) : next, version });
}

/**
 * Deliberate erasure — the demo data or nothing — through the SAME install:
 * the emptied database, every byte cleared and older windows fenced, in ONE
 * transaction, so no other window can write between the records and the
 * bytes. It keeps no practice guard (erasure is deliberate), yet a window
 * another one has moved past is refused like any other write.
 */
export async function eraseAllData(to: 'demo' | 'empty'): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = to === 'demo' ? createSeedDB() : emptyDB();
  const installed = await installSnapshot({
    blobs: [],
    requireHeld: [],
    lastCheck: () => null,
    envelope: () => envelopeFor(db),
    onCommitted: () => (to === 'demo' ? useStore.getState().resetDemo(db) : useStore.getState().clearAll()),
  });
  return installed.ok ? { ok: true } : { ok: false, error: installed.error };
}

/**
 * Decode and CHECK a full backup's `files` before a single blob is touched.
 *
 * A migration rollback is a full-backup restore, so this is the transport this
 * lane's whole recovery route depends on — and it used to `continue` past any
 * entry with no id or a non-string `data`, silently installing metadata for
 * bytes that never arrived. The file said "Imported (3 files)" and the
 * attachment was simply gone.
 *
 * Three states, kept distinct:
 *   • `files` ABSENT  — not a full backup (a bare state export, a hand-edited
 *     file). Existing blobs are left exactly as they are.
 *   • `files: []`     — a real full backup with no attachments. It DOES
 *     replace: that is what restoring to a snapshot means.
 *   • a non-empty set — every entry must be sound, or nothing is written.
 *
 * "Sound" means: an object with a non-empty string `id`, no duplicate id, a
 * string `data` that actually base64-decodes, and an owner that resolves
 * through the canonical metadata (whose own ids `validateDB` has already
 * proved unique, at every door rather than this one). Bytes with no
 * matching metadata (orphans) and metadata with no bytes (omissions) are both
 * refused rather than half-installed. Legacy `itemId` ownership is still
 * accepted — normalised through the same v6 semantics the migration uses — but
 * an owner is never GUESSED.
 */
function decodeBackupFiles(
  files: unknown,
  attachments: { id: string; ownerType: string; ownerId: string; size?: number }[],
):
  | { ok: true; isFullBackup: boolean; rows: AttachmentBlob[] }
  | { ok: false; error: string } {
  if (files === undefined) return { ok: true, isFullBackup: false, rows: [] };
  if (!Array.isArray(files)) {
    return { ok: false, error: 'The backup\'s "files" entry is not a list of files — nothing was changed.' };
  }

  // Metadata identity is NOT checked here. It used to be, and that was the bug:
  // this function returns above for a state-only file, so the check ran on one
  // door out of six. It lives in `validateDB` now — which `parseImport` has
  // already run on this very database before this call — so every inbound door
  // refuses two attachments sharing an id, not just a full backup.
  const metaById = new Map(attachments.map((a) => [a.id, a]));

  const rows: AttachmentBlob[] = [];
  const seen = new Set<string>();
  for (const raw of files) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      return { ok: false, error: 'A file entry in the backup is not readable — nothing was changed.' };
    }
    const f = raw as Partial<BackupFile>;
    if (typeof f.id !== 'string' || f.id.length === 0) {
      return { ok: false, error: 'A file in the backup has no id — nothing was changed.' };
    }
    if (seen.has(f.id)) {
      return { ok: false, error: `Two files in the backup share the id "${f.id}" — nothing was changed.` };
    }
    seen.add(f.id);
    if (typeof f.data !== 'string') {
      return { ok: false, error: `File "${f.name ?? f.id}" in the backup has no readable data — nothing was changed.` };
    }
    const meta = metaById.get(f.id);
    if (!meta) {
      return {
        ok: false,
        error: `File "${f.name ?? f.id}" in the backup belongs to nothing this file describes — nothing was changed.`,
      };
    }
    // Legacy (schema ≤ 5) backups carried `itemId` instead of `ownerId`; the
    // v6 migration folds that into ownerType 'item' + ownerId, so accept it
    // here through the SAME rule rather than a second interpretation.
    const owner = typeof f.ownerId === 'string' && f.ownerId ? f.ownerId : f.itemId;
    if (typeof owner !== 'string' || owner.length === 0) {
      return { ok: false, error: `File "${f.name ?? f.id}" in the backup names no owner — nothing was changed.` };
    }
    if (owner !== meta.ownerId) {
      return {
        ok: false,
        error: `File "${f.name ?? f.id}" in the backup claims a different owner than its record — nothing was changed.`,
      };
    }
    let blob: Blob;
    try {
      blob = base64ToBlob(f.data, f.mime || 'application/octet-stream');
    } catch {
      return { ok: false, error: `File "${f.name ?? f.id}" in the backup is corrupt — nothing was changed.` };
    }
    // An id names a record, never its bytes: bytes of another size are not this record's file.
    if (typeof meta.size === 'number' && blob.size !== meta.size) {
      return { ok: false, error: `File "${f.name ?? f.id}" in the backup holds ${blob.size} byte${blob.size === 1 ? '' : 's'} where its record says ${meta.size} — it is not that file; nothing was changed.` };
    }
    rows.push({ id: f.id, ownerId: owner, blob });
  }

  // Metadata with no bytes would install an attachment that cannot be opened.
  // An EMPTY file set on a database that describes no attachments is fine;
  // this only fires when the two genuinely disagree.
  const missing = attachments.find((a) => !seen.has(a.id));
  if (missing) {
    return {
      ok: false,
      error: `The backup describes a file ("${missing.id}") whose contents are not in it — nothing was changed.`,
    };
  }

  return { ok: true, isFullBackup: true, rows };
}

/** An archive made by any build has to pass the full-backup importer on its own contents. */
export function archiveRestoreProblem(text: string): string | undefined {
  const validated = parseImport(text);
  if (!validated.ok) return validated.error;
  const { files } = JSON.parse(text);
  const decoded = decodeBackupFiles(files, validated.db.attachments);
  if (!decoded.ok) return decoded.error;
  if (!decoded.isFullBackup && validated.db.attachments.length) return 'The copy contains attachment records without their files.';
}

/**
 * Recover from a refused COLD-START hydration (§C7). Every other inbound door
 * (Settings' own Import, sync, Keep remote, archive restore) is reachable
 * only once `hydrated` is true — but a refused cold start is exactly the case
 * where it never becomes true, so `App.tsx`'s corrupt-data refusal screen
 * needs its own way in. This is a thin wrapper, not a second import
 * implementation: `importFullBackup` above is the SAME validated
 * install path every other door already uses, so invalid data is rejected
 * here with nothing written, exactly as it already is everywhere else.
 * `importFullBackup`'s presence/revision guard reads `useStore.getState()`,
 * which — hydration never having succeeded — is still this store's plain
 * initial state (`emptyDB()`, no active session, `rev: 0`), so there is no
 * in-progress practice a cold start could ever be protecting and the default
 * `intent`/`decidedFromRev` are already correct.
 *
 * On success it ALSO flips `hydrated` true and clears the reactive refusal
 * flag: `importFullBackup`/`importDB` install a valid `db` but have no
 * reason to know about a gate that exists only before this device's very
 * first successful hydration. `App.tsx` renders the ordinary app the moment
 * both flip — this call is the only place that needs to know about the gate
 * at all.
 */
export async function recoverFromRefusedHydration(text: string): Promise<ImportOutcome> {
  const result = await importFullBackup(text);
  if (result.ok) {
    useStore.setState({ hydrated: true });
    useHydrationStatus.setState({ refused: false, message: null, tooNew: false });
  }
  return result;
}
