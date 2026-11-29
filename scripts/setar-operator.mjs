#!/usr/bin/env node
// The Setar archive OPERATOR: the one fixed entry the Mac's "Setar classes"
// action runs, over SSH, on the NAS — so a genuine piece or roster decision
// needs no Terminal, no CSV and no typed path.
//
//   node setar-operator.mjs --root <archive> --state <private dir> outstanding
//   node setar-operator.mjs --root <archive> --state <dir> preview   < decision.json
//   node setar-operator.mjs --root <archive> --state <dir> apply     < {decision, previewId, requestId}
//   node setar-operator.mjs --root <archive> --state <dir> status
//   node setar-operator.mjs --root <archive> --state <dir> retry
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

import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { applyMaintenance, planMaintenance, publishWithRunner, Refusal, retryMaintenance } from './setar-archive-maintenance.mjs';
import { attentionReport, buildIndex, fileExt, parseAssetStem, parseRegistry, parseSessionFolderName, readStableSource } from './scan-setar-classes.mjs';

/**
 * What needs the owner, grouped by CLASS: a name the registry does not know
 * (with its files), a registered piece the files show in a class its roster
 * does not list, and an unnamed demonstration with the roster it would be
 * attributed by. Exact registered names are not here — they follow the
 * scanner by themselves.
 */
export function outstanding(root) {
  const r = attentionReport(readStableSource(resolve(root)));
  const classes = new Map();
  const at = (n) => {
    if (!classes.has(n)) classes.set(n, { session: n, newNames: [], rosterGaps: [], unnamedDemos: [] });
    return classes.get(n);
  };
  for (const id of r.newIdentities) {
    for (const s of id.seen) at(s.session).newNames.push({ name: id.key, roles: s.roles, files: id.files.filter((f) => parseSessionFolderName(f.split('/')[0])?.n === s.session) });
  }
  for (const c of r.rosterCandidates) for (const n of c.missing) at(n).rosterGaps.push({ piece: c.key, files: c.files.filter((f) => parseSessionFolderName(f.split('/')[0])?.n === n) });
  for (const d of r.unattributedDemos) at(d.session).unnamedDemos.push({ file: d.path, roster: d.roster });
  // The registered pieces a correction may name — the registry's own keys, never a guess at which one is meant.
  const registered = buildIndex(readStableSource(resolve(root))).pieces.map((p) => p.key);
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
 *    file so it names the chosen registered piece, role and extension kept.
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
    return { kind: 'rename', from, to: `${folder}/${parsed.role}-${String(d.to ?? '')}${ext}` };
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
 * never applied twice — the earlier outcome is returned instead.
 */
export async function applyDecision({ root, state, decision, previewId, requestId, publish }) {
  if (!requestId || typeof requestId !== 'string') throw new Refusal('Every apply carries its request id; nothing was changed.');
  const earlier = readRequests(state)[requestId];
  if (earlier) return { ...earlier, duplicate: true };
  const action = actionFor(decision);
  if (!action) return { status: 'left-unresolved', publication: publicationStatus(state) };
  const out = await applyMaintenance({ root: resolve(root), state, action, previewId, publish });
  const outcome = { status: out.status, contentHash: out.contentHash ?? null, message: out.message ?? null, publication: publicationStatus(state) };
  recordRequest(state, requestId, outcome);
  return outcome;
}

/**
 * What is known of the last change, in the owner's terms — read from the
 * writer's own private journal: filed on the NAS with its publication
 * PENDING or UNKNOWN (only a retry may follow), or CONFIRMED at the index
 * digest the publisher reported. A scheduled run or an exit code is never
 * evidence; only the journal's recorded publication is.
 */
export function publicationStatus(state) {
  const p = join(state, 'journal.json');
  if (!existsSync(p)) return { state: 'nothing-filed' };
  const j = JSON.parse(readFileSync(p, 'utf8'));
  const publication = j.publication === 'failed' || j.publication === 'publish-failed' ? 'unknown' : (j.publication ?? 'pending');
  if (j.status === 'prepared' || j.status === 'rolling-back') return { state: 'interrupted', next: 'rollback' };
  if (publication === 'published') return { state: 'confirmed', contentHash: j.contentHash ?? null };
  if (publication === 'not-needed') return { state: 'nothing-to-publish' };
  return { state: 'filed-unconfirmed', publication, contentHash: j.contentHash ?? null, next: 'retry' };
}

/** Publication only — never a new edit: offered while the last change's publication is pending or unknown. */
export async function retryPublication({ root, state, publish }) {
  const before = publicationStatus(state);
  if (before.state !== 'filed-unconfirmed') throw new Refusal(before.state === 'confirmed' ? 'The last change is already published; nothing to retry.' : 'There is no unconfirmed publication to retry.');
  const out = await retryMaintenance({ root: resolve(root), state, publish });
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
  if (!root || !state) throw new Refusal('Give --root (the archive) and --state (its private folder).');
  const publish = publishWithRunner(resolve(root));
  if (command === 'outstanding') return outstanding(root);
  if (command === 'preview') return previewDecision(root, input());
  if (command === 'apply') {
    const { decision, previewId, requestId } = input();
    return applyDecision({ root, state, decision, previewId, requestId, publish });
  }
  if (command === 'status') return publicationStatus(state);
  if (command === 'retry') return retryPublication({ root, state, publish });
  throw new Refusal(`Unknown command "${command ?? ''}". Use outstanding, preview, apply, status or retry.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(
    (out) => process.stdout.write(`${JSON.stringify(out)}\n`),
    (err) => {
      process.stdout.write(`${JSON.stringify({ refused: err instanceof Refusal, error: err?.message ?? String(err) })}\n`);
      process.exitCode = err instanceof Refusal ? 2 : 1;
    },
  );
}
