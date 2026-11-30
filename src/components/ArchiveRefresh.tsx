import { useMemo, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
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
import { SaveStatus, useAcknowledgedSaves } from './ui';
import { DuplicateQuestion } from './LessonReconcile';

// ---------------------------------------------------------------------------
// "Refresh Setar archive" — the ONE routine action.
//
// No filesystem picker, no URL to type, no crawler output. It fetches the
// latest PUBLISHED index (a small JSON file the NAS scanner writes to its own
// branch of the private data repository), says what would change, asks only
// the questions that genuinely need an owner, and applies the lot in one go.
//
// It is deliberately honest about what it knows: the index was FETCHED at a
// device-local time and CHANGED when the scanner last published something
// different. Neither is proof that a scan ran recently, and this never says
// "last scanned" — Refresh reads what the NAS job last PUBLISHED; it never
// rescans the NAS.
// ---------------------------------------------------------------------------

/** The owner's runbook for every source declaration this screen can point to. */
const RUNBOOK = 'https://github.com/ethan-ghoreishi/practice-compass/blob/main/docs/setar-archive.md#7-when-refresh-says-something-needs-attention';

type Phase =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'error'; message: string }
  | { kind: 'done'; message: string; plan?: ImportPlan; commitSha?: string; fromArchive: number }
  | { kind: 'preview'; fetched: FetchedIndex; rev: number; plan: ImportPlan; notice?: string };

export default function ArchiveRefresh() {
  const db = useStore((s) => s.db);
  const preview = useStore((s) => s.previewArchiveImport);
  const commit = useStore((s) => s.commitArchiveImport);
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [decisions, setDecisions] = useState<ReconcileDecision[]>([]);
  const [instrumentId, setInstrumentId] = useState<string>('');

  const source = archiveFor(db, SETAR_ARCHIVE_ID);
  // FIRST USE picks the instrument only when there is no doubt about it. An
  // archive already bound keeps its own instrument for good.
  const candidates = useMemo(
    () => db.instruments.filter((i) => i.active && (/setar/i.test(i.name) || i.name.includes('سه'))),
    [db.instruments],
  );
  const chosen = source?.instrumentId ?? (candidates.length === 1 ? candidates[0]!.id : instrumentId);

  const access = describeArchiveAccess({
    indexFetchedAt: phase.kind === 'preview' ? phase.fetched.fetchedAt.slice(0, 16).replace('T', ' ') : null,
    indexChangedAt: source ? source.acceptedAt.slice(0, 16).replace('T', ' ') : null,
    baseUrl: getNasBaseUrl(),
  });
  const rootUrl = archiveRootUrl(getNasBaseUrl());

  function showPlan(fetched: FetchedIndex, nextDecisions: ReconcileDecision[], notice?: string) {
    const { plan, rev } = preview({
      index: fetched.index,
      instrumentId: chosen,
      decisions: nextDecisions,
      verifiedBase: rootUrl ?? undefined,
    });
    setPhase({ kind: 'preview', fetched, rev, plan, ...(notice ? { notice } : {}) });
  }

  async function startRefresh() {
    if (!chosen) {
      setPhase({ kind: 'error', message: 'Choose which instrument this archive belongs to first.' });
      return;
    }
    setPhase({ kind: 'working' });
    setDecisions([]);
    const result = await fetchPublishedIndex();
    if (!result.ok) {
      setPhase({ kind: 'error', message: result.error });
      return;
    }
    showPlan(result.value, []);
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

  async function apply() {
    if (phase.kind !== 'preview') return;
    const { fetched, rev } = phase;
    setPhase({ kind: 'working' });
    const result = await commit({
      index: fetched.index,
      instrumentId: chosen,
      decisions,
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
          ? decisions.filter((d) => !result.staleDecisions!.includes(d))
          : decisions;
        setDecisions(kept);
        // Said, never silent: the choice the owner made is no longer on screen.
        showPlan(fetched, kept, result.message);
        setPhase((p) => (p.kind === 'preview' ? p : { kind: 'error', message: result.message }));
        return;
      }
      setPhase({ kind: 'error', message: result.message });
      return;
    }
    setPhase({ kind: 'done', message: result.message, plan: phase.plan, commitSha: fetched.commitSha, fromArchive });
  }

  // A restore changes what a preview on screen was decided against: look again.
  const afterRestore = () => {
    if (phase.kind === 'preview') showPlan(phase.fetched, decisions);
  };

  const plan = phase.kind === 'preview' ? phase.plan : undefined;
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
          {source && (
            <div>
              <span dir="ltr">Accepted index {source.indexHash.slice(0, 12)}</span>
            </div>
          )}
          <div>
            <span dir="ltr">{access.media}</span>
          </div>
          {plan && (
            <div>
              <span dir="ltr">
                Index {plan.indexHash.slice(0, 12)}
                {phase.kind === 'preview' && phase.fetched.commitSha ? ` · published commit ${phase.fetched.commitSha.slice(0, 7)}` : ''}
              </span>
            </div>
          )}
          {rootUrl && (
            <a className="tiny" href={rootUrl} target="_blank" rel="noreferrer">
              Open archive root
            </a>
          )}
          {plan && plan.attention.length > 0 && <AttentionDetails plan={plan} />}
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

      {phase.kind === 'done' && (
        <div className="tiny" aria-live="polite" style={{ textAlign: 'start' }}>
          <span dir="ltr">{phase.message}</span>
          {phase.plan && <Summary plan={phase.plan} done commitSha={phase.commitSha} fromArchive={phase.fromArchive} />}
        </div>
      )}

      {phase.kind === 'preview' && phase.notice && (
        <p className="tiny" role="status" style={{ margin: 0, color: 'var(--tone-alert)' }}>
          {phase.notice}
        </p>
      )}
      {phase.kind === 'preview' && plan && (
        <div className="stack-sm">
          <Summary plan={plan} commitSha={phase.fetched.commitSha} fromArchive={fromArchive} />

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
              aria-describedby={plan.questions.length > 0 && !plan.summary.unchanged ? 'pc-refresh-undecided' : undefined}
              onClick={() => void apply()}
            >
              {plan.summary.unchanged ? 'Already current' : 'Apply'}
            </button>
            {plan.questions.length > 0 && !plan.summary.unchanged && (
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

      {source && <Recovery source={source} onRestored={afterRestore} />}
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

function Summary({ plan, done = false, fromArchive }: { plan: ImportPlan; done?: boolean; commitSha?: string; fromArchive: number }) {
  const s = plan.summary;
  // The fields chosen from the archive are said as what Apply sets; "update 0"
  // beside them read as a contradiction, so a zero update count gives way.
  const updated = s.updatedLessons || !fromArchive ? ` · ${done ? 'Updated' : 'will update'} ${s.updatedLessons}` : '';
  const used = fromArchive ? ` · ${done ? 'set' : 'will set'} ${fromArchive} field${fromArchive === 1 ? '' : 's'} to the archive’s value` : '';
  // Questions are counted as they stand: still open, or answered and changeable
  // until Apply — never "0 to decide" beside a list of answers on screen.
  const answered = plan.answered.length;
  const questions = s.questions > 0 ? `${s.questions} still to decide${answered ? ` · ${answered} answered` : ''}` : answered > 0 ? `all ${answered} answered` : null;
  const others = [
    s.metadata ? `${s.metadata} archive change${s.metadata === 1 ? '' : 's'} to look at` : null,
    s.attention ? `${s.attention} needing attention` : null,
    s.suppressed ? `${s.suppressed} hidden or removed by you` : null,
  ].filter(Boolean);
  return (
    <div className="stack-sm">
      <div className="tiny" style={{ textAlign: 'start' }}>
        <span dir="ltr">
          {s.unchanged
            ? ['Already current.', ...others].join(' · ')
            : [`${done ? 'Added' : 'Will add'} ${s.addedItems} pieces and ${s.addedLessons} classes${updated}${used}`, questions, ...others].filter(Boolean).join(' · ')}
        </span>
      </div>
      {s.unchanged && (
        <div className="tiny faint" style={{ textAlign: 'start' }}>
          This is the index the NAS job last published. If you changed the archive and nothing moved here, the job has
          not published yet (it runs every 15 minutes) or it failed: opening Setar classes on the Mac says which.
        </div>
      )}
      {/* What needs attention, ONE group per CLASS naming each decision it
          holds and the one way to answer them — the path-by-path notes wait
          in Technical details. */}
      {plan.attention.length > 0 && (
        <div className="tiny stack-sm" style={{ textAlign: 'start' }}>
          {attentionGroups(plan.attention, plan.source.sessions).map((g) => (
            <div key={g.n ?? 'none'}>
              <strong>{g.n === null ? 'Outside a class folder' : `Class ${g.n}`}</strong>
              {' — '}
              {g.causes.map((c) => `${ACTIONS[c.action].title}${c.count > 1 ? ` (${c.count})` : ''}`).join('; ')}.{' '}
              {[...new Set(g.causes.map((c) => ACTIONS[c.action].step))].join(' ')}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** The archive's own path-level notes, on demand inside Technical details. */
function AttentionDetails({ plan }: { plan: ImportPlan }) {
  return (
    <div className="stack-sm">
      <div className="section-label">Needing attention, file by file ({plan.attention.length})</div>
      <ul className="tiny faint stack-sm" style={{ margin: 0, listStyle: 'none', padding: 0 }}>
        {/* The archive's sentence about a path: one LTR line, the path
            resolving its own direction inside it. */}
        {plan.attention.map((d, i) => (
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
function Recovery({ source, onRestored }: { source: ArchiveSource; onRestored: () => void }) {
  const items = useStore((s) => s.db.items);
  const lessons = useStore((s) => s.db.lessons);
  const restore = useStore((s) => s.restoreArchiveSuppression);
  const saves = useAcknowledgedSaves();
  // ONE outcome slot for the section, not one per row: a restored row leaves
  // the list the moment the store lifts it, and its Saving…/Not saved and Try
  // again must outlive it until storage has answered.
  const [last, setLast] = useState<{ target: Pick<SourceSuppression, 'kind' | 'ref' | 'itemId'>; label: string } | null>(null);
  // Restore removes its own row, button and all: keyboard focus moves to the
  // section's summary, which stays, instead of falling to the page.
  const summary = useRef<HTMLElement>(null);
  const rows = source.suppressions;
  if (rows.length === 0 && !last) return null;
  const run = (target: Pick<SourceSuppression, 'kind' | 'ref' | 'itemId'>, label: string) => {
    setLast({ target, label });
    saves.run('restore', label, () => restore(source.id, target), { current: () => label, again: () => undefined, saved: onRestored });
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
          ack={saves.states.restore}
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
const IN_SETAR_CLASSES = 'Answer in Setar classes on the Mac (Applications or Spotlight): it opens at this class’s questions and shows what each answer changes before anything is written.';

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
