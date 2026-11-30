import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { applyDecision, outstanding, previewDecision, publisherReady, requestStatus, resumeRequest, retryPublication } from '../scripts/setar-operator.mjs';
import { copyFileSync } from 'node:fs';
import { applyMaintenance, planMaintenance, PublishFailed } from '../scripts/setar-archive-maintenance.mjs';
import { formatAssetStem, parseAssetStem, scanToIndex } from '../scripts/scan-setar-classes.mjs';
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
  mkdirSync(state, { mode: 0o700 });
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

    await expect(applyDecision({ root, state, decision: { kind: 'leave' }, previewId: 'another-preview', requestId: 'req-1', publish: git.publish })).rejects.toThrow(/another preview/);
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
    // EACH REQUEST KEEPS ITS OWN OUTCOME: repeating the confirmed first request
    // while the second is pending answers with the FIRST change's publication,
    // and resuming it retries nothing — the pending one is another request's.
    const repeatFirst = await applyDecision({ root, state, decision: { kind: 'new-piece', piece: NEW_PIECE, taughtInClass: 41 }, previewId: taught.id, requestId: 'req-1', publish: git.publish });
    expect([repeatFirst.duplicate, repeatFirst.publication]).toEqual([true, { state: 'confirmed', contentHash: first.contentHash }]);
    const callsAtSecond = git.calls.length;
    const resumedFirst = await resumeRequest({ root, state, publish: git.publish, requestId: 'req-1', previewId: taught.id });
    expect([resumedFirst.resumed, resumedFirst.state, git.calls.length - callsAtSecond, requestStatus(state, { requestId: 'req-2', previewId: fresh.id }).state]).toEqual([
      'already-known',
      'confirmed',
      0,
      'filed-unconfirmed',
    ]);
    // Nothing new may be applied over an unconfirmed publication: only a retry.
    const anotherPreview = previewDecision(root, { kind: 'roster', session: 41, pieces: [EBADI] });
    await expect(applyDecision({ root, state, decision: { kind: 'roster', session: 41, pieces: [EBADI] }, previewId: anotherPreview.id, requestId: 'req-3', publish: git.publish })).rejects.toThrow(/not yet published/);
    // DISCONNECTED AFTER PUBLICATION: the retry's job published but the answer was lost.
    git.mode.next = 'lost';
    const lost = await retryPublication({ root, state, publish: git.publish });
    expect([lost.status, lost.publication.state]).toEqual(['publish-failed', 'filed-unconfirmed']);
    const intended = scanToIndex(root).contentHash;
    expect(git.branch.hash).toBe(intended);
    // REOPENED: inspection first. The NAS journal alone cannot know that the
    // branch already holds it, so the request reads as filed and unconfirmed —
    // never "nothing was changed" — and resuming does publication ONLY: the
    // job finds the intended digest already there, makes no new commit, and
    // the publication that landed before the reply was lost is RECOGNISED.
    expect(requestStatus(state, { requestId: 'req-2', previewId: fresh.id })).toMatchObject({ state: 'filed-unconfirmed', applied: true });
    const declared = declarations(root);
    const callsBefore = git.calls.length;
    const resumed = await resumeRequest({ root, state, publish: git.publish, requestId: 'req-2', previewId: fresh.id });
    expect([resumed.resumed, resumed.status, resumed.publication, git.calls.length - callsBefore, git.branch.hash]).toEqual([
      'recognised',
      'published',
      { state: 'confirmed', contentHash: intended },
      1,
      intended,
    ]);
    expect(declarations(root)).toEqual(declared);
    // Reopened again, it is already known; a retry has nothing left to do; a request never applied says so.
    expect((await resumeRequest({ root, state, publish: git.publish, requestId: 'req-2', previewId: fresh.id })).resumed).toBe('already-known');
    // A duplicate after the resume keeps its recorded outcome but reports the publication as it is NOW.
    const dup = await applyDecision({ root, state, decision: correction, previewId: fresh.id, requestId: 'req-2', publish: git.publish });
    expect([dup.duplicate, dup.status, dup.publication, declarations(root)]).toEqual([true, 'publish-failed', { state: 'confirmed', contentHash: intended }, declared]);
    await expect(retryPublication({ root, state, publish: git.publish })).rejects.toThrow(/already published/);
    expect((await resumeRequest({ root, state, publish: git.publish, requestId: 'req-never', previewId: 'no-such-preview' })).resumed).toBe('not-applied');
    // A JOURNAL WRITTEN BY AN EARLIER VERSION (status "published", no
    // publication field) reads exactly as the writer reads it: confirmed.
    const older = mkdtempSync(join(tmpdir(), 'setar-operator-older-state-'));
    writeFileSync(join(older, 'journal.json'), JSON.stringify({ id: 'p-old', status: 'published', contentHash: 'c0ffee', rootId: 'r' }));
    expect(requestStatus(older, {})).toMatchObject({ state: 'confirmed', contentHash: 'c0ffee' });

    // THE FIXED CLI ENTRY: data on stdin, JSON out; the decision never reaches a command line.
    const home = mkdtempSync(join(tmpdir(), 'setar-operator-home-'));
    const cli = (cmd: string, input = '', stateDir = state) => {
      const child = run('node', [join(process.cwd(), 'scripts', 'setar-operator.mjs'), '--root', root, '--state', stateDir, cmd], {
        encoding: 'utf8',
        env: { ...process.env, PC_OPERATOR_HOME: home },
      });
      child.child.stdin!.end(input);
      return child.then(
        (r) => JSON.parse(r.stdout),
        (e: { stdout: string }) => JSON.parse(e.stdout),
      );
    };
    // ONE PRIVATE STATE FOLDER per archive: until it is established nothing
    // reads or writes a journal; once it is, another — even an empty one that
    // would report "nothing filed" — is refused, never a second journal.
    expect(await cli('status')).toEqual({ state: 'not-established' });
    expect(await cli('establish')).toEqual({ established: 'now' });
    expect(await cli('status')).toMatchObject({ state: 'confirmed', contentHash: scanToIndex(root).contentHash });
    const elsewhere = mkdtempSync(join(tmpdir(), 'setar-operator-other-state-'));
    for (const cmd of ['status', 'preflight', 'retry', 'resume', 'rollback']) {
      expect(await cli(cmd, '{}', elsewhere)).toMatchObject({ refused: true, error: expect.stringContaining('established private folder') });
    }
    expect(readdirSync(elsewhere)).toEqual([]);
    // THE HANDSHAKE the Mac checks before any change: this release's own module digests.
    const version = await cli('version');
    for (const f of ['setar-operator.mjs', 'setar-archive-maintenance.mjs', 'scan-setar-classes.mjs', 'publish-setar-index.mjs']) {
      expect(version.modules[f]).toBe(sha(readFileSync(join(process.cwd(), 'scripts', f))));
    }
    // NO USABLE PUBLISHER, NO CHANGE: a configured publisher that is not on
    // this machine — and a release folder holding only the four modules, with
    // none configured — refuse the apply BEFORE anything is written: no
    // declaration, no journal, nothing a Retry could not publish.
    const rosterDecision = { kind: 'roster', session: 41, pieces: [NEW_PIECE, EBADI] };
    const unpublishable = JSON.stringify({ decision: rosterDecision, previewId: previewDecision(root, rosterDecision).id, requestId: 'req-no-publisher' });
    const journalBefore = readFileSync(join(state, 'journal.json'), 'utf8');
    const declaredBefore = declarations(root);
    const viaMissing = await run('node', [join(process.cwd(), 'scripts', 'setar-operator.mjs'), '--root', root, '--state', state, 'apply'], {
      encoding: 'utf8',
      env: { ...process.env, PC_OPERATOR_HOME: home, PC_MAINT_PUBLISH: '/nonexistent/run-setar-index.sh' },
    }).then(
      (r) => JSON.parse(r.stdout),
      (e: { stdout: string }) => JSON.parse(e.stdout),
    );
    expect(viaMissing).toMatchObject({ refused: true, error: 'The configured publisher names /nonexistent/run-setar-index.sh, which is not on this NAS. Nothing was changed.' });
    for (const command of ['pc-no-such-publisher-20261130', state, `/bin/sh ${state}`]) {
      expect(() => publisherReady({ PC_MAINT_PUBLISH: command })).toThrow(/cannot be run/);
    }
    expect(publisherReady({ PC_MAINT_PUBLISH: 'sh' })).toEqual({ publisher: 'present' });
    for (const extra of ['root', 'state', 'publish', 'decision']) {
      expect(await cli('resume', JSON.stringify({ requestId: 'req-2', previewId: fresh.id, [extra]: 'another' }))).toMatchObject({ refused: true });
    }
    const release = mkdtempSync(join(tmpdir(), 'setar-operator-release-'));
    for (const f of ['setar-operator.mjs', 'setar-archive-maintenance.mjs', 'scan-setar-classes.mjs', 'publish-setar-index.mjs']) copyFileSync(join(process.cwd(), 'scripts', f), join(release, f));
    const releaseRun = (cmd: string, input = '') => {
      const env: NodeJS.ProcessEnv = { ...process.env, PC_OPERATOR_HOME: home };
      delete env.PC_MAINT_PUBLISH;
      const child = run('node', [join(release, 'setar-operator.mjs'), '--root', root, '--state', state, cmd], { encoding: 'utf8', env });
      child.child.stdin!.end(input);
      return child.then(
        (r) => JSON.parse(r.stdout),
        (e: { stdout: string }) => JSON.parse(e.stdout),
      );
    };
    // The same four modules in a fresh release still identify this request.
    // Moving just the scanner changes the handshake, restoring it recovers the original.
    const scanner = join(release, 'scan-setar-classes.mjs');
    const original = readFileSync(scanner);
    writeFileSync(scanner, Buffer.concat([original, Buffer.from('\n// replaced after installation\n')]));
    expect(await releaseRun('version')).not.toEqual(version);
    writeFileSync(scanner, original);
    expect(await releaseRun('version')).toEqual(version);
    expect(await releaseRun('status', JSON.stringify({ requestId: 'req-2', previewId: fresh.id }))).toEqual(
      await cli('status', JSON.stringify({ requestId: 'req-2', previewId: fresh.id })),
    );
    expect(await releaseRun('preflight')).toMatchObject({ refused: true, error: expect.stringContaining('This release has no publisher') });
    expect(await releaseRun('apply', unpublishable)).toMatchObject({ refused: true, error: expect.stringContaining('This release has no publisher') });
    expect([readFileSync(join(state, 'journal.json'), 'utf8'), declarations(root), (await cli('status', JSON.stringify({ requestId: 'req-no-publisher' }))).request]).toEqual([journalBefore, declaredBefore, null]);
    const viaCli = await cli('preview', JSON.stringify({ kind: 'roster', session: 41, pieces: [EBADI] }));
    expect([viaCli.action, viaCli.roster]).toEqual([{ kind: 'roster', session: 41, pieces: [EBADI] }, [NEW_PIECE, EBADI]]);
    // The correction made class 40's files agree with its roster, so the scanner
    // now attributes its demonstration: nothing is outstanding any more.
    expect((await cli('outstanding')).classes).toEqual([]);

    // A LATER CHANGE MADE BY HAND (the runbook's route), its publication
    // pending: resuming the confirmed correction is known, never a retry of
    // the hand-made change it never saw — that one waits for its own retry.
    const byHand = { kind: 'roster', session: 41, pieces: [NEW_PIECE, EBADI] };
    git.mode.next = 'refuse';
    expect((await applyMaintenance({ root, state, action: byHand, previewId: planMaintenance(root, byHand).id, publish: git.publish })).status).toBe('publish-failed');
    for (const command of ['rollback', 'retry']) {
      const refused = await cli(command, JSON.stringify({ journal: 'the previously shown occurrence' }));
      expect(refused).toMatchObject({ refused: true, error: expect.stringContaining('moved since it was shown') });
    }
    const callsAtHand = git.calls.length;
    const resumedOld = await resumeRequest({ root, state, publish: git.publish, requestId: 'req-2', previewId: fresh.id });
    expect([resumedOld.resumed, resumedOld.state, git.calls.length - callsAtHand, requestStatus(state, {}).state]).toEqual(['already-known', 'superseded', 0, 'filed-unconfirmed']);
  });
});

describe('the Setar operator', () => {
  it('offers every class decision and keeps a corrected file\'s role and part', async () => {
    const { root, state } = scratch();
    // FIRST ESTABLISHMENT: a folder with no journal of this archive is not
    // taken on trust — the real one may hold a pending change — unless the
    // owner says it is new.
    const home = mkdtempSync(join(tmpdir(), 'setar-operator-home-'));
    const establish = (env: Record<string, string>) =>
      run('node', [join(process.cwd(), 'scripts', 'setar-operator.mjs'), '--root', root, '--state', state, 'establish'], { encoding: 'utf8', env: { ...process.env, PC_OPERATOR_HOME: home, ...env } }).then(
        (r) => JSON.parse(r.stdout),
        (e: { stdout: string }) => JSON.parse(e.stdout),
      );
    expect(await establish({})).toMatchObject({ refused: true, error: expect.stringContaining('holds no journal of this archive') });
    // "New" is never a folder that already holds ANOTHER archive's journal.
    writeFileSync(join(state, 'journal.json'), JSON.stringify({ id: 'p-elsewhere', status: 'applied', publication: 'pending', rootId: 'another-archive' }));
    expect(await establish({ PC_OPERATOR_NEW_STATE: '1' })).toMatchObject({ refused: true, error: expect.stringContaining('already holds another archive’s journal') });
    rmSync(join(state, 'journal.json'));
    expect(await establish({ PC_OPERATOR_NEW_STATE: '1' })).toEqual({ established: 'now' });
    // A registered piece in a class whose roster lacks it; a misspelled name
    // split over two numbered demonstration parts.
    const TYPO = `${EBADI}ی`;
    writeFileSync(join(root, S41, `نت-${EBADI}.pdf`), Buffer.from('synthetic notation'));
    writeFileSync(join(root, S40, `نمونه-${TYPO}-1.mp4`), Buffer.alloc(16, 1));
    writeFileSync(join(root, S40, `نمونه-${TYPO}-2.mp4`), Buffer.alloc(16, 2));
    const open = outstanding(root);
    const c40 = open.classes.find((c: { session: number }) => c.session === 40);
    const c41 = open.classes.find((c: { session: number }) => c.session === 41);
    // A ROSTER-ONLY question is offered with the class's whole current roster.
    expect([c41.roster, c41.rosterGaps.map((g: { piece: string; files: string[] }) => [g.piece, g.files])]).toEqual([[], [[EBADI, [`${S41}/نت-${EBADI}.pdf`]]]]);
    const rosterAnswer = previewDecision(root, { kind: 'roster', session: 41, pieces: [...c41.roster, EBADI] });
    expect([rosterAnswer.action, rosterAnswer.roster]).toEqual([{ kind: 'roster', session: 41, pieces: [EBADI] }, [EBADI]]);
    // An unnamed demonstration comes with its class's roster, so a roster answer can name it.
    expect(c40.unnamedDemos.map((d: { roster: string[] }) => d.roster)).toEqual([c40.roster]);
    // A CORRECTION renames the piece only: role and part number kept, so two parts never converge.
    expect(c40.newNames.find((n: { name: string }) => n.name === TYPO).files).toEqual([`${S40}/نمونه-${TYPO}-1.mp4`, `${S40}/نمونه-${TYPO}-2.mp4`]);
    const part2 = previewDecision(root, { kind: 'correction', file: `${S40}/نمونه-${TYPO}-2.mp4`, to: EBADI });
    const part1 = previewDecision(root, { kind: 'correction', file: `${S40}/نمونه-${TYPO}-1.mp4`, to: EBADI });
    expect([part1.action.to, part2.action.to]).toEqual([`${S40}/نمونه-${EBADI}-1.mp4`, `${S40}/نمونه-${EBADI}-2.mp4`]);
    // A destination that already exists is refused by the writer, never overwritten.
    writeFileSync(join(root, S40, `نمونه-${EBADI}-2.mp4`), Buffer.alloc(16, 3));
    expect(() => previewDecision(root, { kind: 'correction', file: `${S40}/نمونه-${TYPO}-2.mp4`, to: EBADI })).toThrow(/already exists/);
    // ONE NEW NAME IN TWO CLASSES: once it is registered (taught in class 41),
    // the question about class 40 is no longer "a new piece?" — the premise
    // moved — but whether class 40 taught the registered piece: the decision
    // a Finder refresh offers next, and the one a register could not answer.
    const scratch2 = scratch();
    writeFileSync(join(scratch2.root, S40, `نت-${NEW_PIECE}.pdf`), Buffer.from('synthetic score'));
    const both = outstanding(scratch2.root);
    expect(both.classes.filter((c: { newNames: { name: string }[] }) => c.newNames.some((n) => n.name === NEW_PIECE)).map((c: { session: number }) => c.session)).toEqual([40, 41]);
    const reg = previewDecision(scratch2.root, { kind: 'new-piece', piece: NEW_PIECE, taughtInClass: 41 });
    const git2 = { publish: async () => ({ status: 'created' }) };
    expect((await applyDecision({ root: scratch2.root, state: scratch2.state, decision: { kind: 'new-piece', piece: NEW_PIECE, taughtInClass: 41 }, previewId: reg.id, requestId: 'two-1', publish: git2.publish })).status).toBe('published');
    const after = outstanding(scratch2.root).classes.find((c: { session: number }) => c.session === 40);
    expect([after.newNames.map((n: { name: string }) => n.name), after.rosterGaps.map((g: { piece: string }) => g.piece)]).toEqual([[`نت-${EBADI}`], [NEW_PIECE]]);
    const taught40 = previewDecision(scratch2.root, { kind: 'roster', session: 40, pieces: [...after.roster, NEW_PIECE] });
    expect(taught40.roster).toEqual([...after.roster, NEW_PIECE].sort());
    // The grammar's inverse round-trips every shape: role alone, role-piece, role-part, role-piece-part.
    for (const stem of ['ضبط-کلاس', 'ضبط-کلاس-2', 'نمونه-1', `نمونه-${EBADI}`, `تمرین-من-${EBADI}-3`, `تصحیح-${EBADI}`]) {
      expect(formatAssetStem(parseAssetStem(stem))).toBe(stem);
    }
  });
});

describe('the Mac launcher', () => {
  it('accepts the documented configuration and refuses a change it cannot match to its release', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'setar-launcher-'));
    // A copy of the launcher with NO release record beside it, as a broken or half-done install would leave.
    const launcher = join(dir, 'setar-operator.sh');
    writeFileSync(launcher, readFileSync(join(process.cwd(), 'scripts', 'setar-operator.sh')));
    const conf = join(dir, 'setar-operator.conf');
    // Every key docs/nas-topology.md documents — synthetic values, never real hosts or roots.
    writeFileSync(
      conf,
      [
        'PC_NAS_HOST=nas.invalid',
        'PC_NAS_ACCOUNT=operator',
        'PC_KEYCHAIN_ACCOUNT=Operator',
        'PC_REMOTE_NODE=/opt/node/bin/node',
        'PC_REMOTE_DIR=/home/operator/setar-releases/one',
        'PC_REMOTE_RELEASES=/home/operator/setar-releases',
        'PC_ARCHIVE_ROOT=/archive/setar-classes',
        'PC_STATE_DIR=/home/operator/setar-state',
        'PC_REMOTE_PUBLISH=sudo -n -u indexer /bin/sh /runtime/run-setar-index.sh',
        '',
      ].join('\n'),
    );
    const sh = (cmd: string, file = conf) =>
      run('sh', [launcher, cmd], { encoding: 'utf8', env: { ...process.env, PC_OPERATOR_CONF: file } }).then(
        (r) => JSON.parse(r.stdout.trim().split('\n').pop()!),
        (e: { stdout: string }) => JSON.parse(e.stdout.trim().split('\n').pop()!),
      );
    expect(await sh('check')).toEqual({ ok: true, releases: true, publish: true });
    // A line it does not understand is refused, never executed.
    const bad = join(dir, 'bad.conf');
    writeFileSync(bad, `${readFileSync(conf, 'utf8')}PATH=/tmp/evil\n`);
    expect(await sh('check', bad)).toEqual({ refused: true, error: 'The operator configuration has a line it does not understand.' });
    // No release record: every change is refused BEFORE any connection is made.
    for (const cmd of ['apply', 'retry', 'resume', 'rollback-change']) {
      expect(await sh(cmd)).toEqual({ refused: true, error: 'This installation records no NAS release, so no change is sent. Install it again (setar-operator.sh install).' });
    }
    // NO PUBLISHER CONFIGURED: a release folder holds only the four modules,
    // so nothing installs and no change is sent — before any connection (the
    // host does not even resolve).
    const unpublished = join(dir, 'unpublished.conf');
    writeFileSync(unpublished, readFileSync(conf, 'utf8').replace(/^PC_REMOTE_PUBLISH=.*\n/m, ''));
    expect(await sh('check', unpublished)).toEqual({ ok: true, releases: true, publish: false });
    expect(await sh('install', unpublished)).toEqual({ refused: true, error: 'The operator configuration lacks PC_REMOTE_PUBLISH, the command that publishes the archive index; nothing was installed.' });
    for (const cmd of ['apply', 'retry', 'resume', 'rollback-change']) {
      expect(await sh(cmd, unpublished)).toEqual({ refused: true, error: 'The operator configuration lacks PC_REMOTE_PUBLISH, so a change could never be published; nothing was sent.' });
    }
  });

  // The pending-note gates use macOS's own lockf and plutil, so ubuntu CI skips
  // this case; the Check on the owner's Mac runs it. The installed shell over
  // SSH is the native rehearsal in docs/nas-topology.md.
  it.runIf(process.platform === 'darwin')('a pending recovery note survives every refused release switch before any connection', async () => {
    const home = mkdtempSync(join(tmpdir(), 'setar-launcher-home-'));
    const support = join(home, 'Library', 'Application Support', 'PracticeCompass');
    mkdirSync(support, { recursive: true });
    const launcher = join(process.cwd(), 'scripts', 'setar-operator.sh');
    const conf = join(support, 'setar-operator.conf');
    // nas.invalid never resolves: a gate that let a case through ends in the NAS step's own refusal instead.
    writeFileSync(
      conf,
      [
        'PC_NAS_HOST=nas.invalid',
        'PC_NAS_ACCOUNT=operator',
        'PC_KEYCHAIN_ACCOUNT=Operator',
        'PC_REMOTE_NODE=/opt/node/bin/node',
        'PC_REMOTE_DIR=/home/operator/setar-releases/one',
        'PC_REMOTE_RELEASES=/home/operator/setar-releases',
        'PC_ARCHIVE_ROOT=/archive/setar-classes',
        'PC_STATE_DIR=/home/operator/setar-state',
        'PC_REMOTE_PUBLISH=sudo -n -u indexer /bin/sh /runtime/run-setar-index.sh',
        '',
      ].join('\n'),
    );
    const sh = (cmd: string) =>
      run('sh', [launcher, cmd], { encoding: 'utf8', env: { ...process.env, HOME: home, PC_OPERATOR_CONF: conf } }).then(
        (r) => JSON.parse(r.stdout.trim().split('\n').pop()!),
        (e: { stdout: string }) => JSON.parse(e.stdout.trim().split('\n').pop()!),
      );
    const { destination } = await sh('destination');
    const note = join(support, 'setar-operator-pending.json');
    const writeNote = (target: string) => writeFileSync(note, JSON.stringify({ previewId: 'preview-1', requestId: 'request-1', destination: target }));
    const apps = join(home, 'Applications');
    const untouched = () => [readFileSync(note, 'utf8'), readFileSync(conf, 'utf8'), readdirSync(home).includes('Applications') ? readdirSync(apps).sort() : null];

    // THE APP IS OPEN: its flock(2) on the shared lock refuses install AND rollback.
    writeNote(destination);
    const before = untouched();
    const holder = execFile('perl', ['-MFcntl=:flock', '-e', 'open F,">>",shift; flock F,LOCK_EX or die; $|=1; print "held\\n"; sleep 30', join(support, 'setar-operator.lock')]);
    await new Promise((ready) => holder.stdout!.once('data', ready));
    try {
      for (const cmd of ['install', 'rollback']) {
        expect(await sh(cmd)).toEqual({ refused: true, error: 'Setar classes is open. Close it before switching releases.' });
      }
    } finally {
      holder.kill();
      await new Promise((done) => holder.once('exit', done));
    }
    expect(untouched()).toEqual(before);

    // A NOTE FROM ANOTHER ARCHIVE CONNECTION: only its original connection may recover it.
    writeNote('a-different-connection');
    const elsewhere = untouched();
    expect(await sh('install')).toEqual({ refused: true, error: 'Restore the pending change\'s original archive connection and use its matching installer. The recovery note was kept.' });
    expect(untouched()).toEqual(elsewhere);

    // THIS CONNECTION, BUT NO INSTALLED RELEASE RECORD to compare the new release with.
    writeNote(destination);
    const unbound = untouched();
    expect(await sh('install')).toEqual({ refused: true, error: 'The installed release record is needed to recover the pending change.' });
    // Rollback never moves the pair while a change is pending.
    expect(await sh('rollback')).toEqual({ refused: true, error: 'A change is pending. Repair the installed pair with its matching installer and reopen Setar classes before rolling back.' });
    expect(untouched()).toEqual(unbound);

    // CONTROL: with its release record present the same note passes every gate and
    // reaches the NAS, which does not resolve; the app and the note stay as they were.
    const resources = join(apps, 'Setar classes.app', 'Contents', 'Resources');
    mkdirSync(resources, { recursive: true });
    writeFileSync(join(resources, 'release.json'), '{"modules":{}}\n');
    writeFileSync(join(resources, '..', 'Info.plist'), '<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>local.practice-compass.setar-classes</string></dict></plist>');
    const bound = untouched();
    expect(await sh('install')).toEqual({ refused: true, error: 'Could not create a new release in the owner-only NAS releases folder. The installed app is unchanged.' });
    expect(untouched()).toEqual(bound);
  });

  // The REAL install and rollback, with the REAL compiled --switch-app swap, in a temporary home on this Mac.
  // The one substitute, said so: the launcher copy's /usr/bin/ssh runs each remote command line here, so the
  // "NAS" is this Mac running each release's real four modules under the real Node. Every release is built from
  // the same files and answers `version` identically, so no name, time or digest tells them apart; only the
  // release folder does. The SSH hop itself is the native run in docs/nas-topology.md.
  it.runIf(process.platform === 'darwin')('a release rollback restores only the pair the live app replaced', async () => {
    const base = mkdtempSync(join(tmpdir(), 'setar-release-'));
    const home = join(base, 'home');
    const support = join(home, 'Library', 'Application Support', 'PracticeCompass');
    mkdirSync(support, { recursive: true });
    const apps = join(home, 'Applications');
    const live = join(apps, 'Setar classes.app');
    const [src, bin, nasBin, releases] = ['release', 'bin', 'nas-bin', 'releases'].map((d) => join(base, d));
    for (const d of [src, bin, nasBin, releases]) mkdirSync(d, { mode: 0o700 });
    chmodSync(releases, 0o700);
    for (const f of ['setar-operator.mjs', 'setar-archive-maintenance.mjs', 'scan-setar-classes.mjs', 'publish-setar-index.mjs', 'setar-operator.swift']) {
      copyFileSync(join(process.cwd(), 'scripts', f), join(src, f));
    }
    const exe = (path: string, body: string) => (writeFileSync(path, `#!/bin/sh\n${body}\n`), chmodSync(path, 0o755));
    writeFileSync(join(src, 'setar-operator.sh'), readFileSync(join(process.cwd(), 'scripts', 'setar-operator.sh'), 'utf8').replaceAll('/usr/bin/ssh', join(bin, 'ssh')));
    exe(join(bin, 'ssh'), `for a; do last=$a; done\nPATH='${nasBin}':"$PATH" exec /bin/sh -c "$last"`);
    exe(join(nasBin, 'stat'), 'exec /usr/bin/stat -f %Lp "$3"'); // the NAS's GNU `stat -c %a <path>`
    const clock = join(base, 'clock');
    exe(join(bin, 'date'), `exec cat '${clock}'`); // the launcher's only clock, set per step below
    const { root, state } = scratch();
    const publisher = join(base, 'publish.sh');
    writeFileSync(publisher, 'exit 1\n'); // checked as present, never run here
    const conf = join(support, 'setar-operator.conf');
    writeFileSync(
      conf,
      [
        'PC_NAS_HOST=nas.invalid',
        'PC_NAS_ACCOUNT=operator',
        'PC_KEYCHAIN_ACCOUNT=Operator',
        `PC_REMOTE_NODE=${process.execPath}`,
        `PC_REMOTE_DIR=${join(releases, 'none')}`,
        `PC_REMOTE_RELEASES=${releases}`,
        `PC_ARCHIVE_ROOT=${root}`,
        `PC_STATE_DIR=${state}`,
        `PC_REMOTE_PUBLISH=/bin/sh ${publisher}`,
        '',
      ].join('\n'),
    );
    const sh = (cmd: string, at: string) => {
      writeFileSync(clock, `${at}\n`);
      const env = { ...process.env, HOME: home, PC_OPERATOR_CONF: conf, PC_NEW_STATE: '1', PATH: `${bin}:${process.env.PATH}` };
      return run('sh', [join(src, 'setar-operator.sh'), cmd], { encoding: 'utf8', env }).then(
        (r) => JSON.parse(r.stdout.trim().split('\n').pop()!),
        (e: { stdout: string }) => JSON.parse(e.stdout.trim().split('\n').pop()!),
      );
    };
    const resources = (bundle: string) => join(bundle, 'Contents', 'Resources');
    const releaseOf = (bundle: string) => readFileSync(join(resources(bundle), 'release-dir'), 'utf8').trim();
    const tree = (dir: string) =>
      readdirSync(dir, { recursive: true, withFileTypes: true })
        .map((e) => {
          const path = join(e.parentPath, e.name);
          const payload = e.isFile() ? sha(readFileSync(path)) : e.isSymbolicLink() ? readlinkSync(path) : '';
          return [relative(dir, path), lstatSync(path).mode, payload];
        })
        .sort();
    const shelf = () => Object.fromEntries(readdirSync(apps, { withFileTypes: true }).filter((e) => e.name.endsWith('.app')).map((e) => {
      const path = join(apps, e.name);
      return [e.name, e.isSymbolicLink() ? readlinkSync(path) : tree(path)];
    }));
    const named = (prefix: string) => readdirSync(apps).filter((n) => n.startsWith(prefix));
    const snapshot = () => [shelf(), readFileSync(conf)];
    const rollbackRefused = async (error: string) => {
      const before = snapshot();
      expect(await sh('rollback', '20261204-090000')).toEqual({ refused: true, error });
      expect(snapshot()).toEqual(before);
    };
    try {
      // A: the first install, so nothing before it; then given an OLDER launcher (no --switch-app), which reads
      // its release from the configuration.
      expect(await sh('install', '20261201-090000')).toMatchObject({ installed: live });
      const rA = releaseOf(live);
      const wrongConf = readFileSync(conf, 'utf8');
      const alignedConf = wrongConf.replace(`PC_REMOTE_DIR=${join(releases, 'none')}\n`, `PC_REMOTE_DIR=${rA}\n`);
      writeFileSync(conf, alignedConf);
      writeFileSync(join(resources(live), 'setar-operator.sh'), '#!/bin/sh\nsed -n "s/^PC_REMOTE_DIR=//p" "$PC_OPERATOR_CONF"\n');
      const treeA = tree(live);
      // B replaces A. The real swap leaves A whole, byte for byte, at its kept path.
      expect(await sh('install', '20261202-090000')).toMatchObject({ installed: live });
      const rB = releaseOf(live);
      const [keptA] = named('Setar classes (kept ');
      expect([keptA.startsWith('Setar classes (kept 20261202-090000-'), tree(join(apps, keptA))]).toEqual([true, treeA]);
      const treeB = tree(live);
      // C replaces B with the clock set back a year: B's kept name now sorts BEFORE A's.
      expect(await sh('install', '20260101-090000')).toMatchObject({ installed: live });
      const rC = releaseOf(live);
      const [keptB] = named('Setar classes (kept ').filter((n) => n !== keptA);
      expect([keptB < keptA, tree(join(apps, keptB))]).toEqual([true, treeB]);
      // D never switches (the live app made unswappable). Its candidate, valid on the NAS, is then left under
      // the NEWEST kept name, as an interrupted install or a failed relabel leaves it.
      await run('chflags', ['uchg', live]);
      expect(await sh('install', '20261203-090000')).toEqual({ refused: true, error: 'The installed app could not be switched. Its previous release is still active.' });
      await run('chflags', ['nouchg', live]);
      expect(releaseOf(live)).toBe(rC);
      const [neverInstalled] = named('Setar classes (not installed ');
      const rD = releaseOf(join(apps, neverInstalled));
      renameSync(join(apps, neverInstalled), join(apps, 'Setar classes (kept 99991231-235959-1).app'));
      const version = (rel: string) => run(process.execPath, [join(rel, 'setar-operator.mjs'), 'version'], { encoding: 'utf8' }).then((r) => r.stdout);
      expect(new Set(await Promise.all([rA, rB, rC, rD].map(version))).size).toBe(1);

      // A valid bundle identifier and an identical NAS answer cannot authenticate a changed Mac payload.
      const prior = join(apps, keptB);
      const launcher = join(resources(prior), 'setar-operator.sh');
      const original = readFileSync(launcher);
      const macRefusal = 'The kept Mac app no longer matches the one the installed app replaced; nothing was changed.';
      writeFileSync(launcher, Buffer.concat([original, Buffer.from('\n# changed after install\n')]));
      await rollbackRefused(macRefusal);
      writeFileSync(launcher, original);
      renameSync(launcher, join(base, 'kept-launcher'));
      await rollbackRefused(macRefusal);
      symlinkSync(join(base, 'kept-launcher'), launcher);
      await rollbackRefused(macRefusal);
      rmSync(launcher);
      renameSync(join(base, 'kept-launcher'), launcher);
      chmodSync(launcher, 0o700);
      await rollbackRefused(macRefusal);
      chmodSync(launcher, 0o755);

      const saved = join(base, 'held-bundle');
      for (const [slot, error] of [
        [prior, 'The kept app is linked; nothing was changed.'],
        [live, 'The installed app is linked; nothing was changed.'],
      ]) {
        renameSync(slot, saved);
        symlinkSync(saved, slot);
        await rollbackRefused(error);
        rmSync(slot);
        renameSync(saved, slot);
      }
      const liveRecord = join(resources(live), 'replaced');
      const recordB = readFileSync(liveRecord, 'utf8');
      const [, , digestB] = recordB.trimEnd().split('\n');
      writeFileSync(liveRecord, `Setar classes.app\n${rC}\n${digestB}\n`);
      await rollbackRefused("The installed app's record of the pair it replaced is not readable; nothing was changed.");
      writeFileSync(liveRecord, `${keptB}\n${rB}\n`);
      await rollbackRefused(macRefusal);
      writeFileSync(liveRecord, recordB);

      // Sibling: credible Mac bytes cannot make up for a changed module in the exact NAS folder.
      const remoteModule = join(rB, 'setar-operator.mjs');
      const moduleBytes = readFileSync(remoteModule);
      writeFileSync(remoteModule, Buffer.concat([moduleBytes, Buffer.from('\n// changed after install\n')]));
      await rollbackRefused("The kept app's NAS release no longer answers as recorded; nothing was changed.");
      writeFileSync(remoteModule, moduleBytes);

      // Rollback 1 follows C's record to B: never the newest name (D), never the newest time (A).
      expect(await sh('rollback', '20261204-090000')).toEqual({ restored: live, release: rB });
      expect(tree(live)).toEqual(treeB);
      expect(readFileSync(conf, 'utf8')).toBe(alignedConf);
      // C, just replaced, is then put back under a newer kept name still, as a failed relabel or an interrupted
      // rollback leaves it.
      const [rolledBack] = named('Setar classes (rolled back ');
      expect(releaseOf(join(apps, rolledBack))).toBe(rC);
      renameSync(join(apps, rolledBack), join(apps, 'Setar classes (kept 99991231-235959-2).app'));
      // A's older launcher needs the shared setting. A refusal with a different setting and a real
      // rename failure with the right setting both preserve the live and kept trees and config bytes.
      await run('chflags', ['uchg', live]);
      writeFileSync(conf, wrongConf);
      await rollbackRefused('The kept app needs a different shared NAS release setting; nothing was changed.');
      writeFileSync(conf, alignedConf);
      await rollbackRefused('The installed app could not be switched. Its previous release is still active.');
      await run('chflags', ['nouchg', live]);
      // Rollback 2 follows B's record further back to A, with the release setting already aligned.
      expect(await sh('rollback', '20261205-090000')).toEqual({ restored: live, release: rA });
      expect(tree(live)).toEqual(treeA);
      expect(readFileSync(conf, 'utf8')).toBe(alignedConf);
      const legacy = await run(join(resources(live), 'setar-operator.sh'), { env: { ...process.env, PC_OPERATOR_CONF: conf } });
      expect(legacy.stdout.trim()).toBe(rA);
      // The supported installer entry still refuses beside C and D, even after restoring a pre-record launcher.
      expect(named('Setar classes (kept ').map((n) => releaseOf(join(apps, n))).sort()).toEqual([rC, rD].sort());
      await rollbackRefused('The installed app records no pair it replaced (it was the first, or installed before this record existed), so there is nothing to put back; nothing was changed.');
      // A record still has to hold: the kept bundle it names must be there, be this action and record the release
      // folder written beside its name. Each refusal changes nothing.
      mkdirSync(join(apps, 'Setar classes (kept foreign).app', 'Contents'), { recursive: true });
      const record = join(resources(live), 'replaced');
      for (const [text, error] of [
        [`Setar classes (kept 99991231-235959-1).app\n${rA}\n${digestB}\n`, 'The kept app is not the pair the installed app replaced; nothing was changed.'],
        [`../Applications/Setar classes (kept 99991231-235959-1).app\n${rD}\n`, "The installed app's record of the pair it replaced is not readable; nothing was changed."],
        [`Setar classes (kept 20261130-052709-42826).app\n${rA}\n`, 'The pair the installed app replaced is no longer where it was kept; nothing was changed.'],
        [`Setar classes (kept foreign).app\n${rA}\n`, 'The kept copy is not this action; nothing was changed.'],
      ]) {
        writeFileSync(record, text);
        await rollbackRefused(error);
      }
    } finally {
      await run('chflags', ['-R', 'nouchg', base]).catch(() => undefined);
      rmSync(base, { recursive: true, force: true });
    }
  }, 120_000);
});
