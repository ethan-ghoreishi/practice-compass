#!/usr/bin/env node
// The Setar archive OPERATOR: the one fixed entry the Mac's "Setar classes"
// action runs, over SSH, on the NAS — so a genuine piece or roster decision
// needs no Terminal, no CSV and no typed path.
//
//   node setar-operator.mjs --root <archive> --state <private dir> outstanding
//   node setar-operator.mjs --root <archive> --state <dir> preview   < decision.json
//   node setar-operator.mjs --root <archive> --state <dir> apply     < {decision, previewId, requestId}
//   node setar-operator.mjs --root <archive> --state <dir> status    [< {requestId, previewId}]
//   node setar-operator.mjs --root <archive> --state <dir> retry
//   node setar-operator.mjs --root <archive> --state <dir> resume    < {requestId, previewId}
//   node setar-operator.mjs --root <archive> --state <dir> rollback
//   node setar-operator.mjs --root <archive> --state <dir> preflight
//   node setar-operator.mjs --root <archive> --state <dir> establish
//   node setar-operator.mjs --root <archive> --state <dir> version
//
// It is an ADAPTER and nothing more. What is outstanding comes from the
// scanner's own attention report; every decision becomes exactly ONE action
// of the existing maintenance writer (setar-archive-maintenance.mjs), which
// previews, applies by preview id, keeps its private rollback copy and
// journal, validates and publishes through the existing job. No second
// catalogue, no grammar of its own, no bulk transaction. Everything untrusted —
// a filename, a piece key, a choice — arrives as JSON DATA on stdin and is
// never put on a command line or into a shell. Output is JSON on stdout.
// Node stdlib only.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { accessSync, constants, existsSync, statSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { applyMaintenance, inspectPrivateState, DEFAULT_RUNNER, planMaintenance, publishWithRunner, recordedJournal, recoveryToken, Refusal, retryMaintenance, rollbackMaintenance } from './setar-archive-maintenance.mjs';
import { attentionReport, buildIndex, fileExt, formatAssetStem, parseAssetStem, parseRegistry, parseSessionFolderName, readStableSource } from './scan-setar-classes.mjs';

/**
 * What needs the owner, grouped by CLASS: a name the registry does not know
 * (with its files), a registered piece the files show in a class its roster
 * does not list, and an unnamed demonstration with the roster it would be
 * attributed by. Exact registered names are not here — they follow the
 * scanner by themselves.
 */
export function outstanding(root) {
  const source = readStableSource(resolve(root));
  const r = attentionReport(source);
  // Each class's roster as the registry declares it now — so a roster answer
  // says the WHOLE resulting roster, never only the piece being added.
  const rosters = parseRegistry(source.registryText);
  const classes = new Map();
  const at = (n) => {
    if (!classes.has(n)) classes.set(n, { session: n, roster: rosters.filter((p) => p.sessions.includes(n)).map((p) => p.key), newNames: [], rosterGaps: [], unnamedDemos: [] });
    return classes.get(n);
  };
  for (const id of r.newIdentities) {
    for (const s of id.seen) at(s.session).newNames.push({ name: id.key, roles: s.roles, files: id.files.filter((f) => parseSessionFolderName(f.split('/')[0])?.n === s.session) });
  }
  for (const c of r.rosterCandidates) for (const n of c.missing) at(n).rosterGaps.push({ piece: c.key, files: c.files.filter((f) => parseSessionFolderName(f.split('/')[0])?.n === n) });
  for (const d of r.unattributedDemos) at(d.session).unnamedDemos.push({ file: d.path, roster: d.roster });
  // The registered pieces a correction or a roster answer may name — the registry's own keys, never a guess at which one is meant.
  const registered = buildIndex(source).pieces.map((p) => p.key);
  return { contentHash: r.contentHash, classes: [...classes.values()].sort((a, b) => a.session - b.session), registered };
}

/**
 * The ONE maintenance action a musical decision means — or null for "leave it
 * unresolved", which writes nothing and keeps the class material usable.
 *
 *  - `new-piece`: register the name exactly as the files spell it. The class
 *    roster changes ONLY when the owner also said it was taught in that class
 *    (`taughtInClass`); registering is never consent to a roster. `inClass`
 *    names the class whose question this answers, for showing its roster.
 *  - `correction`: the file names an existing piece wrongly — rename that one
 *    file so it names the chosen registered piece, its role, part number and
 *    extension kept (`formatAssetStem`, the scanner's own inverse).
 *  - `roster`: say which registered pieces a class taught.
 */
export function actionFor(decision) {
  const d = decision ?? {};
  if (d.kind === 'leave') return null;
  if (d.kind === 'new-piece') return { kind: 'register', piece: String(d.piece ?? ''), ...(d.taughtInClass !== undefined ? { session: Number(d.taughtInClass) } : {}) };
  if (d.kind === 'roster') return { kind: 'roster', session: Number(d.session), pieces: (d.pieces ?? []).map(String) };
  if (d.kind === 'correction') {
    const from = String(d.file ?? '');
    const [folder, name] = from.split('/');
    const ext = name ? fileExt(name) : '';
    const parsed = name ? parseAssetStem(ext ? name.slice(0, -ext.length) : name) : null;
    if (!folder || !parsed) throw new Refusal(`"${from}" is not a class file this tool can correct.`);
    return { kind: 'rename', from, to: `${folder}/${formatAssetStem({ ...parsed, piece: String(d.to ?? '') })}${ext}` };
  }
  throw new Refusal('That is not a decision this tool knows.');
}

/** What the decision WOULD do, with the id that alone authorises applying it, and the class roster it leaves. */
export function previewDecision(root, decision) {
  const action = actionFor(decision);
  if (!action) return { action: null, id: null, lines: ['Left unresolved: nothing is written, and the class keeps its material.'], roster: null };
  const plan = planMaintenance(resolve(root), action);
  // The class the question was asked about: its roster is shown as it will stand, changed or not.
  const session = action.session ?? (decision.inClass !== undefined ? Number(decision.inClass) : action.kind === 'rename' ? parseSessionFolderName(action.to.split('/')[0])?.n : undefined);
  return { action, id: plan.id, noop: plan.noop, lines: plan.lines, roster: session ? rosterAfter(root, plan, session) : null };
}

/** The pieces a class's roster lists once `plan` is applied — read by the scanner's own registry grammar. */
function rosterAfter(root, plan, session) {
  const text = plan.registry?.after ?? readFileSync(join(resolve(root), 'PIECES.csv'), 'utf8');
  return parseRegistry(text)
    .filter((p) => p.sessions.includes(session))
    .map((p) => p.key);
}

// --- one request, once ---------------------------------------------------------

const requestsPath = (state) => join(state, 'operator-requests.json');
const readRequests = (state) => (existsSync(requestsPath(state)) ? JSON.parse(readFileSync(requestsPath(state), 'utf8')) : {});
function recordRequest(state, requestId, outcome) {
  const all = { ...readRequests(state), [requestId]: outcome };
  writeFileSync(`${requestsPath(state)}.tmp`, `${JSON.stringify(all, null, 2)}\n`);
  renameSync(`${requestsPath(state)}.tmp`, requestsPath(state));
}

/**
 * Apply ONE confirmed decision: exactly the action its preview showed (by the
 * preview's id), through the maintenance writer, then report what is known
 * about its publication. A request already answered (its `requestId`) is
 * never applied twice — the earlier outcome is returned instead, with the
 * publication of ITS OWN change (`publicationOf`), never of a later one.
 */
export async function applyDecision({ root, state, decision, previewId, requestId, publish }) {
  if (!requestId || typeof requestId !== 'string') throw new Refusal('Every apply carries its request id; nothing was changed.');
  const earlier = readRequests(state)[requestId];
  // The recorded outcome, but the publication of that change as it stands now (a later resume may have confirmed it).
  if (earlier && (earlier.previewId ?? earlier.journalId) && (earlier.previewId ?? earlier.journalId) !== previewId) throw new Refusal('The recorded request belongs to another preview.');
  if (earlier) return { ...earlier, duplicate: true, publication: publicationOf(state, earlier.journalId ?? previewId, earlier.settled) ?? earlier.publication };
  const action = actionFor(decision);
  if (!action) return { status: 'left-unresolved', publication: publicationStatus(state) };
  // The change about to be replaced keeps the outcome it reached, with its own request.
  settleCurrent(state);
  const out = await applyMaintenance({ root: resolve(root), state, action, previewId, publish });
  // The writer's journal id IS the preview id; an unchanged archive files no journal at all.
  const journalId = out.status === 'unchanged' ? null : previewId;
  const outcome = {
    status: out.status,
    contentHash: out.contentHash ?? null,
    message: out.message ?? null,
    journalId,
    previewId,
    publication: journalId ? publicationStatus(state) : { state: 'nothing-to-publish' },
  };
  recordRequest(state, requestId, outcome);
  return outcome;
}

/**
 * What is known of the change the journal holds NOW, in the owner's terms —
 * read through the writer's own reading of it (`recordedJournal`): filed on
 * the NAS with its publication PENDING or UNKNOWN (only a retry may follow),
 * CONFIRMED at the index digest the publisher reported, or PUT BACK. A
 * scheduled run or an exit code is never evidence; only the journal's
 * recorded publication is.
 */
export function publicationStatus(state) {
  const j = recordedJournal(state);
  if (!j) return { state: 'nothing-filed' };
  if (j.status === 'prepared' || j.status === 'rolling-back') return { state: 'interrupted', next: 'rollback' };
  const open = j.publication !== 'published' && j.publication !== 'not-needed';
  if (j.status === 'rolled-back') return open ? { state: 'filed-unconfirmed', publication: j.publication, contentHash: j.contentHash ?? null, next: 'retry', rolledBack: true } : { state: 'rolled-back' };
  if (j.publication === 'published') return { state: 'confirmed', contentHash: j.contentHash ?? null };
  if (j.publication === 'not-needed') return { state: 'nothing-to-publish' };
  return { state: 'filed-unconfirmed', publication: j.publication, contentHash: j.contentHash ?? null, next: 'retry' };
}

/**
 * The publication of the change ONE journal id names: the journal's own state
 * while it is still the current one; once a later change replaced it, the
 * outcome it had settled at (`settleCurrent`) — or, when that was never seen
 * here, only that it was filed and superseded. Null: never filed here.
 */
function publicationOf(state, journalId, settled) {
  if (!journalId) return null;
  if (recordedJournal(state)?.id === journalId) return publicationStatus(state);
  if (settled) return settled;
  // Each apply keeps its private copy as `<time>-<preview id>`: the change was filed, and a later one followed it.
  return readdirSync(state).some((n) => n.endsWith(`-${journalId}`)) ? { state: 'superseded' } : null;
}

/**
 * Before the journal is replaced, the request that made it keeps the outcome
 * it reached — a FINAL one only (the writer replaces nothing else): an
 * unconfirmed state stored here would outlive the retry that settled it.
 */
function settleCurrent(state) {
  const j = recordedJournal(state);
  const now = publicationStatus(state);
  if (!j || !['confirmed', 'nothing-to-publish', 'rolled-back'].includes(now.state)) return;
  const all = readRequests(state);
  for (const [id, r] of Object.entries(all)) if (r.journalId === j.id) recordRequest(state, id, { ...r, settled: now });
}

/**
 * What became of ONE request — the inspection a reopened Mac makes before
 * anything else, because a lost reply says nothing about what happened: the
 * request's own record if it was answered; otherwise whether the journal holds
 * the change its preview named (the writer's journal id IS the preview id), so
 * a change filed but unanswered is never mistaken for one never made. The
 * publication reported is always THAT change's, never whichever came after it.
 * Asked about no request, it is the current journal's.
 */
export function requestStatus(state, { requestId, previewId } = {}) {
  if (!requestId && !previewId) return { ...publicationStatus(state), journal: recoveryToken(recordedJournal(state)), request: null, applied: null };
  const recorded = requestId ? (readRequests(state)[requestId] ?? null) : null;
  const recordedPreview = recorded?.previewId ?? recorded?.journalId;
  if (recordedPreview && previewId && recordedPreview !== previewId) throw new Refusal('The recorded request belongs to another preview.');
  const own = publicationOf(state, recorded?.journalId ?? previewId, recorded?.settled);
  const applied = recorded ? recorded.status !== 'left-unresolved' && recorded.status !== 'unchanged' : !!own;
  return { ...(own ?? recorded?.publication ?? { state: 'nothing-filed' }), request: recorded, applied, journal: recoveryToken(recordedJournal(state)) };
}

/**
 * REOPENED after a lost reply: inspect first, then do only what is left. A
 * change never filed is said so (decide again); one filed whose publication
 * is pending or unknown — ITS OWN, the journal still being its own — gets a
 * publication-only retry, which makes no new commit when the branch already
 * holds it, so a publication that landed before the reply was lost is
 * RECOGNISED, not repeated; an interrupted one names its rollback. Nothing is
 * ever applied again, and another request's publication is never retried.
 */
export async function resumeRequest({ root, state, publish, requestId, previewId }) {
  const seen = requestStatus(state, { requestId, previewId });
  if (seen.state === 'interrupted') return { ...seen, resumed: 'interrupted' };
  if (!seen.applied) return { ...seen, resumed: 'not-applied' };
  // Only while the journal is still THIS request's own: the retry publishes whatever the journal holds.
  const own = recordedJournal(state)?.id === (seen.request?.journalId ?? previewId);
  if (seen.state !== 'filed-unconfirmed' || !own) return { ...seen, resumed: 'already-known' };
  const out = await retryPublication({ root, state, publish, expectedJournal: seen.journal });
  return { ...out, request: seen.request, applied: true, resumed: out.publication.state === 'confirmed' ? 'recognised' : 'still-unconfirmed' };
}

/** Put an interrupted change back — the writer's own rollback, nothing more. */
export async function rollbackChange({ root, state, publish, expectedJournal }) {
  const out = await rollbackMaintenance({ root: resolve(root), state, publish, expectedJournal });
  return { status: out.status, contentHash: out.contentHash ?? null, message: out.message ?? null, publication: publicationStatus(state) };
}

// --- one private state folder per archive ------------------------------------
//
// The writer's journal lives in the --state folder, and a pending change can
// be recovered only from THAT folder. A configuration naming another — new,
// empty — folder would report "nothing filed" beside an outstanding operation
// and start a second journal for it. So the folder an archive's changes use is
// ESTABLISHED once, explicitly, in the operator's own home (owner-only,
// outside every Drive pair and served folder), and every command that reads
// or writes the journal refuses any other.

const bindingsPath = () => join(process.env.PC_OPERATOR_HOME || homedir(), '.practice-compass', 'setar-state.json');
const archiveIdOf = (root) => createHash('sha256').update(realpathSync.native(resolve(root)).normalize('NFC')).digest('hex');
const readBindings = () => (existsSync(bindingsPath()) ? JSON.parse(readFileSync(bindingsPath(), 'utf8')) : {});

/** The state folder established for this archive, or null; refused when `state` is another. */
export function establishedState(root, state) {
  const bound = readBindings()[archiveIdOf(root)] ?? null;
  if (bound && bound !== realpathSync.native(resolve(state))) {
    throw new Refusal(`This archive's changes are kept in its established private folder, not this one; using another would start a second journal beside one that may be pending. Nothing was changed. Point the configuration back at the established folder.`);
  }
  return bound;
}

/**
 * Establish `state` as this archive's private folder — once, deliberately
 * (the installer does it). Only a folder that already holds THIS archive's
 * journal (the writer's own `rootId`), or one the owner explicitly declares
 * new (`PC_OPERATOR_NEW_STATE=1`) AND that holds no journal or request record
 * at all: an empty folder named by mistake while the real one holds a pending
 * change, or another archive's folder, is refused, never bound.
 */
export function establishState(root, state) {
  const real = realpathSync.native(resolve(state));
  const established = establishedState(root, state);
  const journal = join(real, 'journal.json');
  const ours = existsSync(journal) && JSON.parse(readFileSync(journal, 'utf8')).rootId === archiveIdOf(root);
  if (!established && !ours && process.env.PC_OPERATOR_NEW_STATE !== '1') {
    throw new Refusal('This folder holds no journal of this archive, so it may not be the one its changes are kept in; nothing was established. Name the folder that holds them, or — only if this archive has never had a change — install with PC_NEW_STATE=1.');
  }
  if (!ours && (existsSync(journal) || existsSync(requestsPath(real)))) {
    throw new Refusal('This folder already holds another archive’s journal (or requests), so it is not a new one; nothing was established. Name this archive’s own folder, or an empty one.');
  }
  inspectPrivateState(root, state);
  if (established === real) return { established: 'unchanged' };
  const all = { ...readBindings(), [archiveIdOf(root)]: real };
  mkdirSync(dirname(bindingsPath()), { recursive: true, mode: 0o700 });
  writeFileSync(`${bindingsPath()}.tmp`, `${JSON.stringify(all, null, 2)}\n`, { mode: 0o600 });
  renameSync(`${bindingsPath()}.tmp`, bindingsPath());
  return { established: 'now' };
}

/** This release's identity: the sha256 of every module the operator runs — the handshake the Mac checks before any change. */
export function releaseVersion() {
  const here = dirname(fileURLToPath(import.meta.url));
  const files = ['setar-operator.mjs', 'setar-archive-maintenance.mjs', 'scan-setar-classes.mjs', 'publish-setar-index.mjs'];
  return { modules: Object.fromEntries(files.map((f) => [f, createHash('sha256').update(readFileSync(join(here, f))).digest('hex')])) };
}

function readableFile(path, mode) {
  try {
    accessSync(path, mode);
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/**
 * The publisher a change will use is HERE before anything is written — so an
 * Apply never files a change a Retry cannot publish. The configured command
 * (`PC_MAINT_PUBLISH`, always given by the Mac launcher), or the runner beside
 * the writer; a `sudo -n` command is checked by sudo's own non-executing
 * policy query for exactly that command, any other by the absolute paths it
 * names. A check, never a run.
 */
export function publisherReady(env = process.env) {
  const words = (env.PC_MAINT_PUBLISH ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    if (readableFile(DEFAULT_RUNNER, constants.R_OK)) return { publisher: 'beside the writer' };
    throw new Refusal('This release has no publisher: none is configured (PC_MAINT_PUBLISH) and none ships beside it, so a change could be filed but never published. Nothing was changed. Install the Setar classes action again with its publisher (PC_REMOTE_PUBLISH).');
  }
  if (words[0] === 'sudo' && words[1] === '-n') {
    const probe = spawnSync('sudo', ['-n', '-l', ...words.slice(2), '0'.repeat(64), 'preflight'], { encoding: 'utf8' });
    if (probe.status !== 0) throw new Refusal('The configured publisher is not one this account may run without a password (sudo’s own policy check refused it). Nothing was changed.');
    return { publisher: 'permitted by sudo' };
  }
  const missing = words.find((w) => w.startsWith('/') && !existsSync(w));
  if (missing) throw new Refusal(`The configured publisher names ${missing}, which is not on this NAS. Nothing was changed.`);
  const [program, ...args] = words;
  const candidates = program.includes('/') ? [program] : (env.PATH ?? process.env.PATH ?? '').split(delimiter).map((dir) => join(dir, program));
  if (!candidates.some((path) => readableFile(path, constants.X_OK)) || args.some((arg) => arg.startsWith('/') && !readableFile(arg, constants.R_OK))) {
    throw new Refusal('The configured publisher or its script cannot be run on this NAS. Nothing was changed.');
  }
  return { publisher: 'present' };
}

/** Publication only — never a new edit: offered while the last change's publication is pending or unknown. */
export async function retryPublication({ root, state, publish, expectedJournal }) {
  const before = publicationStatus(state);
  if (before.state !== 'filed-unconfirmed') throw new Refusal(before.state === 'confirmed' ? 'The last change is already published; nothing to retry.' : 'There is no unconfirmed publication to retry.');
  const out = await retryMaintenance({ root: resolve(root), state, publish, expectedJournal });
  return { status: out.status, contentHash: out.contentHash ?? null, message: out.message ?? null, publication: publicationStatus(state) };
}

// --- the CLI: one fixed entry, data in on stdin, JSON out on stdout -----------

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { root: { type: 'string' }, state: { type: 'string' } } });
  const [command] = positionals;
  const root = values.root;
  const state = values.state;
  const input = () => {
    const text = readFileSync(0, 'utf8');
    return text.trim() ? JSON.parse(text) : {};
  };
  if (command === 'version') return releaseVersion();
  if (!root || !state) throw new Refusal('Give --root (the archive) and --state (its private folder).');
  const publish = publishWithRunner(resolve(root));
  if (command === 'outstanding') return outstanding(root);
  if (command === 'preview') return previewDecision(root, input());
  if (command === 'establish') {
    publisherReady();
    return establishState(root, state);
  }
  // Everything that reads or writes the journal uses the archive's ONE established folder.
  if (!establishedState(root, state)) {
    if (command === 'status') return { state: 'not-established' };
    throw new Refusal('This archive has no established private state folder yet; nothing was changed. Install the Setar classes action again — it establishes the folder its configuration names.');
  }
  if (command === 'status') return requestStatus(state, input());
  // Before ANY change: its publisher is usable here (the installer asks the same with `preflight`).
  if (command === 'preflight') {
    inspectPrivateState(root, state);
    return { ready: true, ...publisherReady() };
  }
  if (['apply', 'retry', 'resume', 'rollback'].includes(command)) publisherReady();
  if (command === 'apply') {
    const { decision, previewId, requestId } = input();
    return applyDecision({ root, state, decision, previewId, requestId, publish });
  }

  if (command === 'resume') {
    const args = input();
    if (!args || typeof args.requestId !== 'string' || !args.requestId || typeof args.previewId !== 'string' || !args.previewId ||
        Object.keys(args).length !== 2) throw new Refusal('Resume needs exactly the request and preview identifiers.');
    return resumeRequest({ root, state, publish, requestId: args.requestId, previewId: args.previewId });
  }
  if (command === 'retry' || command === 'rollback') {
    const { journal } = input();
    if (typeof journal !== 'string' || !journal) throw new Refusal('Inspect the last change before choosing recovery.');
    return (command === 'retry' ? retryPublication : rollbackChange)({ root, state, publish, expectedJournal: journal });
  }
  throw new Refusal(`Unknown command "${command ?? ''}". Use outstanding, preview, apply, status, preflight, retry, resume, rollback, establish or version.`);
}

/** By REAL path, as the writer does: run through a symlinked folder (DSM's /var/services/…, macOS's /var), this must still run — never exit silently. */
function isDirectRun() {
  try {
    return realpathSync.native(process.argv[1]) === realpathSync.native(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isDirectRun()) {
  main().then(
    (out) => process.stdout.write(`${JSON.stringify(out)}\n`),
    (err) => {
      process.stdout.write(`${JSON.stringify({ refused: err instanceof Refusal, error: err?.message ?? String(err) })}\n`);
      process.exitCode = err instanceof Refusal ? 2 : 1;
    },
  );
}
