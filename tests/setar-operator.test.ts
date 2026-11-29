import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { applyDecision, outstanding, previewDecision, publicationStatus, retryPublication } from '../scripts/setar-operator.mjs';
import { PublishFailed } from '../scripts/setar-archive-maintenance.mjs';
import { scanToIndex } from '../scripts/scan-setar-classes.mjs';
import SOURCE from './fixtures/setar-lifecycle-source.json' with { type: 'json' };

// ---------------------------------------------------------------------------
// ac-8 — the operator boundary the Mac action drives, proved portably: the
// REAL adapter over the REAL maintenance writer and scanner, on a synthetic
// archive in a temporary folder, with an ISOLATED publisher standing in for
// the NAS job and GitHub (a substitute, said so: it records what it was
// given and can fail like the real one). The installed Finder action, the
// host-verified SSH hop and the production hand-off are the builder's
// separate native rehearsal (docs/nas-topology.md), never this file.
// ---------------------------------------------------------------------------

const run = promisify(execFile);
const S40 = 'session-40-29-09-2026';
const S41 = 'session-41-27-10-2026';
const NEW_PIECE = 'پیش-درامد-ابوعطا-لطفی';
const EBADI = 'چهارمضراب-چهارگاه-عبادی';
const MISNAMED = `${S40}/تمرین-من-نت-${EBADI}.mp4`;
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

function scratch() {
  const base = mkdtempSync(join(tmpdir(), 'setar-operator-'));
  const root = join(base, 'setar-classes');
  const state = join(base, 'private-state');
  mkdirSync(root);
  mkdirSync(state);
  writeFileSync(join(root, 'PIECES.csv'), SOURCE.registryBefore);
  writeFileSync(join(root, 'RENAME-LOG.csv'), SOURCE.renameLogBefore);
  for (const [path, size] of Object.entries(SOURCE.filesBefore)) {
    mkdirSync(join(root, dirname(path)), { recursive: true });
    writeFileSync(join(root, path), Buffer.alloc(size, path.length % 251));
  }
  return { root, state };
}
const media = (root: string) =>
  Object.fromEntries(
    readdirSync(root)
      .filter((n) => n.startsWith('session-'))
      .flatMap((d) => readdirSync(join(root, d)).filter((f) => !f.startsWith('.')).map((f) => [`${d}/${f}`, sha(readFileSync(join(root, d, f)))])),
  );
const declarations = (root: string) => ({ pieces: readFileSync(join(root, 'PIECES.csv'), 'utf8'), log: readFileSync(join(root, 'RENAME-LOG.csv'), 'utf8') });

/** The isolated publisher: the branch it holds, and how its next call behaves. */
function publisher() {
  const branch: { text: string | null; hash: string | null } = { text: null, hash: null };
  const mode = { next: 'ok' as 'ok' | 'refuse' | 'lost' };
  const calls: string[] = [];
  const publish = async (text: string, hash: string) => {
    calls.push(hash);
    const behave = mode.next;
    mode.next = 'ok';
    if (behave === 'refuse') throw new PublishFailed('the job refused before publishing', true);
    const unchanged = branch.hash === hash;
    branch.text = text;
    branch.hash = hash;
    // Published, then the connection dropped before the answer came back.
    if (behave === 'lost') throw new PublishFailed('the connection closed before the job answered', false);
    return { status: unchanged ? 'unchanged' : 'created' };
  };
  return { publish, branch, mode, calls };
}

describe('the Setar operator', () => {
  it('the operator submits only the confirmed archive decision and reports its publication state', async () => {
    const { root, state } = scratch();
    const git = publisher();
    const mediaBefore = media(root);

    // WHAT IS OUTSTANDING, by class: a name nobody registered, with its file;
    // a filename mistake that reads as a name; an unnamed demonstration with
    // the roster it would be attributed by. Exact registered names are absent.
    const open = outstanding(root);
    expect(open.classes.map((c) => [c.session, c.newNames.map((n) => [n.name, n.files]), c.unnamedDemos.map((d) => [d.file, d.roster])])).toEqual([
      [40, [[`نت-${EBADI}`, [MISNAMED]]], [[`${S40}/نمونه.mp4`, ['پیش-درامد-چهارگاه-فروتن', EBADI]]]],
      [41, [[NEW_PIECE, [`${S41}/نمونه-${NEW_PIECE}.mp4`]]], []],
    ]);
    expect(JSON.stringify(open.classes)).not.toContain('ضربی-سه-گاه-لطفی');
    // What a correction may name: the registry's own keys, nothing else.
    expect(open.registered).toEqual(['پیش-درامد-چهارگاه-فروتن', EBADI, 'ضربی-سه-گاه-لطفی'].sort());

    // A NEW PIECE, registered WITHOUT the roster: register is never consent to
    // it, so the class roster it shows is unchanged (empty).
    const bare = previewDecision(root, { kind: 'new-piece', piece: NEW_PIECE, inClass: 41 });
    expect([bare.action, bare.roster]).toEqual([{ kind: 'register', piece: NEW_PIECE }, []]);
    // …and WITH "taught in this class": the resulting roster is shown before confirming.
    const taught = previewDecision(root, { kind: 'new-piece', piece: NEW_PIECE, taughtInClass: 41 });
    expect([taught.action, taught.roster]).toEqual([{ kind: 'register', piece: NEW_PIECE, session: 41 }, [NEW_PIECE]]);
    // CANCEL: a preview writes nothing.
    expect([declarations(root), media(root)]).toEqual([{ pieces: SOURCE.registryBefore, log: SOURCE.renameLogBefore }, mediaBefore]);
    // LEAVE IT UNRESOLVED: nothing written, nothing published.
    expect(await applyDecision({ root, state, decision: { kind: 'leave' }, previewId: null, requestId: 'req-leave', publish: git.publish })).toEqual({
      status: 'left-unresolved',
      publication: { state: 'nothing-filed' },
    });

    // UNTRUSTED PUNCTUATION is data: refused as a name, never run or interpolated.
    for (const piece of ['پیش,درامد', 'a"b', 'x\ny', 'رنگ/شور']) expect(() => previewDecision(root, { kind: 'new-piece', piece })).toThrow(/exactly as the files spell it/);
    expect(() => previewDecision(root, { kind: 'correction', file: `${S40}/نمونه-$(touch pwned).mp4`, to: EBADI })).toThrow(/not in the archive/);
    expect(readdirSync(join(root, S40)).some((f) => f.includes('pwned'))).toBe(false);

    // CONFIRM the taught-in-class registration: exactly that row, published,
    // the publication confirmed at the very digest the scanner computes now.
    const first = await applyDecision({ root, state, decision: { kind: 'new-piece', piece: NEW_PIECE, taughtInClass: 41 }, previewId: taught.id, requestId: 'req-1', publish: git.publish });
    const indexNow = scanToIndex(root);
    expect(first).toMatchObject({ status: 'published', contentHash: indexNow.contentHash, publication: { state: 'confirmed', contentHash: indexNow.contentHash } });
    expect(declarations(root).pieces).toBe(`${SOURCE.registryBefore.replace(/\n?$/, '\n')}${NEW_PIECE},,,,,,,41,,\n`);
    expect(JSON.parse(git.branch.text!).contentHash).toBe(indexNow.contentHash);
    // The resulting scope: the piece exists, taught in class 41, its demonstration now attributed to it.
    expect(indexNow.pieces.find((p: { key: string }) => p.key === NEW_PIECE)?.sessions).toEqual([41]);
    expect(indexNow.sessions.find((s: { n: number }) => s.n === 41)?.resources.find((r: { path: string }) => r.path.endsWith(`${NEW_PIECE}.mp4`))?.pieces).toEqual([NEW_PIECE]);
    // A DUPLICATE of that request is answered from its record, never applied twice.
    const pieces1 = declarations(root).pieces;
    const again = await applyDecision({ root, state, decision: { kind: 'new-piece', piece: NEW_PIECE, taughtInClass: 41 }, previewId: taught.id, requestId: 'req-1', publish: git.publish });
    expect([again.duplicate, again.status, declarations(root).pieces, git.calls.length]).toEqual([true, 'published', pieces1, 1]);

    // STALE: a preview made before another change refuses, changing nothing.
    const correction = { kind: 'correction', file: MISNAMED, to: EBADI };
    const stalePreview = previewDecision(root, correction);
    writeFileSync(join(root, 'PIECES.csv'), `${pieces1}${'تکه-دیگر'},,,,,,,,,\n`);
    await expect(applyDecision({ root, state, decision: correction, previewId: stalePreview.id, requestId: 'req-stale', publish: git.publish })).rejects.toThrow(/changed since that preview/);
    writeFileSync(join(root, 'PIECES.csv'), pieces1);

    // A NAMED CORRECTION: one file renamed to name the chosen registered
    // piece — role and extension kept, bytes unchanged, logged — and nothing else.
    const fresh = previewDecision(root, correction);
    expect(fresh.action).toEqual({ kind: 'rename', from: MISNAMED, to: `${S40}/تمرین-من-${EBADI}.mp4` });
    // PUBLICATION PENDING: the job refuses; the change is filed, its publication unconfirmed.
    git.mode.next = 'refuse';
    const filed = await applyDecision({ root, state, decision: correction, previewId: fresh.id, requestId: 'req-2', publish: git.publish });
    expect([filed.status, filed.publication.state, filed.publication.next]).toEqual(['publish-failed', 'filed-unconfirmed', 'retry']);
    const mediaAfter = media(root);
    expect(mediaAfter[`${S40}/تمرین-من-${EBADI}.mp4`]).toBe(mediaBefore[MISNAMED]);
    expect(Object.keys(mediaAfter).sort()).toEqual(Object.keys(mediaBefore).map((p) => (p === MISNAMED ? `${S40}/تمرین-من-${EBADI}.mp4` : p)).sort());
    expect(declarations(root).log).toBe(`${SOURCE.renameLogBefore.replace(/\n?$/, '\n')}${MISNAMED},${S40}/تمرین-من-${EBADI}.mp4,\n`);
    // Nothing new may be applied over an unconfirmed publication: only a retry.
    const anotherPreview = previewDecision(root, { kind: 'roster', session: 41, pieces: [EBADI] });
    await expect(applyDecision({ root, state, decision: { kind: 'roster', session: 41, pieces: [EBADI] }, previewId: anotherPreview.id, requestId: 'req-3', publish: git.publish })).rejects.toThrow(/not yet published/);
    // DISCONNECTED AFTER PUBLICATION: the retry's job published but the answer was lost.
    git.mode.next = 'lost';
    const lost = await retryPublication({ root, state, publish: git.publish });
    expect([lost.status, lost.publication.state]).toEqual(['publish-failed', 'filed-unconfirmed']);
    expect(JSON.parse(git.branch.text!).contentHash).toBe(scanToIndex(root).contentHash);
    // REOPENED: status says unconfirmed; the retry finds it already published — confirmed, no new edit.
    expect(publicationStatus(state).state).toBe('filed-unconfirmed');
    const declared = declarations(root);
    const confirmed = await retryPublication({ root, state, publish: git.publish });
    expect([confirmed.status, confirmed.publication]).toEqual(['published', { state: 'confirmed', contentHash: scanToIndex(root).contentHash }]);
    expect(declarations(root)).toEqual(declared);
    await expect(retryPublication({ root, state, publish: git.publish })).rejects.toThrow(/already published/);

    // THE FIXED CLI ENTRY: data on stdin, JSON out; the decision never reaches a command line.
    const cli = (cmd: string, input = '') => {
      const child = run('node', [join(process.cwd(), 'scripts', 'setar-operator.mjs'), '--root', root, '--state', state, cmd], { encoding: 'utf8' });
      child.child.stdin!.end(input);
      return child.then((r) => JSON.parse(r.stdout));
    };
    expect(await cli('status')).toEqual({ state: 'confirmed', contentHash: scanToIndex(root).contentHash });
    const viaCli = await cli('preview', JSON.stringify({ kind: 'roster', session: 41, pieces: [EBADI] }));
    expect([viaCli.action, viaCli.roster]).toEqual([{ kind: 'roster', session: 41, pieces: [EBADI] }, [NEW_PIECE, EBADI]]);
    // The correction made class 40's files agree with its roster, so the scanner
    // now attributes its demonstration: nothing is outstanding any more.
    expect((await cli('outstanding')).classes).toEqual([]);
  });
});
