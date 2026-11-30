import Dexie, { type Table, type Transaction } from 'dexie';
import { validateDB, validateUnfinishedText, validateUnfinishedRun, type AttachmentMeta } from '../domain';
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
  deviceState!: Table<KV, string>;
  deviceFiles!: Table<AttachmentBlob, string>;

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
    // Old windows write without a marker. Their transactions must fail even
    // when Dexie reopens the upgraded database after a versionchange.
    this.version(3)
      .stores({ kv: null, attachments: null, deviceState: 'key', deviceFiles: 'id, ownerId' })
      .upgrade((tx) => {
        // Dexie just created the two empty destinations. Rename the originals
        // in this versionchange transaction without copying any file bytes.
        for (const [oldName, newName] of [['kv', 'deviceState'], ['attachments', 'deviceFiles']]) {
          tx.idbtrans.db.deleteObjectStore(newName);
          tx.idbtrans.objectStore(oldName).name = newName;
        }
      });
    // Dexie can recreate missing tables when old code reopens. Keep its table
    // names occupied; its records have no "retiredKey" and cannot be saved.
    const refuseOlderBuild = (tx: Transaction) => tx.table('kv').put({
      retiredKey: 'practice-compass', value: JSON.stringify({ version: 18, state: { db: { schemaVersion: 18 } } }),
    });
    this.version(4).stores({ kv: 'retiredKey', attachments: 'retiredKey, ownerId' }).upgrade(refuseOlderBuild);
    this.on('populate', refuseOlderBuild);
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

//
// A replacement is not the only way another window moves storage on: B
// persisting an unfinished block (or any edit) writes a whole envelope that
// this window's memory does not hold, and this window writing ITS envelope — or
// installing a snapshot decided against its own copy — would erase B's
// acknowledged work. So every envelope write also stamps a WRITER marker (this
// window's id and a count) in its own transaction, and every checked write
// proceeds only while storage holds the marker this window last read or one it
// wrote itself. A write that would change nothing is never made, so merely
// opening or browsing a second window moves no marker.

const GENERATION_KEY = 'practice-compass:generation';
const WRITER_KEY = 'practice-compass:writer';
/** The generation this window's state belongs to; null until hydration has read it. */
let generation: number | null = null;
const windowId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
let writes = 0;
/** The writer marker storage held when this window read its state. */
let seenWriter: string | null = null;
/** The envelope this window knows storage holds (read, or written and landed). */
let landed: string | null = null;
let inFlight = 0;
let stale = false;
const staleListeners = new Set<() => void>();
// Other windows of this origin hear the moment a write lands, so a window that
// fell behind says so before anyone practises in it — not at its first save.
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('practice-compass-writes');

/** Refused because another window changed storage after this one loaded. */
export class StaleWindowError extends Error {
  constructor() {
    super('Another window changed this app’s data after this one opened — reload this window. Nothing from it was saved.');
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
  return Number((await idb.deviceState.get(GENERATION_KEY))?.value ?? 0) || 0;
}

const ownsWriter = (w: string | null) => w === seenWriter || (w !== null && w.startsWith(`${windowId}:`));
const nextWriter = () => `${windowId}:${++writes}`;

function markStale(): void {
  if (stale) return;
  stale = true;
  for (const fn of staleListeners) fn();
}

/**
 * The checked write: the checks and the write itself are BOTH issued now, in
 * one transaction — the write is queued exactly when the app made it, never
 * later — and a failed check rejects, which aborts the transaction and rolls
 * the write back.
 */
function checkedWrite(tables: Parameters<typeof idb.transaction>[1][], captured: number | null, write: () => Promise<unknown>): Promise<void> {
  return idb.transaction('rw', [idb.deviceState, ...tables.filter((t) => t !== idb.deviceState)], () => Promise.all([assertCurrent(captured), write()])).then(() => undefined);
}

/**
 * Inside a transaction: refuse when storage moved past what this window
 * holds — another window wrote (the writer marker is neither the one this
 * window read nor its own), or a generation this window never installed. A
 * write this window serialised BEFORE its own install committed is merely
 * superseded (the install replaced that state in memory too), never stale.
 */
async function assertCurrent(captured: number | null): Promise<void> {
  if (captured === null) return;
  const [g, w] = await Promise.all([readGeneration(), idb.deviceState.get(WRITER_KEY)]);
  const otherWrote = !ownsWriter(w?.value ?? null);
  if (g === captured && !otherWrote) return;
  if (otherWrote || g !== generation) markStale();
  throw new StaleWindowError();
}

/** Has another window changed storage under this one? Read-only; marks this window stale when so. */
export function probeCurrent(): Promise<void> {
  return idb.transaction('r', idb.deviceState, () => assertCurrent(generation));
}
channel?.addEventListener('message', () => void probeCurrent().catch(() => undefined));

/**
 * Zustand storage backed by IndexedDB. On first read it transparently migrates
 * any existing localStorage data across, so returning users keep everything.
 */
export const idbStorage: StateStorage = {
  getItem: async (name) => {
    const [rec, gen, writer] = await idb.transaction('r', idb.deviceState, async () => [await idb.deviceState.get(name), await readGeneration(), await idb.deviceState.get(WRITER_KEY)] as const);
    if (name === PERSIST_KEY) {
      generation = gen;
      seenWriter = writer?.value ?? null;
      landed = rec?.value ?? null;
    }
    if (rec) return rec.value;

    // One-time migration from the old localStorage-backed store — a WRITE
    // like any other: in one transaction it adopts whatever another window
    // saved since the read above, and only into a still-empty store copies the
    // old envelope, stamping this window's writer marker beside it.
    let ls: string | null = null;
    try {
      ls = typeof localStorage !== 'undefined' ? localStorage.getItem(name) : null;
    } catch {
      /* ignore access errors */
    }
    if (ls != null) {
      const legacy = ls;
      const marker = name === PERSIST_KEY ? nextWriter() : null;
      const restored = await idb.transaction('rw', idb.deviceState, async () => {
        const [now, gen, writer] = [await idb.deviceState.get(name), await readGeneration(), await idb.deviceState.get(WRITER_KEY)];
        if (now) return { value: now.value, gen, writer: writer?.value ?? null };
        if (name === PERSIST_KEY) {
          const { state } = JSON.parse(legacy);
          validateDB(state?.db);
          const refusal = validateUnfinishedText(state.active) || validateUnfinishedRun(state);
          if (refusal) throw new Error(refusal);
        }
        await idb.deviceState.put({ key: name, value: legacy });
        if (marker) await idb.deviceState.put({ key: WRITER_KEY, value: marker });
        return { value: legacy, gen, writer: marker };
      });
      if (name === PERSIST_KEY) {
        generation = restored.gen;
        seenWriter = restored.writer;
        landed = restored.value;
      }
      return restored.value;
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
    // A write that would change nothing on disk is not made — it would only
    // move the writer marker and make every other window stale for nothing —
    // but its acknowledgement is still a real read of what storage holds.
    if (name === PERSIST_KEY && inFlight === 0 && value === landed) {
      pendingWrite = probeCurrent();
      await pendingWrite.catch(() => undefined);
      return;
    }
    const marker = name === PERSIST_KEY ? nextWriter() : null;
    inFlight++;
    const write = checkedWrite([idb.deviceState], captured, () =>
      Promise.all([idb.deviceState.put({ key: name, value }), marker ? idb.deviceState.put({ key: WRITER_KEY, value: marker }) : null]),
    ).then(() => {
      if (name === PERSIST_KEY) landed = value;
      channel?.postMessage('landed');
    });
    void write.then(
      () => inFlight--,
      () => inFlight--,
    );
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
  // Unreached today (nothing calls `persist.clearStorage`), and checked like every other write if it ever is.
  removeItem: (name) => checkedWrite([idb.deviceState], name === PERSIST_KEY ? generation : null, () => idb.deviceState.delete(name)),
};

// --- Attachment blob helpers -----------------------------------------------

/** A blob write or deletion, refused once another window has replaced storage under this one. */
function blobWrite(work: () => Promise<unknown>): Promise<void> {
  return checkedWrite([idb.deviceState, idb.deviceFiles], generation, work);
}

export async function putBlob(id: string, ownerId: string, blob: Blob): Promise<void> {
  await blobWrite(() => idb.deviceFiles.put({ id, ownerId, blob }));
}

export async function getBlob(id: string): Promise<Blob | undefined> {
  return (await idb.deviceFiles.get(id))?.blob;
}

export async function deleteBlob(id: string): Promise<void> {
  await blobWrite(() => idb.deviceFiles.delete(id));
}

export async function deleteBlobsForOwner(ownerId: string): Promise<void> {
  await blobWrite(() => idb.deviceFiles.where('ownerId').equals(ownerId).delete());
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
 * refuse when another window changed storage after this one loaded (its
 * acknowledged work — an unfinished block, an edit — is in no copy this
 * window decided from); for a state-only file, refuse unless every attachment
 * it describes has bytes here of its recorded size; replace the
 * bytes (`blobs`, when given — absent leaves them; `[]` is deliberate
 * erasure); move the generation; run `lastCheck` (practice or an edit since
 * the decision refuses the whole install); and write `envelope()`, the
 * persisted state exactly as the store will hold it. Only once that commits
 * does `onCommitted` install it in memory. A refusal, an abort or a full disk
 * leaves every byte as it was, and a process closed after the commit reopens
 * on the new copy.
 */
export async function installSnapshot(args: {
  blobs: AttachmentBlob[] | null;
  requireHeld: AttachmentMeta[];
  lastCheck: () => string | null;
  envelope: () => string;
  onCommitted: () => void;
}): Promise<{ ok: true } | { ok: false; kind: InstallFailure; error: string }> {
  if (installing) return { ok: false, kind: 'busy', error: 'Another copy is being installed right now — try again when it finishes. Nothing was changed.' };
  installing = true;
  const captured = generation;
  let next = 0;
  let envelope: string | null = null;
  try {
    await idb.transaction('rw', idb.deviceState, idb.deviceFiles, async () => {
      try {
        await assertCurrent(captured);
      } catch (e) {
        throw new InstallRefusal('stale', (e as Error).message);
      }
      if (args.requireHeld.length > 0) {
        // Blob handles only — their size is known without reading a byte.
        const rows = await idb.deviceFiles.where(':id').anyOf(args.requireHeld.map((a) => a.id)).toArray();
        const held = new Map(rows.map((r) => [r.id, r]));
        const absent = args.requireHeld.find((a) => !held.has(a.id));
        if (absent) {
          throw new InstallRefusal(
            'missing',
            `That file describes an attachment ("${absent.name || absent.id}") whose contents are not in it and not on this device — import the full backup that carries the file. Nothing was changed.`,
          );
        }
        // An id names a record, never its bytes: bytes of another size are not this record's file.
        const envelope = await idb.deviceState.get(PERSIST_KEY);
        const local: AttachmentMeta[] = envelope ? JSON.parse(envelope.value).state.db.attachments ?? [] : [];
        const owners = new Map(local.map((a) => [a.id, a]));
        const unlike = args.requireHeld.find((a) => {
          const owner = owners.get(a.id);
          return held.get(a.id)!.blob.size !== a.size || owner?.ownerType !== a.ownerType ||
            owner.ownerId !== a.ownerId || owner.name !== a.name || owner.mime !== a.mime;
        });
        if (unlike) {
          throw new InstallRefusal(
            'missing',
            `That file describes an attachment ("${unlike.name || unlike.id}") whose contents on this device do not match its record — import the full backup that carries the file. Nothing was changed.`,
          );
        }
      }
      if (args.blobs) {
        await idb.deviceFiles.clear();
        if (args.blobs.length > 0) await idb.deviceFiles.bulkPut(args.blobs);
      }
      next = (await readGeneration()) + 1;
      await idb.deviceState.put({ key: GENERATION_KEY, value: String(next) });
      const refusal = args.lastCheck();
      if (refusal) throw new InstallRefusal('refused', refusal);
      committing = true;
      envelope = args.envelope();
      await idb.deviceState.put({ key: PERSIST_KEY, value: envelope });
      await idb.deviceState.put({ key: WRITER_KEY, value: nextWriter() });
    });
    generation = next;
    landed = envelope;
    channel?.postMessage('landed');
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

/**
 * ONE copy of what storage holds — the persisted envelope and every
 * attachment row, read in one transaction, so records and bytes are from the
 * same moment — refused when another window changed storage under this one
 * (its records could name bytes this window's never did).
 */
export async function readDurableCopy(): Promise<{ envelope: string | null; blobs: AttachmentBlob[] }> {
  return idb.transaction('r', idb.deviceState, idb.deviceFiles, async () => {
    await assertCurrent(generation);
    return { envelope: (await idb.deviceState.get(PERSIST_KEY))?.value ?? null, blobs: await idb.deviceFiles.toArray() };
  });
}

/**
 * Which attachment blobs this device actually holds — ids only, no bytes read.
 * Answering "are these files here?" must not load every file into memory to do
 * it, which is what `allBlobs()` above would cost for the same question.
 */
export async function heldBlobIds(): Promise<Set<string>> {
  return new Set((await idb.deviceFiles.toCollection().primaryKeys()) as string[]);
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
  /** Described files the archived copy could not carry (no contents on this device). */
  missing?: string[];
}

export async function savePreSyncArchive(meta: PreSyncArchiveMeta, backupText: string, expectedRev: number): Promise<void> {
  const captured = generation;
  await idb.transaction('rw', idb.deviceState, async () => {
    await assertCurrent(captured);
    const row = await idb.deviceState.get(PERSIST_KEY);
    if ((row ? JSON.parse(row.value).state.rev ?? 0 : 0) !== expectedRev) throw new Error('Practice changed while saving the pre-sync archive. Compare the copies again.');
    await idb.deviceState.put({ key: ARCHIVE_KEY, value: JSON.stringify({ meta, backupText }) });
  });
}

export async function readPreSyncArchive(): Promise<{ meta: PreSyncArchiveMeta; backupText: string } | null> {
  const row = await idb.deviceState.get(ARCHIVE_KEY);
  if (!row) return null;
  try {
    return JSON.parse(row.value);
  } catch {
    return null;
  }
}
