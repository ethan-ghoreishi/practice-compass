import { describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { readFile } from 'node:fs/promises';
import {
  connectSync,
  exportBackup,
  goTo,
  installFakeGitHub,
  newFakeRemote,
  publishRemote,
  remoteStateText,
  syncNow,
  syncMessage,
  importBackup,
  importOutcome,
  openPracticeApp,
  openSettings,
  persistedUntil,
  readPersistedState,
  reload,
  type PracticeApp,
} from './practiceBrowser';
import { createItem, emptyDB, hashState, SCHEMA_VERSION } from '../src/domain';

// ---------------------------------------------------------------------------
// ac-12 — one commit boundary for a whole-database install. Real Chromium
// IndexedDB, synthetic bytes only. A whole replacement commits its database
// envelope AND its files in ONE transaction, so every outcome below leaves the
// old copy or the new one — read back from storage itself, byte for byte —
// never old records over new bytes, or the reverse.
//
// HOLD: the fixture opens its OWN readwrite transaction over the app's two
// stores. IndexedDB queues every later overlapping transaction behind it, so
// the app's install waits — deterministically — while the journey taps; the
// page tells the journey when the install has been queued (a promise, never a
// poll). Faults are injected at the durable boundary itself: the envelope
// write throws the browser's own quota error, or the page reloads the instant
// the install commits.
// ---------------------------------------------------------------------------

const CLOCK = new Date('2026-11-29T09:00:00');
const T = CLOCK.toISOString();
const SETAR = 'inst-setar';
const I1 = 'item-score';
const I1_TITLE = 'Synthetic score item';
const I2_TITLE = 'Incoming-only item';
const I3_TITLE = 'Second incoming item';

/** Same id, same name, same size and type — and different bytes. */
const LOCAL_X = 'LOCAL-ONLY-BYTES';
const LOCAL_Y = 'Y-BYTES-ORIGINAL';
const INCOMING_Y = 'Y-BYTES-INCOMING';
const SECOND_Y = 'Y-BYTES-SECOND!!';

const FIXTURE = `(() => {
  const open = IDBDatabase.prototype.transaction;
  const put = IDBObjectStore.prototype.put;
  const pc = { release: false, failEnvelope: false, crashAfterCommit: false, onQueued: null, deaf: false };
  window.__pc = pc;
  // DEAF: this window's "a write landed" notices never reach the others, so
  // only the storage boundary itself can tell them they fell behind.
  const post = BroadcastChannel.prototype.postMessage;
  BroadcastChannel.prototype.postMessage = function (m) { if (!pc.deaf) post.call(this, m); };
  pc.hold = () => new Promise((resolve, reject) => {
    pc.release = false;
    const req = indexedDB.open('practice-compass');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = open.call(db, ['deviceFiles', 'deviceState'], 'readwrite');
      const store = tx.objectStore('deviceState');
      const spin = () => { if (!pc.release) store.count().onsuccess = spin; };
      spin();
      tx.oncomplete = () => db.close();
      resolve(true);
    };
  });
  pc.nextInstall = () => new Promise((resolve) => { pc.onQueued = resolve; });
  IDBDatabase.prototype.transaction = function (stores, mode, options) {
    const tx = open.call(this, stores, mode, options);
    const names = [...tx.objectStoreNames];
    if (mode === 'readwrite' && names.length === 2 && names.includes('deviceState') && names.includes('deviceFiles')) {
      if (pc.onQueued) { const done = pc.onQueued; pc.onQueued = null; done(true); }
      if (pc.crashAfterCommit) { pc.crashAfterCommit = false; tx.addEventListener('complete', () => location.reload()); }
    }
    return tx;
  };
  IDBObjectStore.prototype.put = function (value, key) {
    if (pc.failSave && this.name === 'deviceState' && value?.key === 'practice-compass') {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    }
    if (pc.failEnvelope && this.name === 'deviceState' && value && value.key === 'practice-compass' && this.transaction.objectStoreNames.length === 2) {
      pc.failEnvelope = false;
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    }
    return key === undefined ? put.call(this, value) : put.call(this, value, key);
  };
})();`;

type Pc = { hold(): Promise<boolean>; nextInstall(): Promise<boolean>; release: boolean; failEnvelope: boolean; crashAfterCommit: boolean; deaf: boolean };
const fixture = () => (window as unknown as { __pc: Pc }).__pc;
const hold = (page: Page) => page.evaluate(`(${fixture})().hold()`);
const nextInstall = (page: Page) => page.evaluate(`(${fixture})().nextInstall()`);
const arm = (page: Page, flag: 'release' | 'failEnvelope' | 'crashAfterCommit' | 'deaf') => page.evaluate(`void ((${fixture})()[${JSON.stringify(flag)}] = true)`);
const release = (page: Page) => arm(page, 'release');

const b64 = (text: string) => Buffer.from(text, 'utf8').toString('base64');
const meta = (id: string, name: string, text: string) => ({ id, ownerType: 'item', ownerId: I1, name, mime: 'application/pdf', size: text.length, kind: 'pdf', createdAt: T });
const file = (id: string, name: string, text: string) => ({ id, ownerId: I1, mime: 'application/pdf', name, data: b64(text) });
const item = (id: string, title: string) => ({
  ...createItem({ instrumentId: SETAR, title, itemType: 'technique', status: 'usable', importance: 3, difficulty: 3 }, CLOCK),
  id,
});
function backup(items: object[], attachments: object[], files: object[]): string {
  const data = {
    ...emptyDB(),
    instruments: [{ id: SETAR, name: 'Setar', family: 'Persian', active: true, createdAt: T, updatedAt: T }],
    items,
    attachments,
  };
  return JSON.stringify({ app: 'practice-compass', schemaVersion: SCHEMA_VERSION, exportedAt: T, data, files });
}
const LOCAL = backup([item(I1, I1_TITLE)], [meta('X', 'local-only.pdf', LOCAL_X), meta('Y', 'shared.pdf', LOCAL_Y)], [file('X', 'local-only.pdf', LOCAL_X), file('Y', 'shared.pdf', LOCAL_Y)]);
const INCOMING = backup([item(I1, I1_TITLE), item('item-2', I2_TITLE)], [meta('Y', 'shared.pdf', INCOMING_Y)], [file('Y', 'shared.pdf', INCOMING_Y)]);
const SECOND = backup([item(I1, I1_TITLE), item('item-3', I3_TITLE)], [meta('Y', 'shared.pdf', SECOND_Y)], [file('Y', 'shared.pdf', SECOND_Y)]);
/** The same id once more — another name, another owner, other bytes. */
const RENAMED = backup(
  [item(I1, I1_TITLE), item('item-2', I2_TITLE)],
  [{ ...meta('Y', 'renamed.pdf', SECOND_Y), ownerId: 'item-2' }],
  [{ ...file('Y', 'renamed.pdf', SECOND_Y), ownerId: 'item-2' }],
);
/** A state-only file (no `files` key) whose record of Y contradicts the bytes held here. */
const STATE_ONLY_WRONG_SIZE = (() => {
  const parsed = JSON.parse(RENAMED) as { data: { attachments: { size: number }[] }; files?: unknown };
  delete parsed.files;
  parsed.data.attachments[0].size = 3;
  return JSON.stringify(parsed);
})();

/** Every attachment's actual bytes, read from IndexedDB's own store. */
const bytes = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Record<string, string>>((resolve, reject) => {
        const req = indexedDB.open('practice-compass');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const all = db.transaction('deviceFiles', 'readonly').objectStore('deviceFiles').getAll();
          all.onsuccess = async () => {
            db.close();
            const out: Record<string, string> = {};
            for (const row of all.result as { id: string; blob: Blob }[]) out[row.id] = await row.blob.text();
            resolve(out);
          };
          all.onerror = () => reject(all.error);
        };
      }),
  );
/** Pre-existing damage, made at the storage boundary: other bytes under an id this device already holds. */
const damage = (page: Page, id: string, text: string) =>
  page.evaluate(
    ([id, text]) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('practice-compass');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const store = db.transaction('deviceFiles', 'readwrite').objectStore('deviceFiles');
          const row = store.get(id);
          row.onsuccess = () => {
            store.put({ ...(row.result as object), blob: new Blob([text], { type: 'application/pdf' }) });
            store.transaction.oncomplete = () => (db.close(), resolve());
          };
          row.onerror = () => reject(row.error);
        };
      }),
    [id, text] as const,
  );
/** The pre-sync archive slot, written as sync's own archive writes it. */
const keepArchive = (page: Page, value: string) =>
  page.evaluate(
    (value) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('practice-compass');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('deviceState', 'readwrite');
          tx.objectStore('deviceState').put({ key: 'pc-pre-sync-archive', value });
          tx.oncomplete = () => (db.close(), resolve());
          tx.onerror = () => reject(tx.error);
        };
      }),
    value,
  );
/** A persisted envelope as the app writes it, holding one item. */
const envelope = (id: string, title: string) =>
  JSON.stringify({ state: { db: { ...emptyDB(), instruments: [{ id: SETAR, name: 'Setar', family: 'Persian', active: true, createdAt: T, updatedAt: T }], items: [item(id, title)] }, rev: 3 }, version: SCHEMA_VERSION });
/**
 * A FIRST LOAD FROM THE OLD localStorage STORE racing another window: this
 * window has read an empty IndexedDB and holds the old envelope; the instant
 * its migration write is made, another window's save — its envelope and its
 * writer marker — is queued ahead of it at the storage boundary, so it commits
 * first, exactly as a second window saving in between would.
 */
const LEGACY_RACE = (legacy: string, other: string) => `(() => {
  if (sessionStorage.getItem('pc-legacy-raced')) return;
  sessionStorage.setItem('pc-legacy-raced', '1');
  localStorage.setItem('practice-compass', ${JSON.stringify(legacy)});
  const open = IDBDatabase.prototype.transaction;
  let armed = true;
  IDBDatabase.prototype.transaction = function (stores, mode, options) {
    const names = typeof stores === 'string' ? [stores] : [...stores];
    if (armed && mode === 'readwrite' && names.length === 1 && names[0] === 'deviceState') {
      armed = false;
      const kv = open.call(this, ['deviceState'], 'readwrite').objectStore('deviceState');
      kv.put({ key: 'practice-compass', value: ${JSON.stringify(other)} });
      kv.put({ key: 'practice-compass:writer', value: 'window-b:1' });
    }
    return open.call(this, stores, mode, options);
  };
})();`;
type Persisted = { db: { items: { id: string }[]; attachments: { id: string; name: string; ownerId: string }[]; blocks: unknown[] }; active: { itemId: string } | null };
const stored = async (app: PracticeApp) => {
  const s = (await readPersistedState(app)).state as Persisted;
  return { items: s.db.items.map((i) => i.id), attachments: s.db.attachments.map((a) => a.id), blocks: s.db.blocks.length, active: s.active?.itemId ?? null };
};
/** Settle a Settings action's own one-line outcome. */
const said = (page: Page, text: string) => page.getByText(text, { exact: false }).first().waitFor();
/** A complete export carries exactly the files its records describe, with these bytes. */
const exported = (text: string) => {
  const parsed = JSON.parse(text) as { data: { attachments: { id: string }[] }; files: { id: string; data: string }[] };
  return {
    described: parsed.data.attachments.map((a) => a.id),
    files: Object.fromEntries(parsed.files.map((f) => [f.id, Buffer.from(f.data, 'base64').toString('utf8')])),
  };
};
/** Choose a backup file in Settings and return at once: the install runs on while the journey acts. */
async function chooseBackup(page: Page, name: string, json: string) {
  await page.getByLabel('Import backup file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(json, 'utf8') });
}

describe('snapshot installs', () => {
  it('sync stops on a failed save, bounds moving copies and honours the next request', async () => {
    const app = await openPracticeApp({ now: CLOCK, initScript: FIXTURE });
    const { page } = app;
    const remote = newFakeRemote();
    try {
      await installFakeGitHub(page, remote);
      await importBackup(app, 'item.json', backup([item(I1, I1_TITLE)], [], []));
      expect(await importOutcome(app)).toContain('Imported');
      await goTo(app, `/items/${I1}`);
      await page.evaluate('window.__pc.failSave = true');
      await page.getByRole('button', { name: 'Edit Working notes' }).click();
      await page.getByRole('textbox', { name: 'Working notes', exact: true }).fill('Keep this edit');
      await page.getByRole('button', { name: 'Done editing Working notes' }).click();
      await page.getByRole('button', { name: 'Try again' }).waitFor();
      await connectSync(app);
      expect(await syncMessage(page)).toContain('Save it before syncing');
      expect(remote.calls).toEqual([]);
      const durable = JSON.parse(await exportBackup(app)).data;
      expect(durable.items[0].notes).not.toBe('Keep this edit');

      await page.evaluate('window.__pc.failSave = false');
      await goTo(app, `/items/${I1}`);
      await page.getByRole('button', { name: 'Edit Working notes' }).click();
      await page.getByRole('textbox', { name: 'Working notes', exact: true }).fill('Recovered edit');
      await page.getByRole('button', { name: 'Done editing Working notes' }).click();
      const saved = JSON.parse(await exportBackup(app)).data;
      expect(saved.items[0].notes).toBe('Recovered edit');
      publishRemote(remote, remoteStateText(saved), await hashState(saved), 5);
      let reads = 0;
      let moving = true;
      await page.route('**/git/ref/heads/main', async route => {
        if (route.request().method() === 'GET') {
          reads++;
          if (moving) remote.mainHead = `moving-${reads}`;
        }
        await route.fallback();
      });
      await syncNow(app);
      expect(await syncMessage(page)).toContain('The copies kept changing');
      expect(reads).toBe(4);
      // One further comparison succeeds if the remote settles.
      await page.route('**/git/ref/heads/main', async route => {
        if (reads === 6) moving = false;
        await route.fallback();
      });
      await syncNow(app);
      expect(await syncMessage(page)).toContain('Already in sync');
      expect(reads).toBe(8);

      // The online event arrives during the final automatic comparison.
      moving = true;
      await page.route('**/git/ref/heads/main', async route => {
        if (route.request().method() === 'GET' && reads === 11) {
          await page.evaluate(() => window.dispatchEvent(new Event('online')));
        }
        if (reads === 12) moving = false;
        await route.fallback();
      });
      await syncNow(app);
      expect(await syncMessage(page)).toContain('Already in sync');
      expect(reads).toBe(14);
    } finally {
      await app.close();
    }
  });

  it('a refused or interrupted snapshot install preserves the matching database and attachment bytes', async () => {
    const app = await openPracticeApp({ now: CLOCK, initScript: FIXTURE });
    const { page } = app;
    const second: { page?: Page; errors: Error[] } = { errors: [] };
    try {
      await importBackup(app, 'local.json', LOCAL);
      expect(await importOutcome(app)).toBe('Imported (2 files).');
      await reload(app);
      const LOCAL_BYTES = { X: LOCAL_X, Y: LOCAL_Y };
      expect(await bytes(page)).toEqual(LOCAL_BYTES);

      // 1. PRACTICE STARTS while the install waits: the install refuses as a
      //    whole — the old-only file and the same-id file keep their bytes,
      //    the records stay, and the block is there.
      await openSettings(app);
      await hold(page);
      const queued1 = nextInstall(page);
      await chooseBackup(page, 'incoming.json', INCOMING);
      await queued1;
      await goTo(app, `/items/${I1}`, { arrival: I1_TITLE });
      await page.getByRole('button', { name: 'Start a block' }).click();
      await page.getByRole('button', { name: 'Finish' }).waitFor();
      await release(page);
      await persistedUntil(app, (s) => (s.state as Persisted).active?.itemId ?? '', (id) => id === I1);
      expect(await bytes(page)).toEqual(LOCAL_BYTES);
      expect(await stored(app)).toEqual({ items: [I1], attachments: ['X', 'Y'], blocks: 0, active: I1 });
      // The next export is complete: every described file, with its own bytes.
      expect(exported(await exportBackup(app))).toEqual({ described: ['X', 'Y'], files: LOCAL_BYTES });
      await goTo(app, '/active');
      await page.getByRole('button', { name: 'Discard block' }).click();
      await persistedUntil(app, (s) => ((s.state as Persisted).active === null ? 'gone' : 'open'), (v) => v === 'gone');

      // 2. A BLOCK STARTED AND SAVED while it waits (an edit landed): refused
      //    the same way, and the saved block is kept.
      await openSettings(app);
      await hold(page);
      const queued2 = nextInstall(page);
      await chooseBackup(page, 'incoming.json', INCOMING);
      await queued2;
      await goTo(app, `/items/${I1}`, { arrival: I1_TITLE });
      await page.getByRole('button', { name: 'Start a block' }).click();
      await page.getByRole('button', { name: 'Finish' }).click();
      await page.getByRole('button', { name: 'Save without a result' }).click();
      await page.getByRole('heading', { name: 'Closing practice' }).waitFor();
      await release(page);
      await page.getByRole('navigation', { name: 'Primary' }).waitFor();
      await persistedUntil(app, (s) => (s.state as Persisted).db.blocks.length, (n) => n === 1);
      expect(await bytes(page)).toEqual(LOCAL_BYTES);
      expect(await stored(app)).toEqual({ items: [I1], attachments: ['X', 'Y'], blocks: 1, active: null });

      // A second window, open before the replacement below: it will be stale.
      const page2 = await page.context().newPage();
      second.page = page2;
      page2.on('dialog', (d) => void d.accept().catch(() => {}));
      page2.on('pageerror', (e) => second.errors.push(e));
      await page2.goto(app.origin);
      await page2.getByRole('navigation', { name: 'Primary' }).waitFor();
      const app2 = { ...app, page: page2 } as PracticeApp;

      // 3. THE DISK REFUSES the envelope write (its own quota error): nothing
      //    changed at all. Retried once, the same file installs completely —
      //    the full backup's declared set, so the old-only file is gone and the
      //    same-id file holds the incoming bytes.
      await openSettings(app);
      await arm(page, 'failEnvelope');
      await chooseBackup(page, 'incoming.json', INCOMING);
      await page.getByText('Import failed: This device could not save the incoming copy (', { exact: false }).waitFor();
      expect(await importOutcome(app)).toContain('— nothing was changed.');
      expect(await bytes(page)).toEqual(LOCAL_BYTES);
      expect(await stored(app)).toEqual({ items: [I1], attachments: ['X', 'Y'], blocks: 1, active: null });
      await chooseBackup(page, 'incoming.json', INCOMING);
      await page.getByText('Imported (1 file).', { exact: true }).waitFor();
      expect(await bytes(page)).toEqual({ Y: INCOMING_Y });
      expect(await stored(app)).toEqual({ items: [I1, 'item-2'], attachments: ['Y'], blocks: 0, active: null });
      expect(exported(await exportBackup(app))).toEqual({ described: ['Y'], files: { Y: INCOMING_Y } });

      // 4. THE STALE WINDOW still shows the old copy. Its ordinary saves are
      //    refused at the storage boundary: removing the old-only file cannot
      //    write its obsolete records back, removing the same-id file cannot
      //    delete the new bytes, and the window says so.
      await goTo(app2, `/items/${I1}`, { arrival: I1_TITLE });
      await page2.getByRole('button', { name: 'Remove local-only.pdf' }).click();
      await page2.getByRole('alert').filter({ hasText: 'Another window changed this app’s data after this one opened.' }).waitFor();
      await page2.getByRole('button', { name: 'Remove shared.pdf' }).click();
      await page2.getByText('“shared.pdf” was not removed on this device — its file is kept.', { exact: false }).waitFor();
      expect(await bytes(page)).toEqual({ Y: INCOMING_Y });
      expect(await stored(app)).toEqual({ items: [I1, 'item-2'], attachments: ['Y'], blocks: 0, active: null });
      // Reloading it is the way on: it opens on the current copy.
      await page2.getByRole('button', { name: 'Reload this window' }).click();
      await page2.getByRole('navigation', { name: 'Primary' }).waitFor();
      await goTo(app2, '/items/item-2', { arrival: I2_TITLE });

      // 5. COMPETING INSTALLS from two windows: the first commits; the second,
      //    decided against the copy the first replaced, is refused whole.
      await openSettings(app);
      await openSettings(app2);
      await hold(page);
      const queued3 = nextInstall(page);
      await chooseBackup(page, 'second.json', SECOND);
      await queued3;
      const queued4 = nextInstall(page2);
      await chooseBackup(page2, 'local.json', LOCAL);
      await queued4;
      await release(page);
      await persistedUntil(app, (s) => (s.state as Persisted).db.items.map((i) => i.id).join(','), (ids) => ids === `${I1},item-3`);
      await page2.getByText('Import failed: Another window changed this app’s data after this one opened', { exact: false }).waitFor();
      expect(await bytes(page)).toEqual({ Y: SECOND_Y });
      expect(await stored(app)).toEqual({ items: [I1, 'item-3'], attachments: ['Y'], blocks: 0, active: null });

      // 6. CLOSED BEFORE THE COMMIT: the window holding the queued install goes
      //    away; the copy that reopens is the last one committed, whole.
      await page2.reload();
      await page2.getByRole('navigation', { name: 'Primary' }).waitFor();
      await openSettings(app2);
      await hold(page);
      const queued5 = nextInstall(page2);
      await chooseBackup(page2, 'incoming.json', INCOMING);
      await queued5;
      await page2.close();
      second.page = undefined;
      await release(page);
      await reload(app);
      expect(await bytes(page)).toEqual({ Y: SECOND_Y });
      expect(await stored(app)).toEqual({ items: [I1, 'item-3'], attachments: ['Y'], blocks: 0, active: null });
      //    CLOSED AFTER THE COMMIT, before the screen heard back: reopening
      //    shows the committed copy, records and bytes together.
      await openSettings(app);
      await arm(page, 'crashAfterCommit');
      const reopened = page.waitForEvent('load');
      await chooseBackup(page, 'incoming.json', INCOMING);
      await reopened;
      await page.getByRole('navigation', { name: 'Primary' }).waitFor();
      expect(await bytes(page)).toEqual({ Y: INCOMING_Y });
      expect(await stored(app)).toEqual({ items: [I1, 'item-2'], attachments: ['Y'], blocks: 0, active: null });

      // 7. AN EXPORT OVERLAPPING A FILE REMOVAL is one consistent copy: the
      //    records it describes and the bytes it carries agree — here the
      //    moment it was asked, read from storage before the removal landed.
      await openSettings(app);
      await hold(page);
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: /Export backup/ }).click();
      await goTo(app, `/items/${I1}`, { arrival: I1_TITLE });
      await page.getByRole('button', { name: 'Remove shared.pdf' }).click();
      await release(page);
      const exportedDuring = exported(await (await import('node:fs/promises')).readFile((await (await download).path())!, 'utf8'));
      expect(exportedDuring).toEqual({ described: ['Y'], files: { Y: INCOMING_Y } });
      await persistedUntil(app, (s) => (s.state as Persisted).db.attachments.length, (n) => n === 0);

      // 8. ANOTHER WINDOW'S ACKNOWLEDGED WORK, no replacement involved. B
      //    persists an unfinished block while A — same generation, idle in
      //    memory — has not heard (B is deaf). A's install is refused at the
      //    storage boundary itself, and so is A's ordinary save; reopening A
      //    finds B's block, records and bytes as B left them.
      await importBackup(app, 'local.json', LOCAL);
      expect(await importOutcome(app)).toBe('Imported (2 files).');
      const page3 = await page.context().newPage();
      second.page = page3;
      page3.on('dialog', (d) => void d.accept().catch(() => {}));
      page3.on('pageerror', (e) => second.errors.push(e));
      await page3.goto(app.origin);
      await page3.getByRole('navigation', { name: 'Primary' }).waitFor();
      const app3 = { ...app, page: page3 } as PracticeApp;
      await arm(page3, 'deaf');
      await openSettings(app);
      await goTo(app3, `/items/${I1}`, { arrival: I1_TITLE });
      await page3.getByRole('button', { name: 'Start a block' }).click();
      await page3.getByRole('button', { name: 'Finish' }).waitFor();
      await persistedUntil(app, (s) => (s.state as Persisted).active?.itemId ?? '', (id) => id === I1);
      await chooseBackup(page, 'incoming.json', INCOMING);
      await said(page, 'Import failed: Another window changed this app’s data after this one opened');
      expect(await bytes(page)).toEqual(LOCAL_BYTES);
      expect(await stored(app)).toEqual({ items: [I1], attachments: ['X', 'Y'], blocks: 0, active: I1 });
      await goTo(app, `/items/${I1}`, { arrival: I1_TITLE });
      await page.getByRole('button', { name: 'Remove local-only.pdf' }).click();
      await page.getByRole('alert').filter({ hasText: 'Another window changed this app’s data after this one opened.' }).waitFor();
      expect(await bytes(page)).toEqual(LOCAL_BYTES);
      expect(await stored(app)).toEqual({ items: [I1], attachments: ['X', 'Y'], blocks: 0, active: I1 });
      await reload(app);
      await goTo(app, '/active');
      await page.getByRole('button', { name: 'Discard block' }).click();
      await persistedUntil(app, (s) => ((s.state as Persisted).active === null ? 'gone' : 'open'), (v) => v === 'gone');

      // 9. THE STALE EXPORTER: A installs the same id under another name, owner
      //    and bytes. B, never told, cannot export its old records beside the
      //    new bytes — refused; reloaded, it exports the copy storage holds.
      await arm(page, 'deaf');
      await importBackup(app, 'renamed.json', RENAMED);
      expect(await importOutcome(app)).toBe('Imported (1 file).');
      await openSettings(app3);
      await page3.getByRole('button', { name: /Export backup/ }).click();
      await said(page3, 'Export failed: Another window changed this app’s data after this one opened');
      await page3.reload();
      await page3.getByRole('navigation', { name: 'Primary' }).waitFor();
      const fresh = JSON.parse(await exportBackup(app3)) as { data: { attachments: { id: string; name: string; ownerId: string }[] }; files: { id: string; name: string; ownerId: string; data: string }[] };
      expect(fresh.data.attachments.map((a) => [a.id, a.name, a.ownerId])).toEqual([['Y', 'renamed.pdf', 'item-2']]);
      expect(fresh.files.map((f) => [f.id, f.name, f.ownerId, Buffer.from(f.data, 'base64').toString('utf8')])).toEqual([['Y', 'renamed.pdf', 'item-2', SECOND_Y]]);

      // 10. A STATE-ONLY FILE whose record contradicts the bytes held here (the
      //     id is present, the size is not this file's) is refused whole.
      await importBackup(app, 'state-only.json', STATE_ONLY_WRONG_SIZE);
      expect(await importOutcome(app)).toBe(
        'Import failed: That file describes an attachment ("renamed.pdf") whose contents on this device do not match its record — import the full backup that carries the file. Nothing was changed.',
      );
      expect(await bytes(page)).toEqual({ Y: SECOND_Y });
      expect(await stored(app)).toEqual({ items: [I1, 'item-2'], attachments: ['Y'], blocks: 0, active: null });

      // Equal length and id do not make another owner's bytes this file.
      const other = JSON.parse(INCOMING);
      delete other.files;
      await importBackup(app, 'same-size-other-owner.json', JSON.stringify(other));
      expect(await importOutcome(app)).toContain('do not match its record');
      expect(exported(await exportBackup(app))).toEqual({ described: ['Y'], files: { Y: SECOND_Y } });

      // 11. DELIBERATE ERASURE is the same one-transaction install: a disk that
      //     refuses the emptied envelope leaves records AND bytes; a window
      //     another one has moved past cannot erase; a sound one empties both
      //     together.
      await openSettings(app);
      await arm(page, 'failEnvelope');
      await page.getByRole('button', { name: 'Reset demo data' }).click();
      await said(page, 'Reset failed: This device could not save the incoming copy (');
      expect(await bytes(page)).toEqual({ Y: SECOND_Y });
      expect(await stored(app)).toEqual({ items: [I1, 'item-2'], attachments: ['Y'], blocks: 0, active: null });
      await goTo(app, '/items/item-2', { arrival: I2_TITLE });
      await page.getByRole('button', { name: 'Remove renamed.pdf' }).click();
      await persistedUntil(app, (s) => (s.state as Persisted).db.attachments.length, (n) => n === 0);
      await openSettings(app3);
      await page3.getByRole('button', { name: 'Clear all data' }).click();
      await said(page3, 'Clear failed: Another window changed this app’s data after this one opened');
      expect(await stored(app)).toEqual({ items: [I1, 'item-2'], attachments: [], blocks: 0, active: null });
      await importBackup(app, 'renamed.json', RENAMED);
      await openSettings(app);
      await page.getByRole('button', { name: 'Clear all data' }).click();
      await said(page, 'All data cleared.');
      expect(await bytes(page)).toEqual({});
      expect(await stored(app)).toEqual({ items: [], attachments: [], blocks: 0, active: null });

      // 12. A FULL BACKUP WHOSE BYTES CONTRADICT ITS RECORD — one byte for a
      //     five-byte score — is not that score: refused whole, nothing moves.
      const SHORT = backup([item(I1, I1_TITLE)], [meta('S', 'short.pdf', 'FIVE!')], [file('S', 'short.pdf', 'F')]);
      await importBackup(app, 'short.json', SHORT);
      expect(await importOutcome(app)).toBe('Import failed: File "short.pdf" in the backup holds 1 byte where its record says 5 — it is not that file; nothing was changed.');
      expect([await bytes(page), await stored(app)]).toEqual([{}, { items: [], attachments: [], blocks: 0, active: null }]);

      // 13. AN ARCHIVED COPY THAT LACKS A FILE it describes is kept, and never
      //     offered as restorable: importing refuses such a copy.
      await installFakeGitHub(page, newFakeRemote());
      await connectSync(app);
      await keepArchive(page, JSON.stringify({ meta: { savedAt: T, reason: 'before taking the GitHub copy', missing: ['lost.pdf'] }, backupText: backup([item(I1, I1_TITLE)], [meta('lost', 'lost.pdf', 'gone')], []) }));
      await reload(app);
      await openSettings(app);
      await said(page, 'It is INCOMPLETE — 1 file it describes had no contents on this device (lost.pdf) — so it cannot be restored here: importing refuses a copy without its files.');

      await keepArchive(page, JSON.stringify({ meta: { savedAt: T, reason: 'older archive' }, backupText: backup([item(I1, I1_TITLE)], [meta('lost', 'lost.pdf', 'gone')], []) }));
      await reload(app);
      await openSettings(app);
      await said(page, 'It cannot be restored.');
      expect(await page.getByRole('button', { name: 'Restore it' }).count()).toBe(0);

      // 14. DAMAGED BYTES HERE — another size under a record's id — are never
      //     exported as that file: the export names it missing and is INCOMPLETE.
      await importBackup(app, 'renamed.json', RENAMED);
      expect(await importOutcome(app)).toBe('Imported (1 file).');
      await damage(page, 'Y', 'abc');
      await openSettings(app);
      const damagedDownload = page.waitForEvent('download');
      await page.getByRole('button', { name: /Export backup/ }).click();
      await said(page, 'Backup exported, but INCOMPLETE: 1 file it describes has no matching contents on this device (renamed.pdf).');
      expect(exported(await readFile((await (await damagedDownload).path())!, 'utf8'))).toEqual({ described: ['Y'], files: {} });

      expect(app.pageErrors.map((e) => e.message)).toEqual([]);
      expect(second.errors.map((e) => e.message)).toEqual([]);
    } finally {
      await second.page?.close();
      await app.close();
    }

    // 15. THE FIRST LOAD FROM THE OLD localStorage STORE is a write like any
    //     other: another window's save that landed after this one read an
    //     empty store is ADOPTED, never overwritten with the old envelope —
    //     and this window's own next save lands beside it.
    const first = await openPracticeApp({ now: CLOCK, initScript: LEGACY_RACE(envelope('item-old', 'Old localStorage item'), envelope('item-b', 'Saved by window B')) });
    try {
      await goTo(first, '/items/item-b', { arrival: 'Saved by window B' });
      expect((await stored(first)).items).toEqual(['item-b']);
      await first.page.getByRole('button', { name: 'Start a block' }).click();
      await persistedUntil(first, (s) => (s.state as Persisted).active?.itemId ?? '', (id) => id === 'item-b');
      await reload(first);
      expect(await stored(first)).toEqual({ items: ['item-b'], attachments: [], blocks: 0, active: 'item-b' });
      const isolated = await first.page.context().browser()!.newContext();
      try {
        const malformed = JSON.stringify({ version: 17, state: { db: { schemaVersion: 17, items: 'damaged' } } });
        await isolated.addInitScript(text => localStorage.setItem('practice-compass', text), malformed);
        const bad = await isolated.newPage();
        await bad.goto(first.origin);
        await bad.getByText('Your saved data couldn’t be loaded safely').waitFor();
        const untouched = await bad.evaluate(async () => {
          const db = await new Promise<IDBDatabase>(resolve => {
            const request = indexedDB.open('practice-compass');
            request.onsuccess = () => resolve(request.result);
          });
          const keys = await new Promise<IDBValidKey[]>(resolve => {
            const get = db.transaction('deviceState').objectStore('deviceState').getAllKeys();
            get.onsuccess = () => resolve(get.result);
          });
          db.close();
          return { keys, legacy: localStorage.getItem('practice-compass') };
        });
        expect(untouched).toEqual({ keys: [], legacy: malformed });
      } finally {
        await isolated.close();
      }
      expect(first.pageErrors.map((e) => e.message)).toEqual([]);
    } finally {
      await first.close();
    }
  }, 300_000);
});
