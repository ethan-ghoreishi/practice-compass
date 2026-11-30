import { decideSync, hashState, sha256Hex, type SyncDirection } from '../domain';

// ---------------------------------------------------------------------------
// Transport-agnostic sync engine. All I/O goes through injected ports so the
// whole protocol — first sync, push, pull, conflicts, races, partial
// failures, legacy migration — is unit-testable without GitHub.
//
// Remote layout (format 2, one git commit per snapshot — atomic by
// construction: blobs → tree → commit → fast-forward ref update; a ref that
// moved in between is a race, surfaced as a conflict):
//   manifest.json — { formatVersion, hash, rev, deviceName, savedAt,
//                     attachments: [{ id, ownerId, name, mime, size, blobSha }] }
//   state.json    — the full backup JSON without file payloads
//   files/{id}    — raw attachment bytes (git blobs, reused only for the same bytes)
//
// Legacy remotes (format 1: contents-API state.json + files/{id} JSON
// entries, no manifest) remain readable; the first new push simply commits
// the new format on top — the old snapshot stays in git history, nothing is
// lost.
// ---------------------------------------------------------------------------

export interface SnapshotFile {
  id: string;
  ownerId: string;
  name: string;
  mime: string;
  /** base64 payload */
  data: string;
}

export interface LocalSnapshot {
  /** Backup JSON text WITHOUT file payloads (files: []). */
  stateText: string;
  files: SnapshotFile[];
  /** Content hash of the data state (domain/canonical). */
  hash: string;
  rev: number;
  deviceName: string;
  /** Described files this device holds no contents for: such a snapshot is never published as complete. */
  missing?: string[];
}

export interface ManifestAttachment {
  id: string;
  ownerId: string;
  name: string;
  mime: string;
  size: number;
  blobSha: string;
}

export interface RemoteManifest {
  formatVersion: 2;
  hash: string;
  rev: number;
  deviceName?: string;
  savedAt: string;
  attachments: ManifestAttachment[];
  /** A losing copy archived without some files it describes (no contents on that device). */
  missing?: string[];
}

export interface TreeEntry {
  path: string;
  sha: string;
}

export interface RemotePort {
  /** Head commit sha of the data branch, or null when the repo/branch is empty. */
  getHead(): Promise<string | null>;
  /**
   * Ensure the repo has at least one commit and return its head sha. The Git
   * Data endpoints (blobs/trees/commits) refuse to run in a brand-new empty
   * repository ("Git Repository is empty", 409), so the first snapshot must be
   * preceded by a commit made through the Contents API. Idempotent: returns
   * the existing head when the repo is already initialized, and tolerates a
   * concurrent device having initialized it first.
   */
  initialize(): Promise<string>;
  /** Text content of a path at a commit; null when the path doesn't exist. */
  readText(path: string, ref: string): Promise<string | null>;
  /** Directory listing at a commit (legacy format only); [] when missing. */
  listDir(path: string, ref: string): Promise<{ name: string }[]>;
  /** Raw base64 of a git blob. */
  readBlobBase64(sha: string): Promise<string>;
  /** Upload a blob (base64); returns its sha. */
  createBlobBase64(b64: string): Promise<string>;
  /** Upload a text blob; returns its sha. */
  createTextBlob(text: string): Promise<string>;
  /** Create a FULL tree (no base — deletions are implicit); returns tree sha. */
  createTree(entries: TreeEntry[]): Promise<string>;
  createCommit(message: string, treeSha: string, parents: string[]): Promise<string>;
  /**
   * Move the branch to `sha`. `expectedParent` is the head we based our
   * commit on (null = branch must not exist yet). Non-fast-forward → 'race'.
   */
  advanceHead(sha: string, expectedParent: string | null): Promise<'ok' | 'race'>;
  /** Create a side branch (conflict archive); never moves main. */
  createArchiveBranch(name: string, sha: string): Promise<void>;
}

export interface LocalPort {
  buildSnapshot(): Promise<LocalSnapshot>;
  current(snapshot: LocalSnapshot): Promise<boolean>;
  /** Replace ALL local data with the given snapshot. */
  applySnapshot(stateText: string, files: SnapshotFile[], rev: number): Promise<void>;
  /** Preserve the current local copy where the user can restore it. */
  archivePreSync(reason: string, snapshot: LocalSnapshot): Promise<void>;
}

export interface SyncBook {
  lastSyncedHash: string | null;
  lastRemoteCommit: string | null;
  lastSyncAt: string | null;
  /** The agreed snapshot's whole key (`snapshotKey`); absent in a book written before keys existed. */
  lastSyncedKey?: string | null;
}

export interface BookPort {
  load(): SyncBook;
  save(book: SyncBook): void;
}

export interface SyncPorts {
  remote: RemotePort;
  local: LocalPort;
  book: BookPort;
  now(): Date;
}

export interface RemoteSideMeta {
  hash: string;
  /** The snapshot's whole identity: records and every attachment's bytes (`snapshotKey`). */
  key: string;
  rev?: number;
  deviceName?: string;
  savedAt?: string;
  legacy: boolean;
}

/** What a conflict was shown against: resolving it acts only while both sides are still exactly these. */
export interface ComparedSides {
  localKey: string;
  remoteHead: string | null;
  base: string;
}

export type SyncOutcome =
  | { kind: 'in-sync' }
  | { kind: 'pushed'; direction: SyncDirection; commit: string }
  | { kind: 'pulled'; remote: RemoteSideMeta }
  | { kind: 'conflict'; reason: string; local: LocalSnapshot; remote: RemoteSideMeta | null; compared: ComparedSides }
  /** `rerun`: nothing went wrong — another window moved the agreed copy meanwhile, so compare again. */
  | { kind: 'error'; message: string; rerun?: true };

// ---- Remote snapshot reading ------------------------------------------------

async function readRemoteMeta(remote: RemotePort, head: string): Promise<RemoteSideMeta | null> {
  const manifestText = await remote.readText('manifest.json', head);
  if (manifestText) {
    const m = JSON.parse(manifestText) as RemoteManifest;
    return { hash: m.hash, key: await snapshotKey(m.hash, m.attachments), rev: m.rev, deviceName: m.deviceName, savedAt: m.savedAt, legacy: false };
  }
  // Legacy format: no manifest — derive the content hash from state.json, the bytes' ids from its files.
  const stateText = await remote.readText('state.json', head);
  if (!stateText) return null; // repo has commits but no snapshot
  const parsed = JSON.parse(stateText) as { data?: unknown; deviceName?: string; exportedAt?: string };
  const hash = await hashState(parsed.data ?? {});
  const meta: RemoteSideMeta = { hash, key: hash, deviceName: parsed.deviceName, savedAt: parsed.exportedAt, legacy: true };
  return { ...meta, key: await snapshotKey(hash, await blobIds(await readRemoteFiles(remote, head, meta))) };
}

async function readRemoteFiles(remote: RemotePort, head: string, meta: RemoteSideMeta): Promise<SnapshotFile[]> {
  if (!meta.legacy) {
    const manifest = JSON.parse((await remote.readText('manifest.json', head))!) as RemoteManifest;
    return Promise.all(
      manifest.attachments.map(async (a) => ({
        id: a.id,
        ownerId: a.ownerId,
        name: a.name,
        mime: a.mime,
        data: await remote.readBlobBase64(a.blobSha),
      })),
    );
  }
  // Legacy: files/{id} are JSON-wrapped entries.
  const entries = await remote.listDir('files', head);
  const files: SnapshotFile[] = [];
  for (const e of entries) {
    const text = await remote.readText(`files/${e.name}`, head);
    if (text) files.push(JSON.parse(text) as SnapshotFile);
  }
  return files;
}

// ---- Attachment content identity --------------------------------------------
//
// An attachment id names a record, not its bytes: a full import can install
// different bytes under an id and metadata this device or the remote already
// holds. Identity is therefore the bytes' own Git blob id — the same SHA-1
// over `blob <length>\0<bytes>` GitHub returns for the uploaded blob — so a
// prior upload is reused only when it IS these bytes, and two copies whose
// records agree are in sync only when their files do too.

/** The Git blob id of a base64 payload, computed locally. */
export async function gitBlobSha(base64: string): Promise<string> {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const header = new TextEncoder().encode(`blob ${bytes.length}\0`);
  const buf = new Uint8Array(header.length + bytes.length);
  buf.set(header);
  buf.set(bytes, header.length);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', buf));
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The manifest's attachment entries for a snapshot: a blob already on the remote is reused only when its id is these bytes' id. */
async function attachmentEntries(remote: RemotePort, files: SnapshotFile[], base: string | null): Promise<ManifestAttachment[]> {
  const known = new Set<string>();
  if (base) {
    const prevText = await remote.readText('manifest.json', base);
    if (prevText) for (const a of (JSON.parse(prevText) as RemoteManifest).attachments) known.add(a.blobSha);
  }
  const out: ManifestAttachment[] = [];
  for (const f of files) {
    const sha = await gitBlobSha(f.data);
    const blobSha = known.has(sha) ? sha : await remote.createBlobBase64(f.data);
    // A remote that answers with another id for these bytes has not stored them.
    if (blobSha !== sha) throw new Error(`The GitHub copy of "${f.name}" does not match this device's file — nothing was published.`);
    out.push({ id: f.id, ownerId: f.ownerId, name: f.name, mime: f.mime, size: Math.floor((f.data.length * 3) / 4), blobSha });
  }
  return out;
}

const blobIds = (files: SnapshotFile[]) => Promise.all(files.map(async (f) => ({ id: f.id, blobSha: await gitBlobSha(f.data) })));

/**
 * A snapshot's whole identity for the three-way decision: its records' hash
 * and, for every attachment, the Git blob id of its bytes. Records can match
 * exactly while a file under one id differs, so neither side may win on the
 * records alone. With no attachments it IS the records' hash, so a book or a
 * remote from before attachments counted reads exactly as it did.
 */
export async function snapshotKey(hash: string, files: { id: string; blobSha: string }[]): Promise<string> {
  if (files.length === 0) return hash;
  return sha256Hex(`${hash}\n${files.map((f) => `${f.id} ${f.blobSha}`).sort().join('\n')}`);
}

/**
 * The copy both sides last agreed on: the key the book recorded with it. A
 * book written before keys existed holds only the records' hash — the key
 * whenever there were no attachments — so its agreed commit is read once for
 * the key; failing that it matches neither side, and a difference is asked.
 */
async function baseKey(remote: RemotePort, book: SyncBook, sides: string[]): Promise<string | null> {
  if (book.lastSyncedKey) return book.lastSyncedKey;
  if (!book.lastSyncedHash || sides.includes(book.lastSyncedHash) || !book.lastRemoteCommit) return book.lastSyncedHash;
  try {
    return (await readRemoteMeta(remote, book.lastRemoteCommit))?.key ?? book.lastSyncedHash;
  } catch {
    return book.lastSyncedHash;
  }
}

/** A snapshot naming files this device holds no contents for is never published as complete. */
function incomplete(local: LocalSnapshot): SyncOutcome | null {
  const missing = local.missing ?? [];
  if (missing.length === 0) return null;
  return {
    kind: 'error',
    message: `This device describes ${missing.length} file${missing.length === 1 ? '' : 's'} it holds no contents for (${missing.join(', ')}) — nothing was published. Import a backup that carries ${missing.length === 1 ? 'it' : 'them'}, or remove ${missing.length === 1 ? 'it' : 'them'}.`,
  };
}

// ---- Publication (atomic) ---------------------------------------------------

async function publish(
  ports: SyncPorts,
  snapshot: LocalSnapshot,
  parent: string | null,
  message: string,
  moved: () => boolean,
): Promise<'race' | 'moved' | string> {
  const { remote } = ports;

  // A brand-new empty repo has no commit, and git-data endpoints refuse to run
  // there. Bootstrap it through the Contents API first; the returned commit
  // becomes the parent, so the snapshot still lands as one atomic commit on a
  // real history (nothing partial: if bootstrap fails, we throw before writing
  // any blob). A first push was decided against an EMPTY remote: a head that
  // already holds another device's snapshot is a race, never a parent to build on.
  const base = parent ?? (await remote.initialize());
  if (parent === null && (await readRemoteMeta(remote, base))) return 'race';

  const attachments = await attachmentEntries(remote, snapshot.files, base);

  const manifest: RemoteManifest = {
    formatVersion: 2,
    hash: snapshot.hash,
    rev: snapshot.rev,
    deviceName: snapshot.deviceName || undefined,
    savedAt: ports.now().toISOString(),
    attachments,
  };

  const entries: TreeEntry[] = [
    { path: 'manifest.json', sha: await remote.createTextBlob(JSON.stringify(manifest, null, 2)) },
    { path: 'state.json', sha: await remote.createTextBlob(snapshot.stateText) },
    ...attachments.map((a) => ({ path: `files/${a.id}`, sha: a.blobSha })),
  ];

  const tree = await remote.createTree(entries);
  const commit = await remote.createCommit(message, tree, base ? [base] : []);
  if (!(await ports.local.current(snapshot)) || moved()) return 'moved';
  const result = await remote.advanceHead(commit, base);
  return result === 'race' ? 'race' : commit;
}

// ---- Orchestration ----------------------------------------------------------

/**
 * The book this decision was made against, read BEFORE the local copy: the
 * agreed base may never be newer than the copy compared with it (another
 * window of this device syncing in between would otherwise make a stale copy
 * look like the only side that changed). Every write of the decision checks
 * the book is still that one; if another window moved it, nothing is saved.
 */
const agreed = (b: SyncBook) => JSON.stringify([b.lastSyncedKey ?? b.lastSyncedHash, b.lastRemoteCommit]);

function bookGuard(ports: SyncPorts): { book: SyncBook; moved: () => boolean } {
  const book = ports.book.load();
  // Only what the decision reads: an in-sync run elsewhere rewrites the time and moves nothing.
  const seen = agreed(book);
  return { book, moved: () => agreed(ports.book.load()) !== seen };
}

const MOVED: SyncOutcome = { kind: 'error', message: 'A copy changed during sync. Comparing again.', rerun: true };

async function bookSnapshot(ports: SyncPorts, head: string | null, key: string, moved: () => boolean, result: SyncOutcome): Promise<SyncOutcome> {
  if (await ports.remote.getHead() !== head || moved()) return MOVED;
  ports.book.save({ lastSyncedHash: key, lastSyncedKey: key, lastRemoteCommit: head, lastSyncAt: ports.now().toISOString() });
  return result;
}

async function pullSnapshot(ports: SyncPorts, local: LocalSnapshot, head: string, meta: RemoteSideMeta, moved: () => boolean, reason: string): Promise<SyncOutcome> {
  const files = await readRemoteFiles(ports.remote, head, meta);
  const stateText = (await ports.remote.readText('state.json', head))!;
  if (moved() || await ports.remote.getHead() !== head) return MOVED;
  await ports.local.archivePreSync(reason, local);
  if (await ports.remote.getHead() !== head || moved()) return MOVED;
  await ports.local.applySnapshot(stateText, files, local.rev);
  return bookSnapshot(ports, head, meta.key, moved, { kind: 'pulled', remote: meta });
}

export async function runSync(ports: SyncPorts): Promise<SyncOutcome> {
  try {
    const { book, moved } = bookGuard(ports);
    const local = await ports.local.buildSnapshot();
    const head = await ports.remote.getHead();
    const remoteMeta = head ? await readRemoteMeta(ports.remote, head) : null;
    // Both sides — and the copy they last agreed on — are compared as WHOLE
    // snapshots: records and every attachment's bytes. A bytes-only change on
    // one side flows like any change; on both sides (or beside a records
    // change on the other) it is a conflict, never a silent win.
    const localKey = await snapshotKey(local.hash, await blobIds(local.files));

    const decision = decideSync({
      localHash: localKey,
      remoteHash: remoteMeta ? remoteMeta.key : null,
      lastSyncedHash: await baseKey(ports.remote, book, remoteMeta ? [localKey, remoteMeta.key] : [localKey]),
    });

    switch (decision.direction) {
      case 'in-sync': {
        // Two copies lacking the same file agree, but neither is complete: never "in sync", never booked.
        const refused = incomplete(local);
        if (refused) return refused;
        if (moved()) return MOVED;
        if (!(await ports.local.current(local))) return MOVED;
        return await bookSnapshot(ports, head, localKey, moved, { kind: 'in-sync' });
      }
      case 'first-push':
      case 'push': {
        const refused = incomplete(local);
        if (refused) return refused;
        if (moved()) return MOVED;
        const message = `sync r${local.rev} from ${local.deviceName || 'unnamed device'}`;
        const result = await publish(ports, local, head, message, moved);
        if (result === 'moved') return MOVED;
        if (result === 'race') return raced(ports, local, localKey, 'The GitHub copy changed while syncing — check and choose again.');
        return await bookSnapshot(ports, result, localKey, moved, { kind: 'pushed', direction: decision.direction, commit: result });
      }
      case 'pull': {
        return await pullSnapshot(ports, local, head!, remoteMeta!, moved, 'before pulling the GitHub copy');
      }
      case 'conflict': {
        return { kind: 'conflict', reason: decision.reason, local, remote: remoteMeta, compared: { localKey, remoteHead: head, base: agreed(book) } };
      }
    }
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : 'Sync failed.' };
  }
}

/**
 * Explicit conflict resolution. NEVER destructive:
 * - keep 'local'  → the GitHub copy becomes the parent commit of ours, so it
 *   stays recoverable in git history.
 * - keep 'remote' → the local copy is archived to an in-app restore slot AND
 *   pushed to an `archive/…` branch on GitHub before anything is replaced.
 *
 * The choice was made between two copies the owner was SHOWN (`compared`): if
 * either has moved since — practice saved here, another device or window
 * published — nothing is written and the conflict is shown again as it is now.
 */
export async function resolveSyncConflict(ports: SyncPorts, keep: 'local' | 'remote', compared: ComparedSides): Promise<SyncOutcome> {
  try {
    const { book, moved } = bookGuard(ports);
    const local = await ports.local.buildSnapshot();
    const head = await ports.remote.getHead();
    const localKey = await snapshotKey(local.hash, await blobIds(local.files));
    if (agreed(book) !== compared.base || localKey !== compared.localKey || head !== compared.remoteHead) {
      return raced(ports, local, localKey, 'A copy changed after you chose — check them again and choose.');
    }
    if (moved()) return MOVED;

    if (keep === 'local') {
      const refused = incomplete(local);
      if (refused) return refused;
      const message = `sync r${local.rev} from ${local.deviceName || 'unnamed device'} (conflict: kept this device)`;
      const result = await publish(ports, local, head, message, moved);
      if (result === 'moved') return MOVED;
      if (result === 'race') return raced(ports, local, localKey, 'The GitHub copy changed again while resolving — check and choose again.');
      return await bookSnapshot(ports, result, localKey, moved, { kind: 'pushed', direction: 'push', commit: result });
    }

    // keep === 'remote'
    if (!head) return { kind: 'error', message: 'There is no GitHub copy to take.' };
    const remoteMeta = await readRemoteMeta(ports.remote, head);
    if (!remoteMeta) return { kind: 'error', message: 'The GitHub copy could not be read.' };

    // Archive the local copy remotely (side branch — main never moves) and
    // locally (restore slot) BEFORE replacing anything. If archiving fails,
    // resolution aborts and local data is untouched.
    const stamp = ports.now().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const device = (local.deviceName || 'device').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const archiveMessage = `archive r${local.rev} from ${local.deviceName || 'unnamed device'} (conflict: took GitHub copy)`;
    // Built with main's head as parent so history stays connected.
    if ((await publishToArchive(ports, local, head, archiveMessage, `archive/${device}-${stamp}`)) !== 'ok') {
      return { kind: 'error', message: 'Could not archive the local copy — nothing was replaced.' };
    }

    return await pullSnapshot(ports, local, head, remoteMeta, moved, 'before taking the GitHub copy');
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : 'Sync failed.' };
  }
}

/** A conflict shown again against the two copies as they are NOW. */
async function raced(ports: SyncPorts, local: LocalSnapshot, localKey: string, reason: string): Promise<SyncOutcome> {
  const head = await ports.remote.getHead();
  return { kind: 'conflict', reason, local, remote: head ? await readRemoteMeta(ports.remote, head) : null, compared: { localKey, remoteHead: head, base: agreed(ports.book.load()) } };
}

async function publishToArchive(
  ports: SyncPorts,
  snapshot: LocalSnapshot,
  parent: string,
  message: string,
  branch: string,
): Promise<'ok' | 'failed'> {
  try {
    const { remote } = ports;
    const attachments = await attachmentEntries(remote, snapshot.files, parent);
    const manifest: RemoteManifest = {
      formatVersion: 2,
      hash: snapshot.hash,
      rev: snapshot.rev,
      deviceName: snapshot.deviceName || undefined,
      savedAt: ports.now().toISOString(),
      attachments,
      // The losing copy says what it could not carry, never passes for complete.
      ...(snapshot.missing?.length ? { missing: snapshot.missing } : {}),
    };
    const entries: TreeEntry[] = [
      { path: 'manifest.json', sha: await remote.createTextBlob(JSON.stringify(manifest, null, 2)) },
      { path: 'state.json', sha: await remote.createTextBlob(snapshot.stateText) },
      ...attachments.map((a) => ({ path: `files/${a.id}`, sha: a.blobSha })),
    ];
    const tree = await remote.createTree(entries);
    const commit = await remote.createCommit(message, tree, [parent]);
    await remote.createArchiveBranch(branch, commit);
    return 'ok';
  } catch {
    return 'failed';
  }
}
