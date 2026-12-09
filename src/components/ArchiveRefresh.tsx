import { useMemo, useRef, useState } from 'react';
import { useArchiveDurability, useLandedArchive, useStore, type Durability } from '../store/useStore';
import { fetchPublishedIndex, type FetchedIndex } from '../store/archiveIndex';
import { getNasBaseUrl } from '../store/backup';
import {
  SETAR_ARCHIVE_ID,
  archiveFor,
  describeArchiveAccess,
  archiveRootUrl,
  decisionMatchesSuggestion,
  archiveValueDecision,
  canonicalStringify,
  diagnosticAction,
  displayReferencePath,
  PLANNED_CLASS_WHY,
  toISODate,
  type AnsweredQuestion,
  type DiagnosticAction,
  type SourceDiagnostic,
  type ArchiveSource,
  type ImportPlan,
  type MetadataField,
  type MetadataSuggestion,
  type ReconcileDecision,
  type ReconcileQuestion,
  type SourceSuppression,
} from '../domain';
import { SaveStatus, type Ack } from './ui';
import { DuplicateQuestion } from './LessonReconcile';

// ---------------------------------------------------------------------------
// "Refresh Setar archive" — the ONE routine action.
//
// No filesystem picker, no URL to type, no crawler output. It fetches the
// latest PUBLISHED index (a small JSON file the NAS scanner writes to its own
// branch of the private data repository), says what would change, asks only
// the questions that genuinely need an owner, and applies the lot in one go.
//
// A routine check that finds nothing to decide ENDS there: one result, the
// classes that need something on the Mac, and the way to do it, said once —
// no Apply, no Cancel. A new published change, an open question, a field the
// owner chose leads to the preview and an explicit Apply; a check alone never
// applies a choice. "Current" is said only of the graph STORAGE holds: while
// a write carrying it is on its way it says Saving…, and while storage has
// refused it, Not saved with a Try again — whichever screen or action made
// that write, through leaving and returning (`useArchiveDurability`).
//
// It is deliberately honest about what it knows: this device FETCHED the index
// at one time and last ACCEPTED one at another, both in this device's own
// clock. Neither is proof that a scan ran recently, and this never says "last
// scanned" — Refresh reads what the NAS job last PUBLISHED; it never rescans
// the NAS.
// ---------------------------------------------------------------------------

/** The owner's runbook for every source declaration this screen can point to. */
const RUNBOOK = 'https://github.com/ethan-ghoreishi/practice-compass/blob/main/docs/setar-archive.md#7-when-refresh-says-something-needs-attention';

/** A fetched index, and what it would do to this database as the store judged it. */
interface Preview {
  fetched: FetchedIndex;
  rev: number;
  plan: ImportPlan;
  /** Whether Apply would change anything. */
  changes: boolean;
  suppressions: ArchiveSource['suppressions'] | undefined;
  notice?: string;
}

type RestoreTarget = Pick<SourceSuppression, 'kind' | 'ref' | 'itemId'>;
const hasSuppression = (source: ArchiveSource, target: RestoreTarget) => source.suppressions.some(
  (row) => row.kind === target.kind && row.ref === target.ref && row.itemId === target.itemId,
);

type Phase =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; message: string; unchanged: boolean; plan: ImportPlan; fromArchive: number }
  | ({ kind: 'preview' } & Preview);

/** Nothing to decide and nothing Apply would write: the check's result is the whole answer. */
const settled = (p: Preview) => !p.changes && !p.notice && p.plan.questions.length === 0 && p.plan.answered.length === 0 && p.plan.suggestions.length === 0;

/** What a check that changes nothing says, by what storage holds — "current" only of what it has. */
const CURRENT: Record<Durability, string> = {
  landed: 'Already current.',
  pending: 'Saving on this device…',
  failed: 'Not saved on this device yet.',
};

/** A device-local time, as this device's clock reads it — never the UTC digits of an ISO string. */
function localTime(iso: string): string {
  const d = new Date(iso);
  return `${toISODate(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function ArchiveRefresh() {
  const db = useStore((s) => s.db);
  const preview = useStore((s) => s.previewArchiveImport);
  const commit = useStore((s) => s.commitArchiveImport);
  const persistAgain = useStore((s) => s.persistAgain);
  const restoreSuppression = useStore((s) => s.restoreArchiveSuppression);
  const durable = useArchiveDurability();
  const landed = useLandedArchive(SETAR_ARCHIVE_ID);
  const [restore, setRestore] = useState<{ target: RestoreTarget; label: string; refusal: string | null } | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [decisions, setDecisions] = useState<ReconcileDecision[]>([]);
  const [instrumentId, setInstrumentId] = useState<string>('');
  // The last successful fetch and its details outlive the current operation.
  const [shown, setShown] = useState<Pick<FetchedIndex, 'commitSha' | 'fetchedAt'> & { hash: string; attention: SourceDiagnostic[] } | null>(null);
  // Try again was tapped: once storage holds the graph, say so.
  const [resaved, setResaved] = useState(false);

  const source = archiveFor(db, SETAR_ARCHIVE_ID);
  let restoreAck: Ack | undefined;
  if (restore && source) {
    const { label: carried, target, refusal } = restore;
    if (refusal) {
      restoreAck = { status: 'refused', reason: refusal, carried };
    } else if (!hasSuppression(source, target)) {
      const saved = landed && !hasSuppression(landed, target);
      restoreAck = { status: saved ? 'saved' : durable === 'failed' ? 'failed' : 'saving', carried };
    }
  }
  // FIRST USE picks the instrument only when there is no doubt about it. An
  // archive already bound keeps its own instrument for good.
  const candidates = useMemo(
    () => db.instruments.filter((i) => i.active && (/setar/i.test(i.name) || i.name.includes('سه'))),
    [db.instruments],
  );
  const chosen = source?.instrumentId ?? (candidates.length === 1 ? candidates[0]!.id : instrumentId);

  const access = describeArchiveAccess({
    indexFetchedAt: shown ? localTime(shown.fetchedAt) : null,
    indexAcceptedAt: landed ? localTime(landed.acceptedAt) : null,
    baseUrl: getNasBaseUrl(),
  });
  const rootUrl = archiveRootUrl(getNasBaseUrl());

  function previewOf(fetched: FetchedIndex, nextDecisions: ReconcileDecision[], notice?: string): Preview {
    const judged = preview({
      index: fetched.index,
      instrumentId: chosen,
      decisions: nextDecisions,
      verifiedBase: rootUrl ?? undefined,
    });
    return { fetched, rev: judged.rev, plan: judged.plan, changes: judged.changes, suppressions: landed?.suppressions, ...(notice ? { notice } : {}) };
  }

  function showPlan(fetched: FetchedIndex, nextDecisions: ReconcileDecision[], notice?: string) {
    setPhase({ kind: 'preview', ...previewOf(fetched, nextDecisions, notice) });
  }

  async function startRefresh() {
    if (!chosen) {
      setPhase({ kind: 'error', message: 'Choose which instrument this archive belongs to first.' });
      return;
    }
    setPhase({ kind: 'working' });
    setDecisions([]);
    setResaved(false);
    const result = await fetchPublishedIndex();
    if (!result.ok) {
      setPhase({ kind: 'error', message: result.error });
      return;
    }
    const next = previewOf(result.value, []);
    const { fetchedAt, commitSha } = result.value;
    setShown({ fetchedAt, commitSha, hash: next.plan.indexHash, attention: next.plan.attention });
    setPhase({ kind: 'preview', ...next });
  }

  /** Try again: write what memory holds once more (the store's own retry), for whatever refused it. */
  function saveAgain() {
    setResaved(true);
    persistAgain();
  }

  function decide(next: ReconcileDecision) {
    if (phase.kind !== 'preview') return;
    const merged = [...decisions.filter((d) => !sameTarget(d, next)), next];
    setDecisions(merged);
    showPlan(phase.fetched, merged);
  }

  /**
   * Clear a question's answer: it is open again, and Apply writes nothing for
   * it. The clear is itself sent, never just the answer dropped: with no
   * decision at all, a question whose candidates moved would take the unasked
   * default (add the piece, adopt the one class left) that nobody chose.
   */
  function undecide(q: ReconcileQuestion) {
    decide(
      q.kind === 'item'
        ? { kind: 'clear-item', pieceKey: q.pieceKey! }
        : q.kind === 'duplicate'
          ? { kind: 'clear-duplicate', sessionN: q.sessionN!, lessonId: q.lessonId! }
          : { kind: 'clear-lesson', sessionN: q.sessionN! },
    );
  }

  /** "Keep my value": withdraw the choice; Apply then keeps the owner's field. */
  function keepMine(sg: MetadataSuggestion) {
    if (phase.kind !== 'preview') return;
    const kept = decisions.filter((d) => !(d.kind === 'apply-field' && d.itemId === sg.itemId && d.field === sg.field));
    setDecisions(kept);
    showPlan(phase.fetched, kept);
  }

  /** Apply `ds` to the preview `p`. */
  async function apply(p: Preview, ds: ReconcileDecision[]) {
    const { fetched, rev } = p;
    setPhase({ kind: 'working' });
    const result = await commit({
      index: fetched.index,
      instrumentId: chosen,
      decisions: ds,
      verifiedBase: rootUrl ?? undefined,
      decidedFromRev: rev,
    });
    if (!result.ok) {
      if (result.status === 'stale') {
        // Something changed underneath; look again rather than apply a plan
        // that was decided against a database that has moved on. A decision
        // whose premise moved is DROPPED here — keeping it would re-submit the
        // same invalid answer for ever — and the fresh preview shows the
        // question, or the difference's real current value, as it is now.
        const kept = result.staleDecisions?.length
          ? ds.filter((d) => !result.staleDecisions!.includes(d))
          : ds;
        setDecisions(kept);
        // Said, never silent: the choice the owner made is no longer on screen.
        showPlan(fetched, kept, result.message);
        setPhase((now) => (now.kind === 'preview' ? now : { kind: 'error', message: result.message }));
        return;
      }
      if (result.status === 'unsaved') {
        // Memory holds what was applied; storage does not. Look again against
        // memory: what is left is the save itself, offered as Try again
        // (`useArchiveDurability` says it is owed).
        setDecisions([]);
        showPlan(fetched, []);
        return;
      }
      setPhase({ kind: 'error', message: result.message });
      return;
    }
    const fromArchive = ds.filter((d) => p.plan.differences.some((x) => decisionMatchesSuggestion(d, x))).length;
    // A commit that saved what memory already held changed nothing more: say just that.
    const message = result.status === 'applied' && !p.changes ? 'Saved on this device.' : result.message;
    setPhase({ kind: 'done', message, unchanged: result.status === 'unchanged', plan: p.plan, fromArchive });
  }

  // Replan the open preview when the suppression change lands, regardless
  // of which write carried it. Keep the decisions for the normal premise check.
  if (phase.kind === 'preview' && phase.suppressions !== landed?.suppressions) {
    showPlan(phase.fetched, decisions, phase.notice);
  }

  const plan = phase.kind === 'preview' ? phase.plan : undefined;
  const answered = phase.kind === 'preview' && settled(phase);
  const standing = plan ? plan.differences.filter((d) => !d.fresh) : [];
  // What Apply will write from the difference rows: the plan's own matching
  // rule, so a choice is seen to count the moment it is made.
  const fromArchive = plan ? decisions.filter((d) => plan.differences.some((x) => decisionMatchesSuggestion(d, x))).length : 0;
  // Open and answered questions together, in the index's own order, so
  // answering one never moves it: it stays where it was, its answer shown.
  const asked: (ReconcileQuestion | AnsweredQuestion)[] = [];
  if (phase.kind === 'preview' && plan) {
    const { sessions, pieces } = phase.fetched.index;
    const at = (q: ReconcileQuestion) =>
      q.kind !== 'item' ? sessions.findIndex((x) => x.n === q.sessionN) : sessions.length + pieces.findIndex((x) => x.key === q.pieceKey);
    asked.push(...[...plan.questions, ...plan.answered].sort((a, b) => at(a) - at(b)));
  }

  return (
    <section className="card stack-sm">
      <div className="row between">
        <h3 style={{ margin: 0 }}>Setar archive</h3>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => void startRefresh()} disabled={phase.kind === 'working'}>
          {phase.kind === 'working' ? 'Working…' : 'Refresh Setar archive'}
        </button>
      </div>

      <p className="tiny faint" style={{ textAlign: 'start' }}>
        <span dir="ltr">
          Brings in classes, pieces and their material from the index the NAS job last published — it reads that
          index; it does not rescan the NAS. Your practice, notes and schedule are never changed by it.
        </span>
      </p>

      {!source && candidates.length !== 1 && (
        <label className="tiny" style={{ textAlign: 'start' }}>
          <span dir="ltr">Which instrument is this archive for?</span>
          <select className="input" value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)}>
            <option value="">Choose…</option>
            {db.instruments.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Access, hashes, dates and the archive's path-level notes are ONE
          optional disclosure: the musical changes and the questions lead. */}
      <details className="disclosure tiny faint" style={{ textAlign: 'start' }}>
        <summary className="small">Technical details</summary>
        <div className="stack-sm" style={{ marginTop: 6 }}>
          <div>
            <span dir="ltr">{access.index}</span>
          </div>
          {landed && (
            <div>
              <span dir="ltr">Accepted index {landed.indexHash.slice(0, 12)}</span>
            </div>
          )}
          <div>
            <span dir="ltr">{access.media}</span>
          </div>
          {shown && (
            <div>
              <span dir="ltr">
                Index {shown.hash.slice(0, 12)}
                {shown.commitSha ? ` · published commit ${shown.commitSha.slice(0, 7)}` : ''}
              </span>
            </div>
          )}
          <div>
            <span dir="ltr">
              Refresh reads the index the NAS job last published (it runs every 15 minutes). If a change you made to the
              archive has not arrived, the job has not published it yet or it failed: opening Setar classes on the Mac
              says which.
            </span>
          </div>
          {rootUrl && (
            <a className="tiny" href={rootUrl} target="_blank" rel="noreferrer">
              Open archive root
            </a>
          )}
          {shown && shown.attention.length > 0 && <AttentionDetails attention={shown.attention} />}
          {standing.length > 0 && (
            <div className="stack-sm">
              <div className="section-label">Differences you already kept ({standing.length})</div>
              <p className="tiny faint" style={{ textAlign: 'start', margin: 0 }}>
                <span dir="ltr">
                  Fields of your pieces that differ from the registry, which has not changed them. Your value stays
                  unless you choose the archive’s here; nothing is asked again while neither side changes.
                </span>
              </p>
              {standing.map((sg) => (
                <DifferenceRow key={`${sg.itemId}-${sg.field}`} sg={sg} decisions={decisions} onUse={() => decide(archiveValueDecision(sg))} onKeep={() => keepMine(sg)} />
              ))}
            </div>
          )}
        </div>
      </details>

      {phase.kind === 'error' && (
        <p className="tiny" style={{ color: 'var(--tone-alert)', textAlign: 'start' }} role="alert">
          <span dir="ltr">{phase.message}</span>
        </p>
      )}

      {/* A save this device could not make is its own result, never "Already
          current": the change is only in memory until Try again lands it. A
          refused Restore says so in its own row, with its own Try again: while
          that is on screen, it is the one voice. */}
      {durable === 'failed' && phase.kind !== 'working' && restoreAck?.status !== 'failed' && (
        <div className="tiny stack-sm" role="alert" style={{ color: 'var(--tone-alert)', textAlign: 'start' }}>
          <span dir="ltr">
            Not saved on this device: this window holds archive changes storage refused, so the saved copy is still the
            one from before.
          </span>
          <button type="button" className="btn btn-sm btn-touch" style={{ alignSelf: 'flex-start' }} onClick={saveAgain}>
            Try again
          </button>
        </div>
      )}
      {resaved && durable === 'landed' && (
        <p className="tiny" role="status" style={{ margin: 0, textAlign: 'start' }}>
          Saved on this device.
        </p>
      )}

      {phase.kind === 'done' && (
        <div className="tiny" aria-live="polite" style={{ textAlign: 'start' }}>
          <span dir="ltr">{phase.unchanged ? CURRENT[durable] : phase.message}</span>
          <Summary plan={phase.plan} done durable={durable} fromArchive={phase.fromArchive} />
        </div>
      )}

      {phase.kind === 'preview' && phase.notice && (
        <p className="tiny" role="status" style={{ margin: 0, color: 'var(--tone-alert)' }}>
          {phase.notice}
        </p>
      )}
      {answered && plan && durable !== 'failed' && (
        <div className="stack-sm" role="status">
          <Summary plan={plan} durable={durable} fromArchive={0} />
        </div>
      )}
      {phase.kind === 'preview' && plan && !answered && (
        <div className="stack-sm">
          <Summary plan={plan} durable={durable} fromArchive={fromArchive} />

          {asked.length > 0 && (
            <div className="stack-sm">
              <div className="section-label">
                {plan.questions.length > 0 ? 'Needs a decision' : 'Your answers — change any before Apply'}
              </div>
              {asked.map((q) =>
                q.kind === 'duplicate' ? (
                  <DuplicateQuestion key={`${q.kind}-${q.sessionN}-${q.lessonId}`} q={q} onDecide={decide} onClear={() => undecide(q)} />
                ) : (
                <div key={`${q.kind}-${q.pieceKey ?? q.sessionN}`} className="list-row stack-sm" style={ROW}>
                  {/* The GROUP is the name and the sentence that belongs to it;
                      the fixed English buttons below sit OUTSIDE it, so a Farsi
                      piece name cannot claim their bidi base. */}
                  <div dir="auto" style={{ textAlign: 'start' }}>
                    <strong>{q.label}</strong>
                    <div className="tiny faint">
                      <span dir="ltr">
                        {'answer' in q && !q.ambiguous
                          ? 'The matches changed since you answered; your answer still applies until you clear it.'
                          : askedSentence(q)}
                      </span>
                    </div>
                  </div>
                  {/* An ANSWERED question stays here with its answer selected
                      until Apply, so it can be switched or cleared; Apply writes
                      exactly the answers selected then. */}
                  <div className="row" style={{ gap: 6, flexWrap: 'wrap' }} role="group" aria-label={`Answer for ${q.label}`}>
                    {answersFor(q).map(({ label, decision }) => {
                      const chosen = 'answer' in q && canonicalStringify(q.answer) === canonicalStringify(decision);
                      return (
                        <button
                          key={canonicalStringify(decision)}
                          type="button"
                          className={`option btn-touch${chosen ? ' selected' : ''}`}
                          aria-pressed={chosen}
                          onClick={() => decide(decision)}
                        >
                          {label}
                        </button>
                      );
                    })}
                    {'answer' in q && (
                      <button type="button" className="btn btn-ghost btn-sm btn-touch" onClick={() => undecide(q)}>
                        Clear answer
                      </button>
                    )}
                  </div>
                </div>
                ),
              )}
            </div>
          )}

          {plan.suggestions.length > 0 && (
            <div className="stack-sm">
              <div className="section-label">Archive metadata differs</div>
              <p className="tiny faint" style={{ textAlign: 'start', margin: 0 }}>
                <span dir="ltr">
                  The registry changed these since this device last accepted the archive. Each line reads your value →
                  the archive’s. Apply changes only the ones set to Use archive value.
                </span>
              </p>
              {plan.suggestions.map((sg) => (
                <DifferenceRow key={`${sg.itemId}-${sg.field}`} sg={sg} decisions={decisions} onUse={() => decide(archiveValueDecision(sg))} onKeep={() => keepMine(sg)} />
              ))}
            </div>
          )}

          <div className="row" style={{ gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              aria-describedby={plan.questions.length > 0 ? 'pc-refresh-undecided' : undefined}
              onClick={() => void apply(phase, decisions)}
            >
              Apply
            </button>
            {plan.questions.length > 0 && (
              <span id="pc-refresh-undecided" className="tiny" style={{ alignSelf: 'center' }}>
                <span dir="ltr">
                  {plan.questions.length} left undecided — Apply writes nothing for {plan.questions.length === 1 ? 'it' : 'them'}
                </span>
              </span>
            )}
            <button type="button" className="btn" onClick={() => setPhase({ kind: 'idle' })}>
              Cancel
            </button>
          </div>
          <p className="tiny faint" style={{ textAlign: 'start' }}>
            <span dir="ltr">
              Apply accepts the archive’s facts and keeps your own values except where you chose the archive’s. A
              question left undecided writes nothing — its class material stays usable, and it is asked again next
              time. New pieces arrive resting, so today’s suggestions are not flooded; they stay searchable and you can
              start one directly whenever you like.
            </span>
          </p>
        </div>
      )}

      {source && (
        <Recovery source={source} last={restore} ack={restoreAck} onRestore={(target, label) => {
          setRestore({ target, label, refusal: restoreSuppression(source.id, target) });
        }} />
      )}
    </section>
  );
}

/** One field of one piece: the owner's value, the registry's, and the choice between them. */
function DifferenceRow({
  sg,
  decisions,
  onUse,
  onKeep,
}: {
  sg: MetadataSuggestion;
  decisions: ReconcileDecision[];
  onUse: () => void;
  onKeep: () => void;
}) {
  // The PREMISE is part of the match: a choice made against a value the owner
  // has since edited is no longer this difference's answer.
  const used = decisions.some((d) => decisionMatchesSuggestion(d, sg));
  return (
    <div className="list-row stack-sm" style={ROW}>
      <div dir="auto" style={{ textAlign: 'start' }}>
        <strong>{sg.pieceKey}</strong>
        {/* ONE line, ONE isolate, each value nested in its own: as sibling
            isolates beside a Farsi key the line ran right to left. The same
            grammar as Review Setar setup — field: yours → archive's — with an
            empty value said as "none", never a dash beside the separators. */}
        <div className="tiny faint">
          <span dir="ltr">
            {FIELD_NAMES[sg.field]}: {sg.from ? <span dir="auto">{sg.from}</span> : 'none'} → <span dir="auto">{sg.to}</span>
            {sg.provisional ? ' · the registry marks this identity provisional' : null}
          </span>
        </div>
      </div>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }} role="group" aria-label={`${FIELD_LABELS[sg.field]} of ${sg.pieceKey}`}>
        <button type="button" className={`option btn-touch${!used ? ' selected' : ''}`} aria-pressed={!used} onClick={onKeep}>
          Keep my value
        </button>
        <button type="button" className={`option btn-touch${used ? ' selected' : ''}`} aria-pressed={used} onClick={onUse}>
          Use archive value
        </button>
      </div>
    </div>
  );
}

function Summary({ plan, done = false, durable, fromArchive }: { plan: ImportPlan; done?: boolean; durable: Durability; fromArchive: number }) {
  const s = plan.summary;
  // The fields chosen from the archive are said as what Apply sets; "update 0"
  // beside them read as a contradiction, so a zero update count gives way.
  const updated = s.updatedLessons || !fromArchive ? ` · ${done ? 'Updated' : 'will update'} ${s.updatedLessons}` : '';
  const used = fromArchive ? ` · ${done ? 'set' : 'will set'} ${fromArchive} field${fromArchive === 1 ? '' : 's'} to the archive’s value` : '';
  // Questions are counted as they stand: still open, or answered and changeable
  // until Apply — never "0 to decide" beside a list of answers on screen.
  const answered = plan.answered.length;
  const questions = s.questions > 0 ? `${s.questions} still to decide${answered ? ` · ${answered} answered` : ''}` : answered > 0 ? `all ${answered} answered` : null;
  const groups = attentionGroups(plan.attention, plan.source.sessions);
  const others = [
    s.metadata ? `${s.metadata} archive change${s.metadata === 1 ? '' : 's'} to look at` : null,
    s.attention ? `${s.attention} needing attention` : null,
    s.suppressed ? `${s.suppressed} hidden or removed by you` : null,
  ].filter(Boolean);
  return (
    <div className="stack-sm">
      <div className="tiny" style={{ textAlign: 'start' }}>
        <span dir="ltr">
          {s.unchanged && !fromArchive
            ? [CURRENT[durable], ...others].join(' · ')
            : [`${done ? 'Added' : 'Will add'} ${s.addedItems} pieces and ${s.addedLessons} classes${updated}${used}`, questions, ...others].filter(Boolean).join(' · ')}
        </span>
      </div>
      {/* What needs attention: ONE line per CLASS naming what it holds, then
          each way to answer them said ONCE — the path-by-path notes wait in
          Technical details. */}
      {plan.attention.length > 0 && (
        <div className="tiny stack-sm" style={{ textAlign: 'start' }}>
          {groups.map((g) => (
            <div key={g.n ?? 'none'}>
              <strong>{g.n === null ? 'Outside a class folder' : `Class ${g.n}`}</strong>
              {' — '}
              {g.causes.map((c) => `${ACTIONS[c.action].title}${c.count > 1 ? ` (${c.count})` : ''}`).join('; ')}.
            </div>
          ))}
          {[...new Set(groups.flatMap((g) => g.causes.map((c) => ACTIONS[c.action].step)))].map((step) => (
            <div key={step}>{step}</div>
          ))}
        </div>
      )}
    </div>
  );
}

/** The archive's own path-level notes, on demand inside Technical details. */
function AttentionDetails({ attention }: { attention: SourceDiagnostic[] }) {
  return (
    <div className="stack-sm">
      <div className="section-label">Needing attention, file by file ({attention.length})</div>
      <ul className="tiny faint stack-sm" style={{ margin: 0, listStyle: 'none', padding: 0 }}>
        {/* The archive's sentence about a path: one LTR line, the path
            resolving its own direction inside it. */}
        {attention.map((d, i) => (
          <li key={`${d.path}-${i}`} style={{ textAlign: 'start' }}>
            <span dir="ltr">
              <span dir="auto">{displayReferencePath(d.path)}</span> — {displayReferencePath(d.reason)}
            </span>
          </li>
        ))}
      </ul>
      <p className="tiny faint" style={{ textAlign: 'start', margin: 0 }}>
        <span dir="ltr">
          These are the archive’s own words. A new piece, a class roster or a misnamed file is settled in Setar
          classes on the Mac (Applications or Spotlight), which edits, validates and publishes for you — never by hand-editing PIECES.csv
          or RENAME-LOG.csv, and running the NAS job again changes nothing until then.
        </span>{' '}
        <a href={RUNBOOK} target="_blank" rel="noreferrer">
          How to fix each one
        </a>
      </p>
    </div>
  );
}

/**
 * What the owner deleted, skipped, unlinked or hid — each one a decision a
 * refresh respects — listed so ONE of them can be lifted. Restoring lifts that
 * exact decision (its kind, its target and its item scope) and nothing else;
 * the next Refresh brings back what the archive still describes.
 */
function Recovery({ source, last, ack, onRestore }: {
  source: ArchiveSource;
  last: { target: RestoreTarget; label: string } | null;
  ack: Ack | undefined;
  onRestore: (target: RestoreTarget, label: string) => void;
}) {
  const items = useStore((s) => s.db.items);
  const lessons = useStore((s) => s.db.lessons);
  // Restore removes its own row, button and all: keyboard focus moves to the
  // section's summary, which stays, instead of falling to the page.
  const summary = useRef<HTMLElement>(null);
  const rows = source.suppressions;
  if (rows.length === 0 && !last) return null;
  const run = (target: RestoreTarget, label: string) => {
    onRestore(target, label);
    summary.current?.focus();
  };
  // Generated English around ONE source value (a piece key, a class pair, a
  // path), each in its own isolate — the value resolves its own direction.
  const describe = (x: SourceSuppression): { lead: string; name: string; tail: string; owner?: string; there: boolean } => {
    if (x.kind === 'session') {
      const there = source.sessions.some((s) => String(s.n) === x.ref && !s.unavailable);
      if (x.itemId) {
        const mine = lessons.find((l) => l.id === x.itemId);
        return { lead: 'Class ', name: x.ref, tail: mine ? ` — kept separate from your class of ${mine.date}` : ' — kept separate from a class no longer here', there };
      }
      return { lead: 'Class ', name: x.ref, tail: ' — deleted or skipped', there };
    }
    if (x.kind === 'piece') {
      return { lead: 'Piece ', name: x.ref, tail: ' — deleted or skipped', there: source.pieces.some((p) => p.key === x.ref && !p.unavailable) };
    }
    if (x.kind === 'link') {
      const n = x.ref.slice(0, x.ref.indexOf(':'));
      const key = x.ref.slice(x.ref.indexOf(':') + 1);
      return { lead: `Class ${n} and `, name: key, tail: ' — unlinked', there: source.sessions.some((s) => String(s.n) === n && s.members.some((m) => m.key === key)) };
    }
    const owner = x.itemId ? items.find((i) => i.id === x.itemId)?.title : undefined;
    return {
      lead: 'File ',
      name: displayReferencePath(x.ref),
      tail: x.itemId ? (owner ? ' — hidden on ' : ' — hidden on an item that no longer exists') : ' — hidden everywhere',
      // The item's title is the owner's text: its own isolate, never fused.
      ...(x.itemId && owner ? { owner } : {}),
      there: source.sessions.some((s) => s.resources.some((r) => r.path === x.ref && !r.unavailable)),
    };
  };
  return (
    <details className="card card-quiet stack-sm" open={last ? true : undefined}>
      <summary className="small" ref={summary}>
        Hidden and removed from the archive ({rows.length})
      </summary>
      {last && (
        <SaveStatus
          ack={ack}
          subject={
            <>
              <span dir="ltr">
                Restore of <span dir="auto">{last.label}</span>:
              </span>{' '}
            </>
          }
          onRetry={() => run(last.target, last.label)}
        />
      )}
      <p className="tiny faint" style={{ textAlign: 'start' }}>
        <span dir="ltr">
          Restoring lifts that one decision; the next Refresh brings back what the archive still describes. Notes,
          links and files you deleted are not in the archive and cannot come back from it — restore those from a
          backup.
        </span>{' '}
        <a href={RUNBOOK} target="_blank" rel="noreferrer">
          The archive runbook
        </a>
      </p>
      <ul className="stack-sm" role="list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {rows.map((x) => {
          const key = `${x.kind}\u0000${x.ref}\u0000${x.itemId ?? ''}`;
          const { lead, name, tail, owner, there } = describe(x);
          const what = `${lead}${name}${tail}${owner ?? ''}`;
          return (
            <li key={key} className="row between" style={{ gap: 8, flexWrap: 'wrap' }}>
              <span className="small" style={{ textAlign: 'start' }}>
                <span dir="ltr">{lead}</span>
                <span dir="auto">{name}</span>
                <span dir="ltr">{tail}</span>
                {owner && <span dir="auto">{owner}</span>}
                <span className="tiny faint" dir="ltr">
                  {there ? ' · the archive still describes it' : ' · not described by the latest index'}
                </span>
              </span>
              <button type="button" className="btn btn-sm btn-touch" aria-label={`Restore ${what}`} onClick={() => run({ kind: x.kind, ref: x.ref, ...(x.itemId ? { itemId: x.itemId } : {}) }, what)}>
                Restore
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

/**
 * Why an open question is asked. Only a CLEARED answer leaves one open that
 * would not be asked unprompted (no exact-name piece, or at most one class).
 */
function askedSentence(q: ReconcileQuestion): string {
  const cleared = 'You cleared your answer, so Apply writes nothing for it; answer it, or a later refresh decides it unasked.';
  if (q.kind === 'item') return q.candidates.length ? 'An existing piece has this exact name.' : `No existing piece has this name now. ${cleared}`;
  if (q.candidates.length === 1 && q.candidates[0]!.why === PLANNED_CLASS_WHY) {
    return 'Is this the class you planned in Compass? Link keeps your commitments, questions and notes on it and adds the archive’s files.';
  }
  return q.candidates.length > 1 ? 'More than one class matches this session.' : `${q.candidates.length ? 'One class' : 'No class'} matches this session now. ${cleared}`;
}

/** The answers a question offers, each with the one decision it sends. */
function answersFor(q: ReconcileQuestion): { label: string; decision: ReconcileDecision }[] {
  if (q.kind === 'item') {
    const pieceKey = q.pieceKey!;
    return [
      ...q.candidates.map((c) => ({ label: `Link to “${c.title}”`, decision: { kind: 'link-item', pieceKey, itemId: c.id } as const })),
      { label: 'Create separately', decision: { kind: 'create-item', pieceKey } },
      { label: 'Skip', decision: { kind: 'skip-item', pieceKey } },
    ];
  }
  const sessionN = q.sessionN!;
  return [
    ...q.candidates.map((c) => ({ label: `Link to “${c.title}”`, decision: { kind: 'link-lesson', sessionN, lessonId: c.id } as const })),
    { label: 'Create separately', decision: { kind: 'create-lesson', sessionN } },
    { label: 'Skip', decision: { kind: 'skip-lesson', sessionN } },
  ];
}

function sameTarget(a: ReconcileDecision, b: ReconcileDecision): boolean {
  // A FIELD decision is keyed by its record and field, not merely its piece:
  // keyed by piece alone, choosing a composer evicted the dastgāh choice made a
  // moment earlier, and either one evicted a Link/Skip answer about the same
  // piece.
  const key = (d: ReconcileDecision) =>
    d.kind === 'apply-field'
      ? `field:${d.itemId}:${d.field}`
      : d.kind === 'merge-lesson' || d.kind === 'separate-lesson' || d.kind === 'clear-duplicate'
        ? `duplicate:${d.sessionN}:${d.lessonId}`
        : 'pieceKey' in d
        ? `piece:${d.pieceKey}`
        : 'sessionN' in d
          ? `session:${d.sessionN}`
          : '';
  return key(a) === key(b) && key(a) !== '';
}


/** Each kind of attention, said as the one thing to do about it (by published code, never by wording). */
/** The musical decisions are answered in the installed Mac action, which opens at the outstanding classes. */
const IN_SETAR_CLASSES = 'Answer these in Setar classes on the Mac (Applications or Spotlight): it opens at the classes above and shows what each answer changes before anything is written.';

const ACTIONS: Record<DiagnosticAction, { title: string; step: string }> = {
  register: { title: 'a piece the archive does not know yet', step: IN_SETAR_CLASSES },
  roster: { title: 'a class roster to confirm', step: IN_SETAR_CLASSES },
  rename: { title: 'a filename the archive cannot read', step: 'Rename it to <role>-<piece>.<ext> with the maintenance tool (rename).' },
  'file-type': { title: 'a file type the archive does not index', step: 'Save it as .mp4, .pdf or .jpg in the same folder; nothing else is needed.' },
  'real-file': { title: 'a link or non-file in a class folder', step: 'Put the real file there instead; links are never followed.' },
  'rename-log': { title: 'the rename log cannot say where a file went', step: 'Record that one exact rename again with the maintenance tool (rename).' },
  other: { title: 'other notes from the archive', step: 'Technical details below say what each one is.' },
};

/**
 * Attention grouped by CLASS — the class each note's folder belongs to,
 * matched by the published folder, never parsed — and within it by what to
 * do, so one class with one cause is one line, never repeated per file.
 */
function attentionGroups(attention: SourceDiagnostic[], sessions: ArchiveSource['sessions']) {
  const groups = new Map<number | null, Map<DiagnosticAction, number>>();
  for (const d of attention) {
    const n = sessions.find((x) => d.path === x.folder || d.path.startsWith(`${x.folder}/`))?.n ?? null;
    const causes = groups.get(n) ?? new Map<DiagnosticAction, number>();
    const action = diagnosticAction(d);
    causes.set(action, (causes.get(action) ?? 0) + 1);
    groups.set(n, causes);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a ?? Infinity) - (b ?? Infinity))
    .map(([n, causes]) => ({ n, causes: [...causes.entries()].map(([action, count]) => ({ action, count })) }));
}

/** Plain names for the registry fields an improvement can touch (the choice group's accessible name). */
const FIELD_LABELS: Record<MetadataField, string> = {
  dastgahAvaz: 'dastgāh',
  gusheh: 'gusheh',
  form: 'form',
  composer: 'composer',
};

/** A stacked row starts where the section does: `.list-row` centres its children, which floated each one mid-page. */
const ROW = { alignItems: 'flex-start' } as const;

/** The same fields as the item form names them, for the difference line the owner reads. */
const FIELD_NAMES: Record<MetadataField, string> = {
  dastgahAvaz: 'Dastgāh / Āvāz',
  gusheh: 'Gusheh',
  form: 'Form',
  composer: 'Composer / maestro',
};
