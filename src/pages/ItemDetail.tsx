import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  attachmentPolicy,
  BLOCK_MODE_LABELS,
  FOCUS_LABELS,
  ITEM_STATUS_LABELS,
  ITEM_STATUS_ORDER,
  ITEM_TYPE_LABELS,
  RATING_LABELS,
  REVIEW_MODE_LABELS,
  hasValue,
  valueLabel,
  vocabulary,
  partsOf,
  pickNextPart,
  RESULT_LABELS,
  stallHint,
  itemFiles,
  itemOwnedAttachments,
  type BlockResult,
  type GuitarFields,
  type PersianFields,
  type PracticeItem,
  pendingScheduleConflict,
  nextPractice,
  preparationDatesByItem,
  returnIntentOf,
  studyPromptsFor,
  todayISODate,
  type ReturnIntent,
  type ISODate,
  type PracticeItem as PracticeItemT,
  type Review,
  associationsForItem,
} from '../domain';
import { useStore } from '../store/useStore';
import { getMaterial, instrumentName, itemBlocks, materialLabel } from '../store/lookups';
import { defaultStartInput } from '../store/sessionHelpers';
import { addAttachment, formatBytes, removeAttachment } from '../store/attachments';
import ItemForm from '../components/ItemForm';
import { strandForKind, type ItemKind } from '../components/itemKinds';
import { ItemAgenda } from '../components/LessonAgenda';
import { itemToValues, valuesToCreateInput, type ItemFormValues } from '../components/itemFormValues';
import { GUITAR_FIELDS, PERSIAN_FIELDS } from '../components/itemFields';
import ItemMaterial from '../components/ItemMaterial';
import ReferenceEditor from '../components/ReferenceEditor';
import ItemNotes from '../components/ItemNotes';
import { Field, OptionPills, Stars, StatusBadge, Stat } from '../components/ui';
import { ArrowLeftIcon, PlayIcon, PlusIcon } from '../components/icons';
import {
  formatMinutes,
  relativeDay,
  relativeFromDateTime,
  formatDateTimeISO,
  reviewDateDraftFor,
  type ReviewDateDraft,
} from '../components/format';
import { useDecisionNow } from '../components/useDecisionNow';

const RESULT_TONE: Record<BlockResult, string> = {
  worse: 'var(--tone-alert)',
  same: 'var(--tone-warn)',
  slightly_better: 'var(--tone-progress)',
  stable_alone: 'var(--tone-good)',
  stable_in_context: 'var(--tone-good)',
  performable: 'var(--tone-good)',
  not_logged: 'var(--text-faint)',
};

const RESULT_HEIGHT: Record<BlockResult, number> = {
  worse: 8,
  same: 14,
  slightly_better: 20,
  stable_alone: 28,
  stable_in_context: 34,
  performable: 40,
  not_logged: 6,
};

export default function ItemDetail() {
  const { id } = useParams();
  const db = useStore((s) => s.db);
  const startSession = useStore((s) => s.startSession);
  const setItemStatus = useStore((s) => s.setItemStatus);
  const updateItem = useStore((s) => s.updateItem);
  const deleteItem = useStore((s) => s.deleteItem);
  const scheduleReviewAgain = useStore((s) => s.scheduleReviewAgain);
  const navigate = useNavigate();
  const location = useLocation();
  // Explicit, safe return context: back to where the item was opened from.
  const from = (location.state as { from?: string } | null)?.from ?? '/repertoire';
  const fromLabel = from === '/' ? 'Today' : from.startsWith('/lessons') ? 'Lessons' : from.startsWith('/pathway') ? 'Stage' : from.startsWith('/items/') ? 'Piece' : 'Repertoire';
  // The date controls below decide against TODAY, so this page cannot freeze
  // its clock at mount: a tab left open across local midnight would otherwise
  // offer (and write) yesterday's "today".
  const now = useDecisionNow();
  // Arriving via "add details" (QuickAdd) opens the form straight away.
  const [editing, setEditing] = useState(Boolean((location.state as { edit?: boolean } | null)?.edit));
  // A save the store REFUSED (an ambiguous pending schedule it will not guess
  // at) has to be visible where the save happened, not swallowed.
  const [saveRefusal, setSaveRefusal] = useState<string | null>(null);

  const item = db.items.find((i) => i.id === id);
  const blocks = useMemo(() => (item ? itemBlocks(db, item.id) : []), [db, item]);

  if (!item) {
    return (
      <div className="stack">
        <Link to="/repertoire" className="link">
          ← Back to repertoire
        </Link>
        <div className="card">This item no longer exists.</div>
      </div>
    );
  }

  const material = getMaterial(db, item.materialId);
  const stage = item.stageId ? db.pathwayStages.find((s) => s.id === item.stageId) : undefined;
  const vocab = vocabulary(db.musicTerms);
  // One reader for every classifying value: a term's current name, or the
  // owner's own text exactly as written.
  const persianEntries = PERSIAN_FIELDS.filter((f) => hasValue(item.persian?.[f.key as keyof PersianFields]));
  const guitarEntries = GUITAR_FIELDS.filter((f) => item.guitar?.[f.key as keyof GuitarFields]);
  const trend = [...blocks].reverse(); // chronological

  function start() {
    if (!item) return;
    startSession(defaultStartInput(item));
    navigate('/active');
  }

  function handleEdit(values: ItemFormValues, kind: ItemKind) {
    if (!item) return;
    // Theory / listening study carries its strand; leaving that kind clears
    // it, and any other strand the item already had is left alone.
    const strand = strandForKind(kind) ?? (item.strand === 'reading_theory' ? undefined : item.strand);
    const refusal = updateItem(item.id, { ...valuesToCreateInput(values), strand });
    setSaveRefusal(refusal);
    if (!refusal) setEditing(false);
  }

  if (editing) {
    return (
      <div className="stack">
        <button className="link row" style={{ background: 'none', border: 'none' }} onClick={() => setEditing(false)}>
          <ArrowLeftIcon width={16} height={16} /> Cancel edit
        </button>
        <h1 className="page-title">Edit item</h1>
        {saveRefusal && (
          <div className="card card-quiet small" role="alert" style={{ color: 'var(--tone-warn)' }}>
            <span dir="ltr">{saveRefusal}</span>
          </div>
        )}
        <ItemForm initial={itemToValues(item)} itemId={item.id} submitLabel="Save changes" onSubmit={handleEdit} onCancel={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <Link to={from} className="link row" style={{ gap: 4, width: 'fit-content' }}>
        <ArrowLeftIcon width={16} height={16} /> {fromLabel}
      </Link>

      {/* Title and the details that belong to it in ONE group, so a Farsi
          item's name and its own metadata line align to the same edge. */}
      <header className="stack-sm" dir="auto" style={{ textAlign: 'start' }}>
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <h1 className="page-title">
            {item.title}
          </h1>
          <StatusBadge status={item.status} />
        </div>
        {/* ITEM_TYPE_LABELS is generated English metadata, never user text —
            it gets its own dir="ltr" isolate. The instrument name is the
            owner's own editable text (renameable in Settings, Farsi
            included), so it gets dir="auto" instead of being pinned to a
            foreign LTR base. stage.code and the material label stay bare:
            both are user-authored and can be Farsi themselves (the Setar/Tar
            seeds author stage codes in Farsi too), so they correctly share
            the group's own resolved direction rather than being pinned to a
            foreign one. */}
        <div className="row-wrap small dim">
          <span dir="auto">{instrumentName(db, item.instrumentId)}</span>
          <span className="faint">·</span>
          <span dir="ltr">{ITEM_TYPE_LABELS[item.itemType]}</span>
          {stage && (
            <>
              <span className="faint">·</span>
              <Link to={`/pathway/${stage.pathwayId}/${stage.id}`} className="link">
                {stage.code}
              </Link>
            </>
          )}
          {material && (
            <>
              <span className="faint">·</span>
              <span>{materialLabel(material)}</span>
            </>
          )}
        </div>
        {/* Generated English metadata, never user text — each gets its own
            dir="ltr" isolate so it can't inherit the title's RTL base. */}
        <div className="row-wrap" style={{ gap: 16, marginTop: 4 }}>
          <span className="row tiny faint" style={{ gap: 6 }}>
            <Stars value={item.importance} /> {RATING_LABELS.importance.toLowerCase()}
          </span>
          <span className="tiny faint" dir="ltr">
            {RATING_LABELS.difficulty.toLowerCase()} {item.difficulty}/5
          </span>
          {item.saturationWarning && (
            <span className="tiny warn-flag" dir="ltr">saturated — consider resting</span>
          )}
        </div>
      </header>

      <div className="row">
        <button className="btn btn-primary btn-lg grow" onClick={start}>
          <PlayIcon /> Start a block
        </button>
        <button className="btn btn-lg" onClick={() => setEditing(true)}>
          Edit
        </button>
      </div>

      <ConnectedTo item={item} />

      {/* Commitments and questions, each naming its own class. */}
      <ItemAgenda itemId={item.id} />

      <div className="card grid-stats">
        <Stat value={item.timesPractised} label="Blocks" />
        <Stat value={formatMinutes(item.totalMinutes)} label="Total time" />
        <Stat value={relativeFromDateTime(item.lastPractisedAt, now)} label="Last practised" />
        {/* When it comes back is answered ONCE, by Next practice below — a
            second tile printing the same stored date read as two decisions. */}
      </div>
      <div className="tiny faint" style={{ marginTop: -6 }}>
        {(item.reviewMode ?? 'auto') === 'manual'
          ? 'Reviews: you set the dates.'
          : (item.reviewMode ?? 'auto') === 'interval'
            ? `Reviews: every ${item.reviewIntervalDays ?? 7} days.`
            : item.srReps
              ? `Spaced repetition · ${item.srReps} good review${item.srReps === 1 ? '' : 's'} · ease ${(item.srEase ?? 2.5).toFixed(1)}.`
              : 'Reviews: spaced repetition (auto).'}
      </div>

      <NextPracticeCard item={item} now={now} />

      <ScheduleAgain
        item={item}
        today={todayISODate(now)}
        conflict={pendingScheduleConflict(item, db.reviews)}
        onSchedule={(date) => scheduleReviewAgain(item.id, date)}
      />

      <ReviewOwnership item={item} now={now} />

      <section className="stack-sm">
        <div className="section-label">Status</div>
        <OptionPills
          ariaLabel="Set status"
          value={item.status}
          onChange={(s) => setItemStatus(item.id, s)}
          options={ITEM_STATUS_ORDER.map((s) => ({ value: s, label: ITEM_STATUS_LABELS[s] }))}
        />
      </section>

      <PartsSection item={item} now={now} />

      <ConnectionsSection item={item} />

      <ItemNotes itemId={item.id} />

      <StudyIdeas item={item} />

      <MaterialSection item={item} />

      {trend.length > 0 && (
        <section className="stack-sm">
          <div className="section-label">Result trend</div>
          <div className="card">
            <div className="row" style={{ alignItems: 'flex-end', gap: 6, height: 48 }}>
              {trend.map((b) => (
                <span
                  key={b.id}
                  title={`${formatDateTimeISO(b.startedAt)} · ${RESULT_LABELS[b.result]}`}
                  style={{
                    width: 12,
                    height: RESULT_HEIGHT[b.result],
                    borderRadius: 3,
                    background: RESULT_TONE[b.result],
                    display: 'inline-block',
                  }}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {(persianEntries.length > 0 || guitarEntries.length > 0) && (
        <section className="stack-sm">
          <div className="section-label">Details</div>
          <div className="card grid-2">
            {persianEntries.map((f) => (
              <FieldRow key={f.key} label={f.label} value={valueLabel(item.persian![f.key as keyof PersianFields], vocab)} />
            ))}
            {guitarEntries.map((f) => (
              <FieldRow key={f.key} label={f.label} value={item.guitar![f.key as keyof GuitarFields]!} />
            ))}
          </div>
        </section>
      )}

      <BlockHistory blocks={blocks} />

      <button
        className="btn btn-danger btn-sm"
        style={{ width: 'fit-content' }}
        onClick={() => {
          if (confirm(`Delete "${item.title}" and its ${blocks.length} block(s)? This cannot be undone.`)) {
            deleteItem(item.id);
            navigate(from);
          }
        }}
      >
        Delete item
      </button>
    </div>
  );
}

const INTENT_OPTIONS: { value: ReturnIntent; label: string }[] = [
  { value: 'working', label: 'Working on this' },
  { value: 'keep_fresh', label: 'Keep fresh' },
];

/**
 * NEXT PRACTICE — why and when this item comes back, from the one derivation
 * the close screen and the suggestions read (`nextPractice`). Its stored
 * review date is shown as KEPT when the answer is earlier, never as replaced.
 * "Comes back as" is the owner's own return intention: switching it records
 * no practice and moves no date.
 */
function NextPracticeCard({ item, now }: { item: PracticeItem; now: Date }) {
  const db = useStore((s) => s.db);
  const setReturnIntent = useStore((s) => s.setReturnIntent);
  const preparationDate = useMemo(
    () => preparationDatesByItem(db.lessonAgenda, db.lessons, now).get(item.id),
    [db.lessonAgenda, db.lessons, item.id, now],
  );
  const next = nextPractice({ item, preparationDate, now });
  return (
    <section className="card card-quiet stack-sm" aria-label="Next practice">
      <div className="section-label">Next practice</div>
      <div className="small">
        <span dir="ltr">
          {next.date ? `${relativeDay(next.date, now)} · ` : ''}
          {next.sentence}
        </span>
      </div>
      {next.keptNote && (
        <div className="tiny faint">
          <span dir="ltr">{next.keptNote}</span>
        </div>
      )}
      <OptionPills
        ariaLabel="Comes back as"
        value={returnIntentOf(item)}
        onChange={(v) => setReturnIntent(item.id, v)}
        options={INTENT_OPTIONS}
      />
    </section>
  );
}

/**
 * Optional study ideas about this item's dastgāh — questions to take to your
 * teacher's recording or your own source, never facts. A tap opens Add
 * practice item as Theory / listening study with the title filled in; nothing
 * is created until you save it there.
 */
function StudyIdeas({ item }: { item: PracticeItem }) {
  const db = useStore((s) => s.db);
  if (item.strand === 'reading_theory') return null;
  const dastgah = item.persian?.dastgahAvaz;
  const prompts = studyPromptsFor(dastgah ? valueLabel(dastgah, vocabulary(db.musicTerms)) : undefined);
  if (prompts.length === 0) return null;
  return (
    <details className="disclosure">
      <summary className="small">Study ideas (optional)</summary>
      <ul className="stack-sm" role="list" style={{ listStyle: 'none', padding: 0, margin: '8px 0 0' }}>
        {prompts.map((p) => (
          <li key={p.id}>
            <Link
              className="link small"
              dir="auto"
              to={`/items/new?kind=theory&instrument=${encodeURIComponent(item.instrumentId)}&title=${encodeURIComponent(p.title)}`}
              state={{ from: `/items/${item.id}` }}
            >
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

/**
 * Études & pieces: real practice items grouped under this one. The calm answer
 * to "where do I even start" is one concrete part, picked deterministically.
 */
function PartsSection({ item, now }: { item: PracticeItem; now: Date }) {
  const db = useStore((s) => s.db);
  const addItem = useStore((s) => s.addItem);
  const startItemSession = useStore((s) => s.startItemSession);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [partRefusal, setPartRefusal] = useState<string | null>(null);

  const parts = useMemo(() => partsOf(item.id, db.items), [item.id, db.items]);
  // A part is never offered parts of its own (`partRelationRefusal`); parts
  // an item already has always show.
  const canHaveParts =
    parts.length > 0 || (!item.parentItemId && (item.itemType === 'full_piece' || item.itemType === 'exercise' || item.itemType === 'section'));
  const next = useMemo(
    () => (parts.length > 0 ? pickNextPart(item.id, db.items, db.blocks, now) : null),
    [parts.length, item.id, db.items, db.blocks, now],
  );
  const hint = useMemo(
    () => stallHint(item, db.blocks.filter((b) => b.practiceItemId === item.id)),
    [item, db.blocks],
  );

  if (!canHaveParts) return null;

  function addPart() {
    if (!title.trim()) return;
    const added = addItem({
      instrumentId: item.instrumentId,
      title,
      parentItemId: item.id,
      itemType: 'section',
      materialId: item.materialId,
      stageId: item.stageId,
    });
    // Refused only when this item may not have parts (it became a part):
    // the title stays and the reason shows.
    setPartRefusal(typeof added === 'string' ? null : added.refusal);
    if (typeof added === 'string') setTitle('');
  }

  return (
    <section className="stack-sm">
      <div className="section-label">Parts</div>

      {hint && <div className="card card-quiet small" style={{ color: 'var(--tone-warn)' }}>{hint}</div>}

      {next && (
        <div className="card card-accent row" style={{ gap: 10 }}>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="tiny" style={{ color: 'var(--accent)' }}>
              Practise this part now · 10 min
            </div>
            <div dir="auto" style={{ textAlign: 'start' }}>
              <div className="truncate">{next.score.item.title}</div>
              {/* next.reason is always English (buildReason) — its own
                  dir="ltr" isolate keeps its bidi base fixed regardless of
                  the title's. A generated line wraps, never clipped. */}
              <div className="tiny faint">
                <span dir="ltr">{next.reason}</span>
              </div>
            </div>
          </div>
          <button
            className="btn btn-sm"
            onClick={() => {
              startItemSession(next.score.item.id);
              navigate('/active');
            }}
            aria-label={`Practise ${next.score.item.title}`}
          >
            <PlayIcon />
          </button>
        </div>
      )}

      {parts.length > 0 && (
        <div className="card card-flush list">
          {parts.map((p) => (
            <Link key={p.id} to={`/items/${p.id}`} state={{ from: `/items/${item.id}` }} className="list-row card-link" dir="auto" style={{ textAlign: 'start', borderRadius: 0 }}>
              <div className="grow truncate">
                {p.title}
              </div>
              <StatusBadge status={p.status} />
            </Link>
          ))}
        </div>
      )}

      <div className="row" style={{ gap: 8 }}>
        <input
          className="input grow"
          dir="auto"
          aria-label="New part title"
          placeholder="Break off a part… e.g. bars 9–16, the forud"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addPart()}
        />
        <button className="btn" disabled={!title.trim()} onClick={addPart}>
          Add part
        </button>
      </div>
      {partRefusal && (
        <p className="tiny" role="alert" style={{ color: 'var(--tone-alert)', margin: 0 }}>
          {partRefusal}
        </p>
      )}
    </section>
  );
}

/**
 * Everything that belongs to this piece, in ONE place, empty or not: the class
 * video and score from the lessons it is linked to, files chosen from a class,
 * direct links and its own attachments — composed and deduplicated by
 * `itemFiles`, nothing new stored to show them — and the three ways to add
 * one: a link, one class file, or a small file kept on this device.
 */
function MaterialSection({ item }: { item: PracticeItem }) {
  const db = useStore((s) => s.db);
  const count = useMemo(() => itemFiles(db, item.id).length, [db, item.id]);
  return (
    <section className="stack-sm" aria-labelledby="pc-material">
      <div className="section-label" id="pc-material">
        Material{count > 0 ? ` (${count})` : ''}
      </div>
      {count === 0 && (
        <p className="tiny faint" style={{ margin: 0 }}>
          <span dir="ltr">Nothing yet — add a link, choose a file from one of your classes, or add a small file.</span>
        </p>
      )}
      <ItemMaterial itemId={item.id} />
      <ReferenceEditor itemId={item.id} />
      <ItemFilesCrud itemId={item.id} />
    </section>
  );
}

/**
 * Add/remove only. Material above already shows every attachment with its
 * preview and Open action from the composed `itemFiles` list — this stays a
 * plain CRUD surface rather than a second, partial presentation of the same
 * files (the shared Attachments component still owns that full presentation
 * for a lesson's own attachments, which nothing else displays).
 */
function ItemFilesCrud({ itemId }: { itemId: string }) {
  const all = useStore((s) => s.db.attachments);
  const list = useMemo(
    () => itemOwnedAttachments(all, itemId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [all, itemId],
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [sizeNote, setSizeNote] = useState<string | null>(null);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        const policy = attachmentPolicy(f.size, f.type || '');
        if (policy.level === 'block') {
          setSizeNote(`“${f.name}” (${formatBytes(f.size)}) was not added: ${policy.message}`);
          continue;
        }
        await addAttachment('item', itemId, f);
        if (policy.level === 'warn') {
          setSizeNote(`“${f.name}” is ${formatBytes(f.size)}. ${policy.message}`);
        }
      }
    } catch (err) {
      setSizeNote(`Not added: ${err instanceof Error ? err.message : 'this device refused the write.'}`);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <section className="stack-sm">
      <div className="row between">
        <div className="tiny faint">
          <span dir="ltr">Files kept on this device</span>
        </div>
        <button className="btn btn-ghost btn-sm" style={{ minHeight: 44 }} onClick={() => fileRef.current?.click()} disabled={busy}>
          <PlusIcon /> {busy ? 'Adding…' : 'Add file'}
        </button>
      </div>
      <input ref={fileRef} type="file" accept="application/pdf,image/*,audio/*" multiple hidden onChange={onFiles} />
      {sizeNote && (
        <div className="card card-quiet small" style={{ color: 'var(--tone-warn)' }}>
          {sizeNote}{' '}
          <button className="link tiny" style={{ background: 'none', border: 'none' }} onClick={() => setSizeNote(null)}>
            OK
          </button>
        </div>
      )}
      {list.length > 0 && (
        <div className="card card-flush list">
          {list.map((a) => (
            <div key={a.id} className="list-row" dir="auto" style={{ textAlign: 'start' }}>
              <div className="grow truncate">{a.name}</div>
              {/* Generated English metadata, never user text — its own
                  dir="ltr" isolate keeps it from inheriting a Farsi file
                  name's RTL base. */}
              <div className="tiny faint">
                <span dir="ltr">
                  {a.kind} · {formatBytes(a.size)}
                </span>
              </div>
              <button
                className="btn btn-ghost btn-sm btn-danger"
                aria-label={`Remove ${a.name}`}
                onClick={() => {
                  // The record goes first; a write this device refuses keeps the file's bytes, and says so.
                  if (confirm(`Remove "${a.name}"?`))
                    removeAttachment(a.id).catch((err) =>
                      setSizeNote(`“${a.name}” was not removed on this device — its file is kept. ${err instanceof Error ? err.message : ''}`.trim()),
                    );
                }}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Concise "why does this item exist" summary near the top: study source,
 * pathway stage, lessons, parent work — the same links, at a glance, without
 * hunting through sections. Editing them happens in Connections below.
 */
function ConnectedTo({ item }: { item: PracticeItem }) {
  const db = useStore((s) => s.db);
  const removeFromPathway = useStore((s) => s.removeFromPathway);
  const material = item.materialId ? db.materials.find((m) => m.id === item.materialId) : undefined;
  const stage = item.stageId ? db.pathwayStages.find((s) => s.id === item.stageId) : undefined;
  const pathway = stage ? db.pathways.find((p) => p.id === stage.pathwayId) : undefined;
  // The SAME relation Lessons and Connections read: linked, or covered by the
  // class's archive session — each class once.
  const lessons = associationsForItem(db, item.id).map((a) => a.lesson);
  const parent = item.parentItemId ? db.items.find((i) => i.id === item.parentItemId) : undefined;
  // A refusal is about ONE item: tagged, so it never shows under another.
  const [refusal, setRefusal] = useState<{ forItem: string; message: string | null } | null>(null);

  if (!material && !stage && lessons.length === 0 && !parent) return null;

  return (
    <div className="card card-quiet stack-sm" style={{ paddingTop: 'var(--space-3)', paddingBottom: 'var(--space-3)' }}>
      <div className="section-label" style={{ marginBottom: 0 }}>
        Connected to
      </div>
      <div className="row-wrap small" style={{ gap: 14, rowGap: 6 }}>
        {parent && (
          <span className="dim">
            Part of{' '}
            <Link to={`/items/${parent.id}`} state={{ from: `/items/${item.id}` }} className="link" dir="auto">
              {parent.title}
            </Link>
          </span>
        )}
        {material && (
          <span className="dim" dir="auto">
            <span dir="ltr">Study source:</span>{' '}
            <strong style={{ color: 'var(--text)' }}>{material.title}</strong>
          </span>
        )}
        {stage && (
          <span className="dim">
            Path:{' '}
            <Link to={`/pathway/${stage.pathwayId}/${stage.id}`} className="link" dir="auto">
              {pathway ? `${pathway.name} — ` : ''}
              {stage.code}
            </Link>
          </span>
        )}
        {lessons.length > 0 && (
          <span className="dim">
            Lessons:{' '}
            {lessons.slice(0, 3).map((l, i) => (
              <span key={l.id}>
                {i > 0 && ', '}
                <Link to="/lessons" className="link">
                  {l.date}
                </Link>
              </span>
            ))}
            {lessons.length > 3 && ` +${lessons.length - 3}`}
          </span>
        )}
      </div>
      {stage && (
        // Organisation, never deletion: the item leaves this pathway and stays
        // in My repertoire with every note, file, link and history it has.
        <button
          className="link tiny"
          style={{ background: 'none', border: 'none', width: 'fit-content', textAlign: 'start' }}
          onClick={() => setRefusal({ forItem: item.id, message: removeFromPathway(item.id, stage.pathwayId) })}
        >
          Remove from pathway (keeps this item)
        </button>
      )}
      {refusal?.forItem === item.id && refusal.message && (
        <p className="tiny" role="alert" style={{ color: 'var(--tone-alert)', margin: 0 }}>
          {refusal.message}
        </p>
      )}
    </div>
  );
}

/**
 * Who manages this item's next review — and the one explicit way to hand that
 * back to the app.
 *
 * The transfer KEEPS the pending date. The button says so, and deliberately
 * never calls the retained date a fresh calculation: `auto` means "the app has
 * authority over this date from now on", not "the app worked this date out"
 * and not "a review happened". Nothing here records practice.
 *
 * It reads the LIVE item out of the store on every render (never a value
 * captured when the panel mounted), so reopening it, switching to another item
 * or an update arriving from elsewhere can never act on a stale date.
 */
function ReviewOwnership({ item, now: polledNow }: { item: PracticeItem; now: Date }) {
  const transfer = useStore((s) => s.useAutomaticReviewDates);
  const scheduleAgain = useStore((s) => s.scheduleReviewAgain);
  // Tagged with the item it was raised for, for the same reason the date draft
  // is: this panel survives a route parameter change, and a refusal about A
  // shown under B is a statement about the wrong item's schedule.
  const [refusal, setRefusal] = useState<{ forItem: string; message: string } | null>(null);
  // `useDecisionNow` polls at most every 30 seconds, so on a screen left open
  // across local midnight it can lag the real day — and "Review today" writes
  // a DATE. Catch that at the one instant it matters, exactly as the close
  // screen's Save does: refresh what is shown and stop, so the second tap
  // writes the day it actually is rather than the day this page was opened on.
  const [nowOverride, setNowOverride] = useState<Date | null>(null);
  const now = nowOverride ?? polledNow;
  const today = todayISODate(now);
  const mode = item.reviewMode ?? 'auto';
  const engineOwnsDate = mode === 'auto' && (!item.nextReviewDate || item.nextReviewSource === 'auto');

  return (
    <div className="stack-sm">
      <div className="section-label">Review scheduling</div>
      <div className="card card-quiet stack-sm">
        <div className="small">
          <span dir="ltr">
            {mode === 'auto'
              ? item.nextReviewDate
                ? item.nextReviewSource === 'auto'
                  ? `The app manages this: next on ${item.nextReviewDate}.`
                  : `You chose ${item.nextReviewDate}; it is protected until it comes due.`
                : 'The app manages this. Nothing is scheduled.'
              : mode === 'interval'
                ? `Fixed cadence: every ${item.reviewIntervalDays ?? 7} days.`
                : 'You set each date yourself.'}
          </span>
        </div>
        {!engineOwnsDate && (
          <button
            className="btn btn-sm"
            style={{ width: 'fit-content' }}
            onClick={() => {
              const message = transfer(item.id);
              setRefusal(message ? { forItem: item.id, message } : null);
            }}
          >
            Use automatic scheduling
          </button>
        )}
        {!engineOwnsDate && (
          <p className="tiny faint">
            <span dir="ltr">
              {item.nextReviewDate
                ? `Keeps ${item.nextReviewDate} exactly as it is and lets the app manage it from there. It records no practice and calculates no new date — real practice from here decides what changes.`
                : `Hands scheduling to the app. Nothing is scheduled yet and nothing is invented; use “${item.nextReviewDate ? 'Change review date' : 'Schedule again'}” or Review today when you want a date.`}
            </span>
          </p>
        )}
        {engineOwnsDate && !item.nextReviewDate && (
          <>
            <button
              className="btn btn-sm"
              style={{ width: 'fit-content' }}
              onClick={() => {
                const trueNow = new Date();
                if (todayISODate(trueNow) !== today) {
                  setNowOverride(trueNow);
                  return;
                }
                scheduleAgain(item.id, today);
              }}
            >
              Review today ({today})
            </button>
            <p className="tiny faint">
              <span dir="ltr">
                Puts it on today&apos;s list. Administrative only: it records no practice and no result.
              </span>
            </p>
          </>
        )}
        {refusal?.forItem === item.id && (
          <div className="small" role="alert" style={{ color: 'var(--tone-warn)' }}>
            <span dir="ltr">{refusal.message}</span>
          </div>
        )}
        <p className="tiny faint">
          <span dir="ltr">Current mode: {REVIEW_MODE_LABELS[mode]}.</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Everything a recorded block actually holds — what you noticed, what you
 * decided to try next, and any constraint the block was played under, next to
 * its date, mode, focus, result and minutes.
 *
 * `nextAction` used to be written at every close and read only at the START of
 * the next block; `observation` reached the history but `constraint` never did
 * at all. Older entries sit behind one plain disclosure rather than being
 * unreachable past the tenth block.
 */
function BlockHistory({ blocks }: { blocks: PracticeItemBlocks }) {
  const [showAll, setShowAll] = useState(false);
  const RECENT = 10;
  const shown = showAll ? blocks : blocks.slice(0, RECENT);

  return (
    <section className="stack-sm">
      <div className="section-label">Practice history</div>
      {blocks.length === 0 ? (
        <div className="card card-quiet small dim">
          <span dir="ltr">No blocks yet.</span>
        </div>
      ) : (
        <>
          <div className="card card-flush list">
            {shown.map((b) => (
              <div key={b.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                <div className="grow" style={{ minWidth: 0 }}>
                  {/* Mode/focus/date/minutes are generated English metadata —
                      one dir="ltr" isolate each so a Farsi observation below
                      cannot drag them around. */}
                  <div className="small">
                    <span dir="ltr">
                      {BLOCK_MODE_LABELS[b.mode]} · {FOCUS_LABELS[b.focus]}
                      {b.scope === 'whole' ? ' · whole-item check' : b.scope === 'focused' ? ' · focused work' : ''}
                    </span>
                  </div>
                  {b.observation && (
                    <div className="tiny faint" style={{ whiteSpace: 'pre-wrap' }}>
                      <span dir="ltr">Noticed:</span>{' '}
                      <span dir="auto">{b.observation}</span>
                    </div>
                  )}
                  {b.nextAction && (
                    <div className="tiny faint" style={{ whiteSpace: 'pre-wrap' }}>
                      <span dir="ltr">Decided to try next:</span>{' '}
                      <span dir="auto">{b.nextAction}</span>
                    </div>
                  )}
                  {b.constraint && (
                    <div className="tiny faint" style={{ whiteSpace: 'pre-wrap' }}>
                      <span dir="ltr">Constraint:</span>{' '}
                      <span dir="auto">{b.constraint}</span>
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right', flex: 'none' }}>
                  <div className="tiny" style={{ color: RESULT_TONE[b.result] }}>
                    <span dir="ltr">{RESULT_LABELS[b.result]}</span>
                  </div>
                  <div className="tiny faint">
                    <span dir="ltr">
                      {formatDateTimeISO(b.startedAt)} · {b.durationMinutes}m
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {blocks.length > RECENT && (
            <button
              className="btn btn-sm"
              style={{ width: 'fit-content' }}
              aria-expanded={showAll}
              onClick={() => setShowAll((o) => !o)}
            >
              {showAll ? 'Show recent only' : `Show all ${blocks.length} blocks`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

type PracticeItemBlocks = ReturnType<typeof itemBlocks>;

/** Where this item lives: its pathway stage and the lessons it appeared in. */
function ConnectionsSection({ item }: { item: PracticeItem }) {
  const db = useStore((s) => s.db);
  const placeItemInStage = useStore((s) => s.placeItemInStage);
  const linkItemToLesson = useStore((s) => s.linkItemToLesson);
  const unlinkItemFromLesson = useStore((s) => s.unlinkItemFromLesson);
  const [refusal, setRefusal] = useState<{ forItem: string; message: string | null } | null>(null);

  const stages = useMemo(() => {
    const pathways = db.pathways.filter((p) => !p.instrumentId || p.instrumentId === item.instrumentId);
    return pathways.flatMap((p) =>
      db.pathwayStages
        .filter((s) => s.pathwayId === p.id)
        .sort((a, b) => a.order - b.order)
        .map((s) => ({ stage: s, pathway: p })),
    );
  }, [db.pathways, db.pathwayStages, item.instrumentId]);

  // One relation for every reader: explicit links and the archive's session
  // membership, each class once. Linking a class the archive already lists —
  // one you unlinked — lifts that unlink; it never copies the membership.
  const linkedLessons = useMemo(() => associationsForItem(db, item.id), [db, item.id]);
  const linkableLessons = useMemo(() => {
    const associated = new Set(linkedLessons.map((a) => a.lessonId));
    return db.lessons
      .filter((l) => l.instrumentId === item.instrumentId && !associated.has(l.id))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.lessons, item.instrumentId, linkedLessons]);

  return (
    <section className="stack-sm">
      <div className="section-label">Connections</div>
      <div className="card stack-sm">
        <div className="field">
          <span className="field-label">Pathway stage</span>
          <select
            className="select"
            aria-label="Pathway stage this item belongs to"
            value={item.stageId ?? ''}
            onChange={(e) => setRefusal({ forItem: item.id, message: placeItemInStage(item.id, e.target.value || undefined) })}
          >
            <option value="">Not in a pathway</option>
            {stages.map(({ stage, pathway }) => (
              <option key={stage.id} value={stage.id}>
                {pathway.name} — {stage.code}
                {stage.title !== stage.code ? ` · ${stage.title}` : ''}
              </option>
            ))}
          </select>
          {refusal?.forItem === item.id && refusal.message && (
            <span className="tiny" role="alert" style={{ color: 'var(--tone-alert)' }}>
              {refusal.message}
            </span>
          )}
        </div>

        <div className="field">
          <span className="field-label">Lessons this appeared in</span>
          {linkedLessons.length === 0 && <span className="tiny faint">None linked yet.</span>}
          {linkedLessons.map(({ lesson: l, explicit }) => (
            <div key={l.id} className="row between small">
              <Link to="/lessons" className="link">
                Class on {l.date}
                {explicit ? '' : ' · in its archive'}
              </Link>
              <button
                className="btn btn-ghost btn-sm"
                title="Unlink (keeps both)"
                onClick={() => unlinkItemFromLesson(l.id, item.id)}
              >
                Unlink
              </button>
            </div>
          ))}
          {linkableLessons.length > 0 && (
            <select
              className="select"
              aria-label="Link this item to a lesson"
              value=""
              onChange={(e) => e.target.value && linkItemToLesson(e.target.value, item.id)}
            >
              <option value="">Link to a class…</option>
              {linkableLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.date}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </section>
  );
}

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="stack" style={{ gap: 2 }}>
      <span className="tiny faint">{label}</span>
      <span className="small">{value}</span>
    </div>
  );
}

/**
 * Re-arm the pending review from the item itself. Deliberately administrative:
 * it writes ONE date onto the item and its review row (creating that row when
 * none is open — the case the old date helper could not reach, which left a
 * declined review unreachable from here) and does nothing else. No block, no
 * result, no statistics, no spacing progress.
 *
 * A date chosen here is the OWNER's, so the engine protects it until it comes
 * due rather than quietly moving it on the next successful session.
 */
function ScheduleAgain({
  item,
  today,
  conflict,
  onSchedule,
}: {
  item: PracticeItemT;
  /**
   * What a box would be OFFERED for an item with no date — the same day the
   * rest of this screen is rendered against. Only consulted when the item's
   * own date moved to absent beneath an open box; the seed below takes the
   * true instant instead, because opening the panel is an action, not a paint.
   */
  today: ISODate;
  conflict: { rows: Review[]; message: string } | null;
  onSchedule: (date: ISODate) => void;
}) {
  // The draft carries the item it was opened for and that item's own date at
  // the time, and `reviewDateDraftFor` decides on EVERY render what it still
  // means. Deriving it here rather than resetting it from an effect is what
  // makes a stale date unrepresentable: the panel below only ever renders and
  // saves the reconciled value, so there is no paint in which the box shows
  // A's date while the Save button points at B.
  const [draft, setDraft] = useState<ReviewDateDraft | null>(null);
  const open = reviewDateDraftFor(draft, item, today);

  return (
    <div className="stack-sm">
      {conflict && (
        <div className="card card-quiet small" style={{ color: 'var(--tone-warn)' }}>
          <span dir="ltr">{conflict.message}</span>
        </div>
      )}
      {open ? (
        <Field label="Next review">
          <input
            className="input"
            type="date"
            aria-label="Next review date"
            value={open.text}
            onChange={(e) => setDraft({ ...open, text: e.target.value })}
            style={{ maxWidth: 200 }}
          />
          <div className="row" style={{ gap: 6 }}>
            <button
              className="btn btn-sm btn-primary"
              disabled={!open.text}
              onClick={() => {
                // `open` is the reconciled draft for the item rendered in this
                // very pass, and `onSchedule` closes over that same item — so
                // the date saved is always the one this panel is showing.
                onSchedule(open.text);
                setDraft(null);
              }}
            >
              Save date
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
          <p className="tiny faint">
            <span dir="ltr">Setting a date records no practice and changes no spaced-repetition state.</span>
          </p>
        </Field>
      ) : (
        <button
          className="btn btn-sm"
          style={{ width: 'fit-content' }}
          onClick={() => {
            // Seeded when it OPENS, from the live item and the real day —
            // never once at mount, which would offer a date that has since
            // been changed elsewhere or a "today" that has since rolled over.
            const offered = item.nextReviewDate ?? todayISODate(new Date());
            setDraft({
              forItem: item.id,
              // The item's OWN date — empty when it has none, so "no date" and
              // "a date that happens to be today" stay distinguishable.
              seeded: item.nextReviewDate ?? '',
              offered,
              text: offered,
            });
          }}
        >
          {item.nextReviewDate ? 'Change review date' : 'Schedule again'}
        </button>
      )}
    </div>
  );
}
