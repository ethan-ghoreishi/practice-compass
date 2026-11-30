import { beforeEach, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { hashState } from '../domain';
import {
  resolveSyncConflict,
  runSync,
  type LocalSnapshot,
  type RemotePort,
  type SnapshotFile,
  type SyncBook,
  type SyncOutcome,
  type SyncPorts,
} from './syncEngine';

// ---------------------------------------------------------------------------
// In-memory fake of the Git Data API with real git semantics: content-
// addressed objects, full trees, parent chains, fast-forward-only ref
// updates, and injectable failures. Lets us test the whole protocol.
// ---------------------------------------------------------------------------

interface FakeCommit {
  tree: Map<string, string>; // path → blob key
  parents: string[];
  message: string;
}

class FakeGit implements RemotePort {
  blobs = new Map<string, string>(); // sha → base64
  trees = new Map<string, Map<string, string>>();
  commits = new Map<string, FakeCommit>();
  refs = new Map<string, string>(); // branch → sha
  failNextCreateBlob = 0;
  /** Every createBlob call, including ones whose bytes were already stored. */
  uploads = 0;
  raceOnAdvance = false;
  // Empty-repo modelling: git-data endpoints refuse to run before any commit.
  repoInitialized = false;
  initializeCalls = 0;
  failInitialize = false;
  /** If set, initialize() finds this head already present (concurrent device). */
  initializeRaceHead: string | null = null;
  private seq = 0;

  private sha(prefix: string) {
    return `${prefix}-${++this.seq}`;
  }

  private requireInitialized(op: string) {
    if (!this.repoInitialized) throw new Error(`GitHub 409 ${op}: Git Repository is empty.`);
  }

  async getHead() {
    return this.refs.get('main') ?? null;
  }

  async initialize() {
    this.initializeCalls += 1;
    const head = this.refs.get('main');
    if (head) {
      this.repoInitialized = true;
      return head;
    }
    if (this.failInitialize) throw new Error('GitHub 403 initializing repo: no permission.');
    if (this.initializeRaceHead) {
      // Another device bootstrapped between our getHead and our write.
      this.refs.set('main', this.initializeRaceHead);
      this.repoInitialized = true;
      return this.initializeRaceHead;
    }
    const sha = this.sha('bootstrap');
    this.commits.set(sha, { tree: new Map([['README.md', 'readme-blob']]), parents: [], message: 'init' });
    this.blobs.set('readme-blob', encodeB64('# data'));
    this.refs.set('main', sha);
    this.repoInitialized = true;
    return sha;
  }
  async readText(path: string, ref: string) {
    const commit = this.commits.get(ref);
    if (!commit) return null;
    const blobSha = commit.tree.get(path);
    if (!blobSha) return null;
    return decodeB64(this.blobs.get(blobSha)!);
  }
  async listDir(path: string, ref: string) {
    const commit = this.commits.get(ref);
    if (!commit) return [];
    const names: { name: string }[] = [];
    for (const p of commit.tree.keys()) {
      if (p.startsWith(`${path}/`)) names.push({ name: p.slice(path.length + 1) });
    }
    return names;
  }
  async readBlobBase64(sha: string) {
    const b = this.blobs.get(sha);
    if (b === undefined) throw new Error(`no blob ${sha}`);
    return b;
  }
  async createBlobBase64(b64: string) {
    this.requireInitialized('uploading blob');
    if (this.failNextCreateBlob > 0 && --this.failNextCreateBlob === 0) throw new Error('network died mid-upload');
    // Content-addressed, as Git is: the id IS the bytes' blob id.
    const bytes = Buffer.from(b64, 'base64');
    const sha = createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${bytes.length}\0`), bytes])).digest('hex');
    this.uploads += 1;
    this.blobs.set(sha, b64);
    return sha;
  }
  async createTextBlob(text: string) {
    return this.createBlobBase64(encodeB64(text));
  }
  async createTree(entries: { path: string; sha: string }[]) {
    this.requireInitialized('creating tree');
    const sha = this.sha('tree');
    this.trees.set(sha, new Map(entries.map((e) => [e.path, e.sha])));
    return sha;
  }
  async createCommit(message: string, treeSha: string, parents: string[]) {
    this.requireInitialized('creating commit');
    const sha = this.sha('commit');
    this.commits.set(sha, { tree: this.trees.get(treeSha)!, parents, message });
    return sha;
  }
  async advanceHead(sha: string, expectedParent: string | null): Promise<'ok' | 'race'> {
    if (this.raceOnAdvance) return 'race';
    const current = this.refs.get('main') ?? null;
    if (current !== expectedParent) return 'race'; // fast-forward check
    this.refs.set('main', sha);
    return 'ok';
  }
  async createArchiveBranch(name: string, sha: string) {
    this.refs.set(name, sha);
  }
}

function encodeB64(text: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)));
}
function decodeB64(b64: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
}

// ---- Fake local device -------------------------------------------------------

interface Device {
  db: Record<string, unknown>;
  files: SnapshotFile[];
  rev: number;
  name: string;
  archived: string[]; // reasons, in order
  book: SyncBook;
}

function makeDevice(name: string): Device {
  return {
    db: { items: [{ id: 'i1', title: 'Darāmad' }], pathways: [{ id: 'p1' }] },
    files: [],
    rev: 1,
    name,
    archived: [],
    book: { lastSyncedHash: null, lastRemoteCommit: null, lastSyncAt: null },
  };
}

function portsFor(device: Device, git: FakeGit): SyncPorts {
  return {
    remote: git,
    local: {
      buildSnapshot: async (): Promise<LocalSnapshot> => ({
        stateText: JSON.stringify({ app: 'practice-compass', data: device.db, deviceName: device.name, files: [] }),
        files: device.files,
        hash: await hashState(device.db),
        rev: device.rev,
        deviceName: device.name,
      }),
      current: async (snapshot) => snapshot.rev === device.rev,
      applySnapshot: async (stateText, files) => {
        device.db = (JSON.parse(stateText) as { data: Record<string, unknown> }).data;
        device.files = files;
      },
      archivePreSync: async (reason) => {
        device.archived.push(reason);
      },
    },
    book: {
      load: () => ({ ...device.book }),
      save: (b) => {
        device.book = b;
      },
    },
    now: () => new Date('2026-07-11T12:00:00Z'),
  };
}

/** The two copies a conflict was shown against — what a resolution is bound to. */
function shown(out: SyncOutcome) {
  if (out.kind !== 'conflict') throw new Error(`expected a conflict, got ${out.kind}`);
  return out.compared;
}

function mutate(device: Device, patch: Record<string, unknown>) {
  device.db = { ...device.db, ...patch };
  device.rev += 1;
}

// -------------------------------------------------------------------------------

let git: FakeGit;
let mac: Device;
let phone: Device;

beforeEach(() => {
  git = new FakeGit();
  mac = makeDevice('MacBook');
  phone = makeDevice('iPhone');
});

describe('empty repository bootstrap', () => {
  it('first sync into a brand-new empty repo bootstraps it, then publishes atomically', async () => {
    // Sanity: the fake refuses git-data writes before initialization, like GitHub.
    await expect(git.createTextBlob('x')).rejects.toThrow(/Git Repository is empty/);

    const out = await runSync(portsFor(mac, git));
    expect(out.kind).toBe('pushed');
    expect(git.initializeCalls).toBe(1);

    const head = await git.getHead();
    const manifest = JSON.parse((await git.readText('manifest.json', head!))!);
    expect(manifest.hash).toBe(await hashState(mac.db));

    // The snapshot commit descends from the bootstrap commit — real history.
    const commit = git.commits.get(head!)!;
    expect(commit.parents).toHaveLength(1);
    expect(git.commits.get(commit.parents[0])!.message).toBe('init');
  });

  it('an already-initialized repo is not re-bootstrapped', async () => {
    await runSync(portsFor(mac, git)); // initializes + first snapshot
    const calls = git.initializeCalls;
    mutate(mac, { items: [{ id: 'i1', title: 'edit' }] });
    await runSync(portsFor(mac, git)); // normal push, head already exists
    // A push with an existing head never needs initialize().
    expect(git.initializeCalls).toBe(calls);
  });

  it('initialization failure surfaces a clear error and leaves NO partial snapshot', async () => {
    git.failInitialize = true;
    const out = await runSync(portsFor(mac, git));
    expect(out.kind).toBe('error');
    expect((out as { message: string }).message).toMatch(/no permission|initializing/i);
    // Nothing was written: still empty, no book progress.
    expect(await git.getHead()).toBeNull();
    expect(git.repoInitialized).toBe(false);
    expect(mac.book.lastSyncedHash).toBeNull();
  });

  it('a concurrent device initializing first is tolerated (idempotent), first snapshot still lands', async () => {
    git.initializeRaceHead = 'bootstrap-from-other-device';
    git.commits.set('bootstrap-from-other-device', { tree: new Map(), parents: [], message: 'init' });
    const out = await runSync(portsFor(mac, git));
    expect(out.kind).toBe('pushed');
    // Built on the other device's bootstrap, not a duplicate of our own.
    const head = await git.getHead();
    const commit = git.commits.get(head!)!;
    expect(commit.parents).toContain('bootstrap-from-other-device');
  });

  it('after bootstrap, a second device reads the snapshot and lands in-sync', async () => {
    await runSync(portsFor(mac, git)); // bootstrap + push
    const out = await runSync(portsFor(phone, git));
    expect(out.kind).toBe('in-sync');
    expect(git.initializeCalls).toBe(1); // phone never re-initializes
  });
});

describe('sync engine protocol', () => {
  it('first sync publishes an atomic snapshot (manifest + state + head)', async () => {
    const out = await runSync(portsFor(mac, git));
    expect(out.kind).toBe('pushed');
    const head = await git.getHead();
    expect(head).not.toBeNull();
    const manifest = JSON.parse((await git.readText('manifest.json', head!))!);
    expect(manifest.hash).toBe(await hashState(mac.db));
    expect(mac.book.lastSyncedHash).toBe(manifest.hash);
  });

  it('second device with identical data lands in-sync without writing', async () => {
    await runSync(portsFor(mac, git));
    const headBefore = await git.getHead();
    const out = await runSync(portsFor(phone, git));
    expect(out.kind).toBe('in-sync');
    expect(await git.getHead()).toBe(headBefore);
    expect(phone.book.lastSyncedHash).toBe(mac.book.lastSyncedHash);
  });

  it('pathway-only changes and deletions push correctly (content hash, not timestamps)', async () => {
    await runSync(portsFor(mac, git));
    mutate(mac, { pathways: [] }); // deletion of a pathway — no item touched
    const out = await runSync(portsFor(mac, git));
    expect(out.kind).toBe('pushed');
    const state = JSON.parse((await git.readText('state.json', (await git.getHead())!))!);
    expect(state.data.pathways).toEqual([]);
  });

  it('pull archives the current copy BEFORE replacing, then applies and books', async () => {
    await runSync(portsFor(mac, git));
    await runSync(portsFor(phone, git)); // phone in sync
    mutate(mac, { items: [{ id: 'i1', title: 'Darāmad (better fingering)' }] });
    await runSync(portsFor(mac, git));

    const out = await runSync(portsFor(phone, git));
    expect(out.kind).toBe('pulled');
    expect(phone.archived).toHaveLength(1);
    expect((phone.db.items as { title: string }[])[0].title).toBe('Darāmad (better fingering)');
    expect(phone.book.lastSyncedHash).toBe(await hashState(mac.db));
  });

  it('attachments upload once, transfer on pull, and deletions drop them from the snapshot', async () => {
    await runSync(portsFor(mac, git));
    await runSync(portsFor(phone, git)); // phone in sync before the file exists

    mac.files = [{ id: 'f1', ownerId: 'i1', name: 'score.pdf', mime: 'application/pdf', data: encodeB64('PDFBYTES') }];
    mutate(mac, { attachments: [{ id: 'f1' }] });
    await runSync(portsFor(mac, git));
    const blobsAfterFirst = git.blobs.size;

    // Unchanged attachment: pushing again must NOT re-upload its blob.
    mutate(mac, { items: [{ id: 'i1', title: 'renamed' }] });
    await runSync(portsFor(mac, git));
    // (+2 new text blobs for manifest/state, no new attachment blob)
    expect(git.blobs.size).toBe(blobsAfterFirst + 2);

    // Pull onto the phone: file arrives intact.
    await runSync(portsFor(phone, git));
    expect(phone.files).toHaveLength(1);
    expect(decodeB64(phone.files[0].data)).toBe('PDFBYTES');

    // Delete the attachment: next snapshot's tree no longer contains it.
    mutate(mac, { attachments: [] });
    mac.files = [];
    await runSync(portsFor(mac, git));
    expect(await git.readText('files/f1', (await git.getHead())!)).toBeNull();
  });

  it('both-changed is an explicit conflict — nothing written, nothing replaced', async () => {
    await runSync(portsFor(mac, git));
    await runSync(portsFor(phone, git));
    mutate(mac, { items: [{ id: 'i1', title: 'mac edit' }] });
    await runSync(portsFor(mac, git));
    mutate(phone, { items: [{ id: 'i1', title: 'phone edit' }] });

    const headBefore = await git.getHead();
    const out = await runSync(portsFor(phone, git));
    expect(out.kind).toBe('conflict');
    expect(await git.getHead()).toBe(headBefore);
    expect((phone.db.items as { title: string }[])[0].title).toBe('phone edit');
    expect(phone.archived).toHaveLength(0);
  });

  it('first sync on a device with different local data + existing remote asks, never guesses', async () => {
    await runSync(portsFor(mac, git));
    mutate(phone, { items: [{ id: 'iX', title: 'unrelated phone data' }] });
    const out = await runSync(portsFor(phone, git));
    expect(out.kind).toBe('conflict');
  });

  it('conflict → keep local: pushes WITH the remote head as parent, so the remote copy stays in history', async () => {
    await runSync(portsFor(mac, git));
    await runSync(portsFor(phone, git));
    mutate(mac, { items: [{ id: 'i1', title: 'mac edit' }] });
    await runSync(portsFor(mac, git));
    const remoteHeadBefore = await git.getHead();
    mutate(phone, { items: [{ id: 'i1', title: 'phone edit' }] });

    const out = await resolveSyncConflict(portsFor(phone, git), 'local', shown(await runSync(portsFor(phone, git))));
    expect(out.kind).toBe('pushed');
    const head = await git.getHead();
    expect(git.commits.get(head!)!.parents).toContain(remoteHeadBefore);
    // Remote (mac) copy recoverable from the parent commit:
    const oldState = JSON.parse((await git.readText('state.json', remoteHeadBefore!))!);
    expect(oldState.data.items[0].title).toBe('mac edit');
  });

  it('conflict → take remote: local copy archived to a branch AND the in-app slot BEFORE replacing', async () => {
    await runSync(portsFor(mac, git));
    await runSync(portsFor(phone, git));
    mutate(mac, { items: [{ id: 'i1', title: 'mac edit' }] });
    await runSync(portsFor(mac, git));
    mutate(phone, { items: [{ id: 'i1', title: 'phone edit' }] });

    const out = await resolveSyncConflict(portsFor(phone, git), 'remote', shown(await runSync(portsFor(phone, git))));
    expect(out.kind).toBe('pulled');
    expect((phone.db.items as { title: string }[])[0].title).toBe('mac edit');
    expect(phone.archived).toHaveLength(1); // in-app restore slot
    const archiveBranch = [...git.refs.keys()].find((r) => r.startsWith('archive/iphone-'));
    expect(archiveBranch).toBeDefined(); // remote archive branch
    const archived = JSON.parse((await git.readText('state.json', git.refs.get(archiveBranch!)!))!);
    expect(archived.data.items[0].title).toBe('phone edit');
  });

  it('partial attachment failure aborts BEFORE the ref moves — remote snapshot stays complete', async () => {
    await runSync(portsFor(mac, git));
    const headBefore = await git.getHead();
    const bookBefore = { ...mac.book };
    mac.files = [
      { id: 'f1', ownerId: 'i1', name: 'a.pdf', mime: 'application/pdf', data: encodeB64('A') },
      { id: 'f2', ownerId: 'i1', name: 'b.pdf', mime: 'application/pdf', data: encodeB64('B') },
    ];
    mutate(mac, { attachments: [{ id: 'f1' }, { id: 'f2' }] });
    git.failNextCreateBlob = 2; // second upload dies

    const out = await runSync(portsFor(mac, git));
    expect(out.kind).toBe('error');
    expect(await git.getHead()).toBe(headBefore); // head untouched
    expect(mac.book).toEqual(bookBefore); // bookkeeping untouched

    // Reconnect after the outage: the retry completes the same push.
    const retry = await runSync(portsFor(mac, git));
    expect(retry.kind).toBe('pushed');
    expect(await git.readText('files/f2', (await git.getHead())!)).not.toBeNull();
  });

  it('a race on the ref update is surfaced as a conflict, not a clobber', async () => {
    await runSync(portsFor(mac, git));
    mutate(mac, { items: [{ id: 'i1', title: 'mac edit' }] });
    git.raceOnAdvance = true;
    const out = await runSync(portsFor(mac, git));
    expect(out.kind).toBe('conflict');
  });

  it('legacy remotes (state.json + JSON-wrapped files/, no manifest) pull losslessly', async () => {
    // Hand-craft a format-1 remote, as the previous app version wrote it. That
    // version already had commits, so mark the fake repo initialized.
    git.repoInitialized = true;
    const legacyDb = { items: [{ id: 'L1', title: 'legacy item' }], pathways: [] };
    const legacyFile = { id: 'lf1', ownerId: 'L1', mime: 'image/png', name: 'photo.png', data: encodeB64('PNG') };
    const stateSha = await git.createTextBlob(JSON.stringify({ app: 'practice-compass', data: legacyDb, deviceName: 'old-mac', files: [] }));
    const fileSha = await git.createTextBlob(JSON.stringify(legacyFile));
    const tree = await git.createTree([
      { path: 'state.json', sha: stateSha },
      { path: 'files/lf1', sha: fileSha },
    ]);
    const commit = await git.createCommit('legacy snapshot', tree, []);
    await git.advanceHead(commit, null);

    // Phone had synced in the legacy era (book without hashes) and unchanged
    // data — its records AND the file they describe.
    phone.db = legacyDb;
    phone.files = [legacyFile];
    const out = await runSync(portsFor(phone, git));
    expect(out.kind).toBe('in-sync'); // identical content recognised without a manifest
    // The same records with the photo's bytes differing are not in sync: a
    // device that never agreed a copy with this remote is asked.
    const other = makeDevice('other');
    other.db = legacyDb;
    other.files = [{ ...legacyFile, data: encodeB64('JPG') }];
    expect((await runSync(portsFor(other, git))).kind).toBe('conflict');

    // A fresh device pulls the legacy snapshot completely.
    const fresh = makeDevice('fresh');
    fresh.db = {}; // hash differs → conflict (first sync, remote exists)
    const conflictOut = await runSync(portsFor(fresh, git));
    expect(conflictOut.kind).toBe('conflict');
    const resolved = await resolveSyncConflict(portsFor(fresh, git), 'remote', shown(conflictOut));
    expect(resolved.kind).toBe('pulled');
    expect((fresh.db.items as { title: string }[])[0].title).toBe('legacy item');
    expect(decodeB64(fresh.files[0].data)).toBe('PNG');

    // First push after legacy migrates the format; the legacy snapshot stays as the parent commit.
    mutate(fresh, { items: [{ id: 'L1', title: 'migrated edit' }] });
    const pushed = await runSync(portsFor(fresh, git));
    expect(pushed.kind).toBe('pushed');
    const head = (await git.getHead())!;
    expect(await git.readText('manifest.json', head)).not.toBeNull();
    expect(git.commits.get(head)!.parents).toContain(commit);
  });
});

// ---------------------------------------------------------------------------
// ac-13 — an attachment id names a record, not its bytes
// ---------------------------------------------------------------------------

describe('attachment content across devices', () => {
  it('sync and conflict archives preserve attachment content across snapshot replacement', async () => {
    const file = (text: string): SnapshotFile => ({ id: 'f1', ownerId: 'i1', name: 'score.pdf', mime: 'application/pdf', data: encodeB64(text) });
    const fetched = async (ref: string) => decodeB64((await git.readBlobBase64(git.commits.get(ref)!.tree.get('files/f1')!))!);
    const inStep = async () => {
      expect((await runSync(portsFor(mac, git))).kind).toBe('in-sync');
      expect((await runSync(portsFor(phone, git))).kind).toBe('in-sync');
    };
    // Both devices in step on OLD bytes of the score.
    await runSync(portsFor(mac, git));
    await runSync(portsFor(phone, git));
    mac.files = [file('SCORE-OLD')];
    mutate(mac, { attachments: [{ id: 'f1', size: 9 }] });
    await runSync(portsFor(mac, git));
    expect((await runSync(portsFor(phone, git))).kind).toBe('pulled');
    expect(decodeB64(phone.files[0].data)).toBe('SCORE-OLD');
    await inStep();

    // 1. The phone installs a backup — same id, same records, NEW bytes —
    //    while the Mac edits a note and publishes first. The phone is asked;
    //    it never pulls OLD over NEW, and nothing of either side moves.
    phone.files = [file('SCORE-NEW')];
    mutate(mac, { items: [{ id: 'i1', title: 'note edited on the Mac' }] });
    expect((await runSync(portsFor(mac, git))).kind).toBe('pushed');
    const headMacNote = (await git.getHead())!;
    const phoneBook = { ...phone.book };
    const phoneArchived = [...phone.archived];
    const asked = await runSync(portsFor(phone, git));
    expect(asked.kind).toBe('conflict');
    expect([decodeB64(phone.files[0].data), await git.getHead(), phone.book, phone.archived]).toEqual(['SCORE-NEW', headMacNote, phoneBook, phoneArchived]);
    //    Keep this device: the NEW bytes are UPLOADED, never the OLD blob reused by id;
    //    the Mac's copy stays the parent, in history.
    const uploadsBefore = git.uploads;
    expect((await resolveSyncConflict(portsFor(phone, git), 'local', shown(asked))).kind).toBe('pushed');
    const headPhone = (await git.getHead())!;
    expect([await fetched(headPhone), git.commits.get(headPhone)!.parents]).toEqual(['SCORE-NEW', [headMacNote]]);
    expect(git.uploads).toBeGreaterThan(uploadsBefore + 2);
    //    The Mac has changed nothing since it published (its OLD bytes are that
    //    parent commit), so it simply receives the kept copy.
    expect((await runSync(portsFor(mac, git))).kind).toBe('pulled');
    expect([decodeB64(mac.files[0].data), await fetched(headMacNote)]).toEqual(['SCORE-NEW', 'SCORE-OLD']);
    await inStep();

    // 2. REVERSED: the phone's bytes-only change goes first — alone, it simply
    //    flows — and the Mac, which edited a note over the older bytes, is
    //    asked instead of pushing them back.
    phone.files = [file('SCORE-NEWER')];
    expect((await runSync(portsFor(phone, git))).kind).toBe('pushed');
    const headNewer = (await git.getHead())!;
    expect(await fetched(headNewer)).toBe('SCORE-NEWER');
    mutate(mac, { items: [{ id: 'i1', title: 'second Mac note' }] });
    const macBook = { ...mac.book };
    const macAsked = await runSync(portsFor(mac, git));
    expect(macAsked.kind).toBe('conflict');
    expect([await git.getHead(), mac.book, decodeB64(mac.files[0].data)]).toEqual([headNewer, macBook, 'SCORE-NEW']);
    //    Taking GitHub's copy archives the Mac's own note and bytes on the
    //    archive branch BEFORE replacing them.
    expect((await resolveSyncConflict(portsFor(mac, git), 'remote', shown(macAsked))).kind).toBe('pulled');
    const archive = [...git.refs.keys()].find((r) => r.startsWith('archive/'))!;
    expect([await fetched(git.refs.get(archive)!), decodeB64(mac.files[0].data), mac.archived.at(-1)]).toEqual(['SCORE-NEW', 'SCORE-NEWER', 'before taking the GitHub copy']);
    await inStep();

    // 3. An ordinary push that edits a record AND replaces the bytes under the
    //    same id publishes the new bytes; the other device pulls exactly those.
    mac.files = [file('SCORE-V5')];
    mutate(mac, { items: [{ id: 'i1', title: 'revised' }] });
    //    An INTERRUPTED publication: nothing moves, the success book stays put.
    const bookBefore = { ...mac.book };
    git.failNextCreateBlob = 1;
    expect((await runSync(portsFor(mac, git))).kind).toBe('error');
    expect([await git.getHead(), mac.book]).toEqual([headNewer, bookBefore]);
    //    A remote that stores something else under the upload is refused, unbooked.
    const honest = git.createBlobBase64.bind(git);
    git.createBlobBase64 = async (b64: string) => (await honest(b64), 'not-these-bytes');
    const lied = await runSync(portsFor(mac, git));
    expect([lied.kind, (lied as { message?: string }).message, await git.getHead(), mac.book]).toEqual([
      'error',
      'The GitHub copy of "score.pdf" does not match this device\'s file — nothing was published.',
      headNewer,
      bookBefore,
    ]);
    git.createBlobBase64 = honest;
    //    The retry publishes once, and the phone receives the bytes actually published.
    expect((await runSync(portsFor(mac, git))).kind).toBe('pushed');
    expect(await fetched((await git.getHead())!)).toBe('SCORE-V5');
    expect((await runSync(portsFor(phone, git))).kind).toBe('pulled');
    expect(decodeB64(phone.files[0].data)).toBe('SCORE-V5');
    expect(phone.archived.at(-1)).toBe('before pulling the GitHub copy');
    await inStep();

    //    A BOOK FROM BEFORE KEYS (records' hash only, beside attachments):
    //    its base is read from the commit both sides agreed on, so a
    //    bytes-only change still flows rather than being asked or lost.
    phone.book = { lastSyncedHash: await hashState(phone.db), lastRemoteCommit: phone.book.lastRemoteCommit, lastSyncAt: phone.book.lastSyncAt };
    phone.files = [file('SCORE-V6')];
    expect((await runSync(portsFor(phone, git))).kind).toBe('pushed');
    expect([await fetched((await git.getHead())!), phone.book.lastSyncedKey === phone.book.lastSyncedHash]).toEqual(['SCORE-V6', true]);
    expect((await runSync(portsFor(mac, git))).kind).toBe('pulled');
    await inStep();

    // 4. A copy that describes a file it holds no contents for is never
    //    published as complete: refused by name, nothing moves.
    const headV5 = (await git.getHead())!;
    const macPorts = portsFor(mac, git);
    const build = macPorts.local.buildSnapshot;
    macPorts.local.buildSnapshot = async () => ({ ...(await build()), missing: ['lost.pdf'] });
    mutate(mac, { attachments: [{ id: 'f1', size: 8 }, { id: 'f2' }] });
    const refused = await runSync(macPorts);
    expect([refused.kind, (refused as { message?: string }).message, await git.getHead()]).toEqual([
      'error',
      'This device describes 1 file it holds no contents for (lost.pdf) — nothing was published. Import a backup that carries it, or remove it.',
      headV5,
    ]);
    //    The phone publishes meanwhile, so the Mac is asked — and keeping its
    //    incomplete copy is refused; taken over by GitHub's copy, its losing
    //    archive says what it lacked.
    mutate(phone, { items: [{ id: 'i1', title: 'phone, while the Mac is incomplete' }] });
    expect((await runSync(portsFor(phone, git))).kind).toBe('pushed');
    const incompleteAsked = await runSync(macPorts);
    expect((await resolveSyncConflict(macPorts, 'local', shown(incompleteAsked))).kind).toBe('error');
    expect((await resolveSyncConflict(macPorts, 'remote', shown(incompleteAsked))).kind).toBe('pulled');
    const lastArchive = [...git.refs.keys()].filter((r) => r.startsWith('archive/')).sort().at(-1)!;
    const archived = JSON.parse((await git.readText('manifest.json', git.refs.get(lastArchive)!))!) as { missing?: string[] };
    expect(archived.missing).toEqual(['lost.pdf']);
    //    Two copies lacking the SAME described file agree — and neither is
    //    complete: never "in sync", and the book does not advance.
    const bookAgreed = { ...mac.book };
    const bothLack = await runSync(macPorts);
    expect([bothLack.kind, mac.book]).toEqual(['error', bookAgreed]);
    await inStep();

    // 5. TWO WINDOWS OF ONE DEVICE share its book and storage. Window A
    //    captures OLD; window B saves NEW, publishes it and advances the shared
    //    book; only then does A compare. A's decision is bound to the book it
    //    read before its copy: nothing of OLD is pushed over NEW, nothing saved.
    const windowA = portsFor(mac, git);
    const buildA = windowA.local.buildSnapshot;
    windowA.local.buildSnapshot = async () => {
      const old = await buildA();
      mutate(mac, { items: [{ id: 'i1', title: 'NEW, from window B' }] });
      expect((await runSync(portsFor(mac, git))).kind).toBe('pushed');
      return old;
    };
    const stale = await runSync(windowA);
    const headB = (await git.getHead())!;
    const bookB = { ...mac.book };
    expect([stale.kind, (stale as { rerun?: boolean }).rerun, JSON.parse((await git.readText('state.json', headB))!).data.items[0].title, mac.book]).toEqual(['error', true, 'NEW, from window B', bookB]);
    //    …a window whose run merely found the copies in sync meanwhile moved
    //    nothing the decision reads (only the time): the other completes, unbothered.
    const windowC = portsFor(mac, git);
    const buildC = windowC.local.buildSnapshot;
    windowC.local.buildSnapshot = async () => {
      const mine = await buildC();
      expect((await runSync({ ...portsFor(mac, git), now: () => new Date('2026-07-11T12:05:00Z') })).kind).toBe('in-sync');
      return mine;
    };
    expect((await runSync(windowC)).kind).toBe('in-sync');
    //    A conflict is resolved only against the copies it was SHOWN: the
    //    phone is asked, the Mac publishes again before the phone chooses, and
    //    "keep this device" then writes nothing — it is asked afresh.
    mutate(phone, { items: [{ id: 'i1', title: 'phone, asked' }] });
    const askedEarlier = await runSync(portsFor(phone, git));
    mutate(mac, { items: [{ id: 'i1', title: 'Mac, after the phone was asked' }] });
    expect((await runSync(portsFor(mac, git))).kind).toBe('pushed');
    const headAfter = (await git.getHead())!;
    const again = await resolveSyncConflict(portsFor(phone, git), 'local', shown(askedEarlier));
    expect([again.kind, await git.getHead(), shown(again).remoteHead]).toEqual(['conflict', headAfter, headAfter]);
    expect((await resolveSyncConflict(portsFor(phone, git), 'remote', shown(again))).kind).toBe('pulled');
    await inStep();

    // Both pull doors must re-read the head after preserving the losing copy.
    for (const deliberate of [false, true]) {
      const transport = new FakeGit();
      const sender = makeDevice('sender');
      const receiver = makeDevice('receiver');
      await runSync(portsFor(sender, transport));
      await runSync(portsFor(receiver, transport));
      mutate(sender, { items: [{ title: 'shown' }] });
      await runSync(portsFor(sender, transport));
      if (deliberate) mutate(receiver, { items: [{ title: 'local' }] });
      const ports = portsFor(receiver, transport);
      const before = structuredClone([receiver.db, receiver.book]);
      ports.local.archivePreSync = async () => {
        mutate(sender, { items: [{ title: 'later' }] });
        expect((await runSync(portsFor(sender, transport))).kind).toBe('pushed');
      };
      const outcome = deliberate
        ? await resolveSyncConflict(ports, 'remote', shown(await runSync(ports)))
        : await runSync(ports);
      expect(outcome).toMatchObject({ kind: 'error', rerun: true });
      expect([receiver.db, receiver.book]).toEqual(before);
    }

    // Both publication paths can lose ownership after a successful ref update.
    for (const deliberate of [false, true]) {
      const transport = new FakeGit();
      const writer = makeDevice('writer');
      const peer = makeDevice('peer');
      await runSync(portsFor(writer, transport));
      await runSync(portsFor(peer, transport));
      mutate(writer, { items: [{ title: 'local' }] });
      if (deliberate) {
        mutate(peer, { items: [{ title: 'other' }] });
        await runSync(portsFor(peer, transport));
      }
      const ports = portsFor(writer, transport);
      const advance = transport.advanceHead.bind(transport);
      transport.advanceHead = async (sha, parent) => {
        const result = await advance(sha, parent);
        writer.book = { ...writer.book, lastRemoteCommit: 'later-run' };
        return result;
      };
      const outcome = deliberate ? await resolveSyncConflict(ports, 'local', shown(await runSync(ports))) : await runSync(ports);
      expect(outcome).toMatchObject({ kind: 'error', rerun: true });
      expect(writer.book.lastRemoteCommit).toBe('later-run');
    }

    // 6. TWO FIRST PUSHES: X reads an empty repository, Y initialises it and
    //    publishes before X initialises. X's first push was decided against an
    //    EMPTY remote — Y's snapshot at the head is a race, never X's parent.
    const empty = new FakeGit();
    const x = makeDevice('MacBook X');
    mutate(x, { items: [{ id: 'iX', title: 'X alone' }] });
    const y = makeDevice('iPhone Y');
    const xRemote = Object.create(empty) as FakeGit;
    let yPublishes = true;
    xRemote.getHead = async () => {
      const h = await empty.getHead();
      if (yPublishes) {
        yPublishes = false;
        expect((await runSync(portsFor(y, empty))).kind).toBe('pushed');
      }
      return h;
    };
    const headY = async () => (await empty.getHead())!;
    const xOut = await runSync({ ...portsFor(x, empty), remote: xRemote });
    expect([xOut.kind, JSON.parse((await empty.readText('state.json', await headY()))!).deviceName, x.book.lastSyncedHash]).toEqual(['conflict', 'iPhone Y', null]);
  });
});
