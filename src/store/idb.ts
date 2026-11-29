import Dexie, { type Table } from 'dexie';
import type { StateStorage } from 'zustand/middleware';

// ---------------------------------------------------------------------------
// IndexedDB is the source of truth on the device (matching the systema / hess
// house style). Two tables:
//   • kv          — the serialised app state (one row; Zustand persists here)
//   • attachments — file blobs (PDFs, images, audio) keyed by id, owned by a
//                   practice item OR a lesson (ownerId)
// This lifts the ~5 MB localStorage ceiling and lets the app hold the user's
// scores and teacher hand-outs as a genuine single source of truth.
// ---------------------------------------------------------------------------

export interface KV {
  key: string;
  value: string;
}

export interface AttachmentBlob {
  id: string;
  /** Id of the owning PracticeItem or Lesson. */
  ownerId: string;
  blob: Blob;
}

class PracticeCompassDB extends Dexie {
  kv!: Table<KV, string>;
  attachments!: Table<AttachmentBlob, string>;

  constructor() {
    super('practice-compass');
    // v1: blobs keyed per item (itemId).
    this.version(1).stores({
      kv: 'key',
      attachments: 'id, itemId',
    });
    // v2: attachments can belong to an item or a lesson → generic ownerId.
    this.version(2)
      .stores({
        kv: 'key',
        attachments: 'id, ownerId',
      })
      .upgrade(async (tx) => {
        await tx
          .table('attachments')
          .toCollection()
          .modify((row: AttachmentBlob & { itemId?: string }) => {
            row.ownerId = row.ownerId ?? row.itemId ?? '';
            delete row.itemId;
          });
      });
  }
}

export const idb = new PracticeCompassDB();

/** Set true (once) by the storage adapter when there was nothing to restore. */
export let storageWasEmpty = false;

let pendingWrite: Promise<void> = Promise.resolve();

/**
 * Resolves when the most recent persisted write has actually landed in
 * IndexedDB — and REJECTS with the storage error when it did not. The store's
 * persist middleware writes through `idbStorage.setItem` below on every state
 * change, so awaiting this immediately after a store action is a real
 * acknowledgement of that action's durability, never a timeout standing in
 * for one.
 *
 * "Immediately" is load-bearing and is genuinely enough: zustand's persist
 * middleware wraps `setState` and calls `setItem` SYNCHRONOUSLY inside it, and
 * `setItem` assigns `pendingWrite` before its own first await — so a caller
 * that does `action(); storageSettled().then(...)` as two adjacent statements
 * has already captured ITS OWN write's promise, with no point at which another
 * store write (a boundary signal during a running clock, say) could interleave
 * and hand it somebody else's outcome.
 */
export function storageSettled(): Promise<void> {
  return pendingWrite;
}

const PERSIST_KEY = 'practice-compass';

// --- One commit boundary for every window -------------------------------------
//
// Every window of this origin shares ONE IndexedDB. A whole-database
// replacement (an import, a pull, Keep remote, an archive restore, a reset)
// bumps a durable GENERATION in the same transaction that installs it. Every
// later write — the persisted state and every attachment blob — checks, inside
// its own transaction, that storage still holds the generation its window
// loaded: a window that was open across another's replacement can no longer
// write its obsolete copy over the new one or delete the new bytes. An
// in-memory revision or a module lock could not establish that across windows.

const GENERATION_KEY = 'practice-compass:generation';
/** The generation this window's state belongs to; null until hydration has read it. */
let generation: number | null = null;
let stale = false;
const staleListeners = new Set<() => void>();

/** Refused because storage was replaced by another window after this one loaded. */
export class StaleWindowError extends Error {
  constructor() {
    super('Another window replaced this app’s data after this one opened — reload this window. Nothing from it was saved.');
    this.name = 'StaleWindowError';
  }
}

/** Has another window replaced the data under this one? Then only a reload continues. */
export function isStaleWindow(): boolean {
  return stale;
}

export function onStaleWindow(fn: () => void): () => void {
  staleListeners.add(fn);
  return () => staleListeners.delete(fn);
}

async function readGeneration(): Promise<number> {
  return Number((await idb.kv.get(GENERATION_KEY))?.value ?? 0) || 0;
}

/**
 * The checked write: the generation read and the write itself are BOTH issued
 * now, in one transaction — the write is queued exactly when the app made it,
 * never later — and a moved generation rejects the read, which aborts the
 * transaction and rolls the write back.
 */
function checkedWrite(tables: Parameters<typeof idb.transaction>[1][], captured: number | null, write: () => Promise<unknown>): Promise<void> {
  return idb.transaction('rw', tables, () => Promise.all([assertCurrent(captured), write()])).then(() => undefined);
}

/**
 * Inside a write transaction: refuse when storage moved past `captured`. A
 * write this window serialised BEFORE its own install committed is merely
 * superseded (the install replaced that state in memory too); only a newer
 * generation this window never installed makes it stale.
 */
async function assertCurrent(captured: number | null): Promise<void> {
  if (captured === null) return;
  const g = await readGeneration();
  if (g === captured) return;
  if (g !== generation && !stale) {
    stale = true;
    for (const fn of staleListeners) fn();
  }
  throw new StaleWindowError();
}

/**
 * Zustand storage backed by IndexedDB. On first read it transparently migrates
 * any existing localStorage data across, so returning users keep everything.
 */
export const idbStorage: StateStorage = {
  getItem: async (name) => {
    const [rec, gen] = await idb.transaction('r', idb.kv, async () => [await idb.kv.get(name), await readGeneration()] as const);
    if (name === PERSIST_KEY) generation = gen;
    if (rec) return rec.value;

    // One-time migration from the old localStorage-backed store.
    try {
      const ls = typeof localStorage !== 'undefined' ? localStorage.getItem(name) : null;
      if (ls != null) {
        await idb.kv.put({ key: name, value: ls });
        return ls;
      }
    } catch {
      /* ignore access errors */
    }
    if (name === PERSIST_KEY) storageWasEmpty = true;
    return null;
  },
  setItem: async (name, value) => {
    // Track the write so a caller can wait for DURABILITY rather than guess at
    // it. Nothing in the app may claim "saved" before this settles, and a
    // rejected write has to reach the person who typed the text — the whole
    // point of a local-first notebook is that what you wrote is still there.
    // The generation is captured NOW, synchronously, with the state being
    // written: whatever lands later is judged against the copy it came from.
    const captured = name === PERSIST_KEY ? generation : null;
    const write = checkedWrite([idb.kv], captured, () => idb.kv.put({ key: name, value }));
    pendingWrite = write;
    // Zustand's persist middleware calls this and ignores the result
    // (`void setItem()`), so a rejection reaching the outer promise would
    // surface only as an unhandled rejection in the page — noise that hides
    // real errors. The failure is NOT swallowed: `storageSettled()` above
    // hands it to the one caller that can act on it. This `catch` also marks
    // `write` itself handled, so the ordinary writes nobody is waiting on
    // cannot raise one either.
    await write.catch(() => undefined);
  },
  removeItem: async (name) => {
    await idb.kv.delete(name);
  },
};

// --- Attachment blob helpers -----------------------------------------------

/** A blob write or deletion, refused once another window has replaced storage under this one. */
function blobWrite(work: () => Promise<unknown>): Promise<void> {
  return checkedWrite([idb.kv, idb.attachments], generation, work);
}

export async function putBlob(id: string, ownerId: string, blob: Blob): Promise<void> {
  await blobWrite(() => idb.attachments.put({ id, ownerId, blob }));
}

export async function getBlob(id: string): Promise<Blob | undefined> {
  return (await idb.attachments.get(id))?.blob;
}

export async function deleteBlob(id: string): Promise<void> {
  await blobWrite(() => idb.attachments.delete(id));
}

export async function deleteBlobsForOwner(ownerId: string): Promise<void> {
  await blobWrite(() => idb.attachments.where('ownerId').equals(ownerId).delete());
}

/**
 * Deliberate erasure's bytes, once its emptied database has LANDED: clear
 * every blob and fence older windows (a new generation) in one transaction.
 */
export async function eraseBlobs(): Promise<void> {
  const captured = generation;
  let next = 0;
  await idb.transaction('rw', idb.kv, idb.attachments, async () => {
    await assertCurrent(captured);
    await idb.attachments.clear();
    next = (await readGeneration()) + 1;
    await idb.kv.put({ key: GENERATION_KEY, value: String(next) });
  });
  generation = next;
}

// --- Installing a whole database -------------------------------------------

export type InstallFailure = 'busy' | 'stale' | 'missing' | 'refused' | 'storage';

class InstallRefusal extends Error {
  readonly kind: InstallFailure;
  constructor(kind: InstallFailure, message: string) {
    super(message);
    this.kind = kind;
  }
}

let installing = false;
let committing = false;

/**
 * True between an install's last check and its in-memory install: the one
 * instant a practice start must wait, because the database it would start
 * against is already being replaced on disk.
 */
export function installCommitting(): boolean {
  return committing;
}

/**
 * Install a whole database — its persisted state AND its files — as ONE
 * IndexedDB transaction, so storage holds either the old copy or the new one
 * and never old metadata over new bytes, or the reverse. In order, inside it:
 * refuse when another window replaced storage after this one loaded; for a
 * state-only file, refuse unless every attachment it describes has bytes
 * here; replace the bytes (`blobs`, when given — absent leaves them); move the
 * generation; run `lastCheck` (practice or an edit since the decision refuses
 * the whole install); and write `envelope()`, the persisted state exactly as
 * the store will hold it. Only once that commits does `onCommitted` install it
 * in memory. A refusal, an abort or a full disk leaves every byte as it was,
 * and a process closed after the commit reopens on the new copy.
 */
export async function installSnapshot(args: {
  blobs: AttachmentBlob[] | null;
  requireHeld: { id: string; name: string }[];
  lastCheck: () => string | null;
  envelope: () => string;
  onCommitted: () => void;
}): Promise<{ ok: true } | { ok: false; kind: InstallFailure; error: string }> {
  if (installing) return { ok: false, kind: 'busy', error: 'Another copy is being installed right now — try again when it finishes. Nothing was changed.' };
  installing = true;
  const captured = generation;
  let next = 0;
  try {
    await idb.transaction('rw', idb.kv, idb.attachments, async () => {
      try {
        await assertCurrent(captured);
      } catch (e) {
        throw new InstallRefusal('stale', (e as Error).message);
      }
      if (args.requireHeld.length > 0) {
        const held = new Set((await idb.attachments.where(':id').anyOf(args.requireHeld.map((a) => a.id)).primaryKeys()) as string[]);
        const absent = args.requireHeld.find((a) => !held.has(a.id));
        if (absent) {
          throw new InstallRefusal(
            'missing',
            `That file describes an attachment ("${absent.name || absent.id}") whose contents are not in it and not on this device — import the full backup that carries the file. Nothing was changed.`,
          );
        }
      }
      if (args.blobs) {
        await idb.attachments.clear();
        if (args.blobs.length > 0) await idb.attachments.bulkPut(args.blobs);
      }
      next = (await readGeneration()) + 1;
      await idb.kv.put({ key: GENERATION_KEY, value: String(next) });
      const refusal = args.lastCheck();
      if (refusal) throw new InstallRefusal('refused', refusal);
      committing = true;
      await idb.kv.put({ key: PERSIST_KEY, value: args.envelope() });
    });
    generation = next;
    args.onCommitted();
    return { ok: true };
  } catch (e) {
    if (e instanceof InstallRefusal) return { ok: false, kind: e.kind, error: e.message };
    const why = e instanceof Error ? e.message || e.name : 'unknown error';
    return { ok: false, kind: 'storage', error: `This device could not save the incoming copy (${why}) — nothing was changed.` };
  } finally {
    committing = false;
    installing = false;
  }
}

export async function allBlobs(): Promise<AttachmentBlob[]> {
  return idb.attachments.toArray();
}

/**
 * Which attachment blobs this device actually holds — ids only, no bytes read.
 * Answering "are these files here?" must not load every file into memory to do
 * it, which is what `allBlobs()` above would cost for the same question.
 */
export async function heldBlobIds(): Promise<Set<string>> {
  return new Set((await idb.attachments.toCollection().primaryKeys()) as string[]);
}

// --- Pre-sync archive slot ---------------------------------------------------
// Before sync replaces local data (pull or conflict resolution), the entire
// current copy — one full backup JSON including file payloads — is preserved
// here so "Take the GitHub copy" is never destructive. One slot; each new
// archive replaces the previous one.

const ARCHIVE_KEY = 'pc-pre-sync-archive';

export interface PreSyncArchiveMeta {
  savedAt: string;
  reason: string;
  deviceName?: string;
}

export async function savePreSyncArchive(meta: PreSyncArchiveMeta, backupText: string): Promise<void> {
  await idb.kv.put({ key: ARCHIVE_KEY, value: JSON.stringify({ meta, backupText }) });
}

export async function loadPreSyncArchiveMeta(): Promise<PreSyncArchiveMeta | null> {
  const row = await idb.kv.get(ARCHIVE_KEY);
  if (!row) return null;
  try {
    return (JSON.parse(row.value) as { meta: PreSyncArchiveMeta }).meta;
  } catch {
    return null;
  }
}

export async function loadPreSyncArchive(): Promise<string | null> {
  const row = await idb.kv.get(ARCHIVE_KEY);
  if (!row) return null;
  try {
    return (JSON.parse(row.value) as { backupText: string }).backupText;
  } catch {
    return null;
  }
}
