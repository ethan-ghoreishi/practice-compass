import { useRef, useState } from 'react';
import {
  FOCUS_LABELS,
  ITEM_STATUS_DESCRIPTIONS,
  ITEM_STATUS_LABELS,
  ITEM_STATUS_ORDER,
  RATING_ANCHORS,
  RATING_EFFECT_NOTE,
  RATING_HINTS,
  RATING_LABELS,
  REVIEW_MODE_LABELS,
  allowedParents,
  type FocusArea,
  type ItemStatus,
  type ReviewMode,
} from '../domain';
import { useStore } from '../store/useStore';
import { materialLabel, materialsForInstrument } from '../store/lookups';
import { Field, OptionPills, RatingInput, SaveStatus, useAcknowledgedSaves } from './ui';
import { recordToOptions } from './options';
import MusicalTermField from './MusicalTermField';
import { fieldsForKind, kindFromItem, kindsForFamily, kindToItemType, type ItemKind } from './itemKinds';
import { dropUnshownIdentity, type ItemFormValues } from './itemFormValues';

const REVIEW_MODE_OPTIONS = recordToOptions(REVIEW_MODE_LABELS);

/**
 * The one complete item form: ask WHAT it is first, show only the identity
 * fields that kind needs, then optional connections, then the practice
 * profile. Everything is settable at creation — no create-then-edit round
 * trips. Only the title is required.
 */
export default function ItemForm({
  initial,
  itemId,
  submitLabel,
  showLessonLink = false,
  onSubmit,
  initialKind,
  onCancel,
}: {
  initial: ItemFormValues;
  /** The item being edited (absent when creating): it is never offered as its own parent. */
  itemId?: string;
  submitLabel: string;
  /** Create flow only — lessons on existing items are managed in Connections. */
  showLessonLink?: boolean;
  /** The kind to open on (a "study focus" prompt opens Theory / listening study). */
  initialKind?: ItemKind;
  /** The values, and the kind chosen — a kind can carry a strand of its own (`strandForKind`). */
  onSubmit: (v: ItemFormValues, kind: ItemKind) => void;
  onCancel: () => void;
}) {
  const db = useStore((s) => s.db);
  const addMaterial = useStore((s) => s.addMaterial);
  const updateMaterial = useStore((s) => s.updateMaterial);
  const [v, setV] = useState<ItemFormValues>(initial);
  const [kind, setKind] = useState<ItemKind>(
    () =>
      initialKind ??
      kindFromItem({
        itemType: initial.itemType,
        persian: initial.persian,
        parentItemId: initial.parentItemId || undefined,
        strand: itemId ? db.items.find((i) => i.id === itemId)?.strand : undefined,
      }),
  );
  const [showWorking, setShowWorking] = useState(Boolean(initial.notes));
  // Recurring preferences live behind ONE optional entry: a title alone
  // creates, and the shipped defaults stand until the owner opens this.
  const [showPrefs, setShowPrefs] = useState(false);
  // The defaults standing behind that entry, said in one generated line (labels only, never owner text).
  const prefsSummary = [
    ITEM_STATUS_LABELS[v.status],
    v.primaryFocus ? FOCUS_LABELS[v.primaryFocus] : 'no primary focus',
    `${RATING_LABELS.importance.toLowerCase()} ${v.importance}`,
    `${RATING_LABELS.difficulty.toLowerCase()} ${v.difficulty}`,
    `${REVIEW_MODE_OPTIONS.find((o) => o.value === v.reviewMode)?.label.toLowerCase() ?? v.reviewMode} reminders`,
  ].join(' · ');
  const [newSourceName, setNewSourceNameState] = useState('');
  // The inline "new study source" is saved like every other registry edit:
  // the name stays on screen until IndexedDB acknowledged THAT name, a failed
  // write offers Try again, and only then is the new source selected.
  const sourceDraft = useRef('');
  const setNewSourceName = (v: string) => {
    sourceDraft.current = v;
    setNewSourceNameState(v);
  };
  const createdSource = useRef<string | null>(null);
  const saves = useAcknowledgedSaves();

  const set = (patch: Partial<ItemFormValues>) => setV((cur) => ({ ...cur, ...patch }));

  const instrument = db.instruments.find((i) => i.id === v.instrumentId);
  const family = instrument?.family;
  const isPersian = family === 'Persian';
  const kinds = kindsForFamily(family);
  const fields = fieldsForKind(kind, family);
  const materials = materialsForInstrument(db, v.instrumentId);

  function pickKind(next: ItemKind) {
    setKind(next);
    set({ itemType: kindToItemType(next), ...(next !== 'passage' ? { parentItemId: '' } : {}) });
  }

  // Candidate parent works for passages: exactly the ones the store would
  // accept (`allowedParents`) — a top-level item on this instrument, never
  // this item or one of its own parts.
  const parentOptions = allowedParents(db.items, { id: itemId, instrumentId: v.instrumentId }).sort((a, b) => a.title.localeCompare(b.title));
  const familyOf = (id: string) => db.instruments.find((i) => i.id === id)?.family;

  const stageOptions = db.pathways
    .filter((p) => !p.instrumentId || p.instrumentId === v.instrumentId)
    .flatMap((p) =>
      db.pathwayStages
        .filter((s) => s.pathwayId === p.id)
        .sort((a, b) => a.order - b.order)
        .map((s) => ({ id: s.id, label: `${p.name} — ${s.code}${s.title !== s.code ? ` · ${s.title}` : ''}` })),
    );

  const lessonOptions = db.lessons
    .filter((l) => l.instrumentId === v.instrumentId)
    .sort((a, b) => b.date.localeCompare(a.date));

  const creatingSource = v.materialId === '__new__';
  function createSource() {
    const title = sourceDraft.current.trim();
    if (!title) return;
    const instrumentId = v.instrumentId;
    saves.run(
      'source',
      sourceDraft.current,
      () => {
        // Created once: a retry, or a newer name, updates THIS source.
        if (createdSource.current) return updateMaterial(createdSource.current, { title });
        createdSource.current = addMaterial({ instrumentId, title });
        return null;
      },
      {
        current: () => sourceDraft.current,
        again: createSource,
        saved: () => {
          const id = createdSource.current!;
          createdSource.current = null;
          saves.reset('source');
          setNewSourceName('');
          // Selected only if the form still asks for a new source on the
          // instrument it was created for.
          setV((cur) => (cur.materialId === '__new__' && cur.instrumentId === instrumentId ? { ...cur, materialId: id } : cur));
        },
      },
    );
  }

  return (
    <div className="card stack">
      {/* ---- 1 · What are you adding? ---- */}
      <div className="section-label">What are you adding?</div>

      {db.instruments.filter((i) => i.active).length > 1 && (
        <Field label="Instrument">
          <select
            className="select"
            aria-label="Instrument"
            value={v.instrumentId}
            onChange={(e) => {
              const next = e.target.value;
              // Connections belong to the old instrument; identity fields the
              // new family's form cannot show are dropped, never saved unseen.
              setV((cur) => ({
                ...dropUnshownIdentity(cur, familyOf(cur.instrumentId), familyOf(next)),
                instrumentId: next,
                materialId: '',
                stageId: '',
                lessonId: '',
                parentItemId: '',
              }));
            }}
          >
            {db.instruments.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      <OptionPills
        ariaLabel="Kind of practice item"
        value={kind}
        onChange={(k) => pickKind(k as ItemKind)}
        options={kinds.map((k) => ({ value: k.value, label: k.label }))}
      />

      <Field label="Title">
        <input className="input" dir="auto" aria-label="Title" value={v.title} onChange={(e) => set({ title: e.target.value })} autoFocus />
      </Field>

      {(fields.dastgah || fields.form || fields.composer || fields.gushehName) && (
        <div className="grid-2">
          {fields.dastgah && (
            <MusicalTermField
              field="dastgahAvaz"
              label="Dastgāh / Āvāz"
              placeholder="e.g. افشاری"
              value={v.persian.dastgahAvaz}
              onChange={(dastgahAvaz) => set({ persian: { ...v.persian, dastgahAvaz } })}
            />
          )}
          {fields.gushehName && (
            <Field label="Gusheh">
              <input
                className="input"
                dir="auto"
                aria-label="Gusheh"
                value={v.persian.gusheh ?? ''}
                onChange={(e) => set({ persian: { ...v.persian, gusheh: e.target.value } })}
              />
            </Field>
          )}
          {fields.form && (
            <MusicalTermField
              field="form"
              label="Form"
              placeholder="e.g. چهارمضراب"
              value={v.persian.form}
              onChange={(form) => set({ persian: { ...v.persian, form } })}
            />
          )}
          {fields.composer && (
            <MusicalTermField
              field="composer"
              label="Composer / maestro"
              placeholder="e.g. ابوالحسن صبا"
              value={v.persian.composer}
              onChange={(composer) => set({ persian: { ...v.persian, composer } })}
            />
          )}
        </div>
      )}

      {/* Bar range is guitar IDENTITY and stays. The Persian "phrase label"
          that used to share this row was working detail, retired at v13 — a
          Persian passage says which part it is in its own title and in its
          Working notes, not in a field of its own. */}
      {fields.range && !isPersian && (
        <Field label="Bar range" hint="Which part of the work this is.">
          <input
            className="input"
            dir="auto"
            placeholder="e.g. bars 9–16"
            value={v.guitar.barRange ?? ''}
            onChange={(e) => set({ guitar: { ...v.guitar, barRange: e.target.value } })}
          />
        </Field>
      )}

      {/* ---- 2 · Connect it (optional) ---- */}
      <div className="section-label" style={{ marginTop: 4 }}>
        Connect it <span className="faint" style={{ fontWeight: 400 }}>(optional)</span>
      </div>

      {fields.parent && (
        <Field label="Part of" hint="The work or étude this passage belongs to.">
          <select className="select" aria-label="Part of" value={v.parentItemId} onChange={(e) => set({ parentItemId: e.target.value })}>
            <option value="">No parent work</option>
            {parentOptions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.title}
              </option>
            ))}
          </select>
        </Field>
      )}

      <div className="grid-2">
        <Field label="Study source" hint="The radif, book, course or handout it comes from.">
          <select className="select" aria-label="Study source" value={v.materialId} onChange={(e) => set({ materialId: e.target.value })}>
            <option value="">No study source</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {materialLabel(m)}
              </option>
            ))}
            <option value="__new__">New study source…</option>
          </select>
        </Field>
        <Field label="Pathway stage" hint="Its place on your route.">
          <select className="select" aria-label="Pathway stage" value={v.stageId} onChange={(e) => set({ stageId: e.target.value })}>
            <option value="">Not in a pathway</option>
            {stageOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {creatingSource && (
        <div className="row" style={{ gap: 8 }}>
          <input
            className="input grow"
            dir="auto"
            aria-label="New study source name"
            placeholder="e.g. Radif Mirzā Abdollāh · Honarestān Book 2 · CGS Level 2"
            value={newSourceName}
            onChange={(e) => setNewSourceName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && createSource()}
          />
          <button type="button" className="btn" disabled={!newSourceName.trim() || saves.states.source?.status === 'saving'} onClick={createSource}>
            Create
          </button>
          <SaveStatus ack={saves.states.source} current={newSourceName} onRetry={createSource} />
        </div>
      )}

      {showLessonLink && lessonOptions.length > 0 && (
        <Field label="From a lesson" hint="Links it to the class it came from.">
          <select className="select" aria-label="From a lesson" value={v.lessonId} onChange={(e) => set({ lessonId: e.target.value })}>
            <option value="">Not from a lesson</option>
            {lessonOptions.map((l) => (
              <option key={l.id} value={l.id}>
                Class on {l.date}
              </option>
            ))}
          </select>
        </Field>
      )}

      {/* ---- 3 · Practice preferences — optional, one tap away ---- */}
      <button
        type="button"
        className="btn btn-sm"
        style={{ alignSelf: 'flex-start', minHeight: 44 }}
        aria-expanded={showPrefs}
        onClick={() => setShowPrefs((o) => !o)}
      >
        {showPrefs ? 'Hide practice preferences' : 'Practice preferences (optional)'}
      </button>
      {!showPrefs && (
        <p className="tiny faint" style={{ margin: 0 }}>
          <span dir="ltr">{prefsSummary}</span>
        </p>
      )}
      {showPrefs && (
      <>
      <div className="grid-2">
        <Field label="Status" hint={ITEM_STATUS_DESCRIPTIONS[v.status]}>
          <select className="select" aria-label="Status" value={v.status} onChange={(e) => set({ status: e.target.value as ItemStatus })}>
            {ITEM_STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {ITEM_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Primary focus">
          <select
            className="select"
            aria-label="Primary focus"
            value={v.primaryFocus}
            onChange={(e) => set({ primaryFocus: e.target.value as FocusArea | '' })}
          >
            <option value="">None</option>
            {(Object.keys(FOCUS_LABELS) as FocusArea[]).map((f) => (
              <option key={f} value={f}>
                {FOCUS_LABELS[f]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid-2">
        <Field label={RATING_LABELS.importance} hint={`${RATING_HINTS.importance} ${RATING_ANCHORS.importance[v.importance as 1 | 3 | 5] ?? ''}`.trim()}>
          <RatingInput name={RATING_LABELS.importance} value={v.importance} onChange={(importance) => set({ importance })} />
        </Field>
        <Field label={RATING_LABELS.difficulty} hint={`${RATING_HINTS.difficulty} ${RATING_ANCHORS.difficulty[v.difficulty as 1 | 3 | 5] ?? ''}`.trim()}>
          <RatingInput name={RATING_LABELS.difficulty} value={v.difficulty} onChange={(difficulty) => set({ difficulty })} />
        </Field>
      </div>
      <p className="tiny faint">
        <span dir="ltr">{RATING_EFFECT_NOTE}</span>
      </p>

      <Field
        label="Reminders"
        hint={
          v.reviewMode === 'auto'
            ? 'The app decides how often to revisit, from status, importance, difficulty and how it goes.'
            : v.reviewMode === 'interval'
              ? 'Revisit on a fixed cadence you choose.'
              : 'You set each next-review date yourself.'
        }
      >
        <OptionPills
          ariaLabel="Reminder mode"
          value={v.reviewMode}
          onChange={(reviewMode) => set({ reviewMode: reviewMode as ReviewMode })}
          options={REVIEW_MODE_OPTIONS}
        />
      </Field>
      {v.reviewMode === 'interval' && (
        <Field label="Every how many days?">
          <input
            className="input"
            type="number"
            min={1}
            aria-label="Every how many days?"
            value={v.reviewIntervalDays}
            placeholder="7"
            onChange={(e) => set({ reviewIntervalDays: e.target.value })}
            style={{ maxWidth: 120 }}
          />
        </Field>
      )}
      </>
      )}

      {/* ---- Working notes — the item's ONE notebook, same field the practice
              screen shows. Progressive: usually filled while practising, not
              while filing. ---- */}
      <button
        className="link small"
        style={{ background: 'none', border: 'none', textAlign: 'left' }}
        aria-expanded={showWorking}
        onClick={() => setShowWorking((o) => !o)}
      >
        {showWorking ? '− Hide' : '+ Add'} working notes
      </button>
      {showWorking && (
        <Field label="Working notes" hint="The same notes you can read and edit while practising.">
          <textarea
            className="textarea"
            dir="auto"
            aria-label="Working notes"
            style={{ minHeight: 110 }}
            value={v.notes}
            onChange={(e) => set({ notes: e.target.value })}
          />
        </Field>
      )}

      <div className="row">
        <button className="btn btn-primary grow" disabled={!v.title.trim()} onClick={() => onSubmit(v, kind)}>
          {submitLabel}
        </button>
        <button className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
