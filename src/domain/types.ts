// ---------------------------------------------------------------------------
// Practice Compass — domain types
//
// Everything is plain, serialisable data. Timestamps are full ISO strings
// (`ISODateTime`); calendar dates with no time-of-day are `YYYY-MM-DD`
// (`ISODate`). The whole graph round-trips cleanly through JSON for the
// local-first store and for export/import.
// ---------------------------------------------------------------------------

import type { ArchiveSource, ItemSourceRef, LessonSourceRef } from './sourceArchive';

export type ID = string;
export type ISODate = string; // "2026-06-18"
export type ISODateTime = string; // "2026-06-18T09:30:00.000Z"

// --- Instrument ------------------------------------------------------------

export interface Instrument {
  id: ID;
  name: string;
  family?: string;
  active: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// --- Lessons (classes with a teacher) --------------------------------------
//
// A per-instrument log of lessons/classes. Each has a date and free-form notes
// (e.g. what your teacher said, taken while rewatching the recording — Farsi
// welcome). The nearest upcoming lesson is the deadline that prioritises items
// flagged "for next class". Available for every instrument.

export interface Lesson {
  id: ID;
  instrumentId: ID;
  date: ISODate;
  /** Optional class number (e.g. "Class 37"), per instrument. Never required. */
  number?: number;
  /** Free-form class notes (Farsi supported). */
  notes?: string;
  /**
   * Practice items worked on / created in this lesson. A link, not ownership:
   * unlinking never deletes the item, and this is separate from a
   * `LessonAgendaEntry` of kind 'preparation' (work committed *for* a class).
   */
  itemIds?: ID[];
  /**
   * REFERENCES to full class recordings that live on the NAS — never the video
   * bytes. A large class video must not become an app attachment, a GitHub
   * blob, a backup payload, or a service-worker asset; it stays on the NAS and
   * the app only remembers where it is.
   */
  recordings?: LessonRecording[];
  /**
   * Binding to one session of an archive source (schema v14). Present only on
   * a lesson the owner explicitly adopted or the import created.
   */
  source?: LessonSourceRef;
  /**
   * HISTORY MARKER. A lesson imported from the archive is a record of a class
   * that already happened, and stays historical even when its date is in the
   * future relative to this device's clock — it must never become the
   * "upcoming class" that carries a deadline.
   */
  origin?: 'archive';
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** A pointer to a class recording stored on the NAS (or any HTTPS location). */
/** What a lesson NAS reference points at. Defaults to 'video' for legacy refs. */
export type LessonFileKind = 'video' | 'pdf' | 'doc' | 'audio';

/**
 * A pointer to a file on the NAS (or any HTTPS location) that belongs to a
 * lesson — a class video, a score PDF, a hand-out. The app stores the
 * reference, never the bytes. The type/field name stay `LessonRecording` /
 * `Lesson.recordings` for backward compatibility even though they now cover
 * scores and docs too.
 */
export interface LessonRecording {
  id: ID;
  title: string;
  /** A relative path under the NAS base URL (Settings), OR a full https:// URL. */
  path: string;
  /** Video / PDF / doc / audio. Absent on legacy refs ⇒ treated as 'video'. */
  kind?: LessonFileKind;
  /** Optional metadata — display only, never used to fetch at startup. */
  date?: ISODate;
  sizeBytes?: number;
  durationLabel?: string;
  notes?: string;
  /**
   * On a practice item's own reference: the class it was CHOSEN from —
   * provenance only, never membership. Additive and display-only, so an older
   * build reads past it (no schema bump); a dangling or wrong value claims no class.
   */
  lessonId?: ID;
  createdAt: ISODateTime;
}

// --- Material ---------------------------------------------------------------

export type MaterialSourceType =
  | 'radif'
  | 'method_book'
  | 'repertoire'
  | 'piece'
  | 'song'
  | 'course'
  | 'lesson'
  | 'etude'
  | 'technique'
  | 'exercise'
  | 'improvisation'
  | 'other';

export type MaterialStatus =
  | 'new'
  | 'active'
  | 'maintenance'
  | 'dormant'
  | 'archived';

export interface Material {
  id: ID;
  instrumentId: ID;
  title: string;
  sourceType: MaterialSourceType;
  /**
   * The code-defined course this source IS (schema v15), e.g. `course:cgs`.
   * Set only where a shipped course minted the source or its origin was
   * uniquely proven, so renaming it never mints a second copy. Absent on every
   * source the owner made — arbitrary sources are never matched by title.
   */
  sourceKey?: string;
  sourceName?: string;
  parentTitle?: string;
  section?: string;
  teacherOrSource?: string;
  notes?: string;
  status: MaterialStatus;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// --- Practice item ----------------------------------------------------------

export type ItemType =
  | 'phrase'
  | 'section'
  | 'bar'
  | 'gusheh'
  | 'full_piece'
  | 'exercise'
  | 'technique'
  | 'improvisation'
  | 'body'
  | 'memory'
  | 'other';

/** How the next-review date is decided for an item. */
export type ReviewMode = 'auto' | 'interval' | 'manual';

/**
 * Where an item's CURRENT `nextReviewDate` came from. The field is optional on
 * the item: an ABSENT source is legacy-unknown, which the migration never
 * guesses and the engine treats as conservatively as a user-chosen one.
 */
export type ReviewDateSource = 'auto' | 'user';

/**
 * Why an item comes back (schema v17), separate from WHO owns its date.
 * `working` — unfinished material: short, useful returns. `keep_fresh` — the
 * owner judged the WHOLE item ready: spaced retention checks. Absent is
 * derived (`returnIntentOf`): an explicit maintenance status keeps its old
 * meaning, everything else is Working. Never inferred from results.
 */
export type ReturnIntent = 'working' | 'keep_fresh';

export type ItemStatus =
  | 'new'
  | 'fragile'
  | 'repairing'
  | 'usable'
  | 'integrated'
  | 'performable'
  | 'maintenance'
  | 'dormant';

/** 1–5 rating. */
export type Rating = 1 | 2 | 3 | 4 | 5;

// --- Shared musical terms (schema v15) ---------------------------------------
//
// ONE small vocabulary for the three classifying fields. Built-in terms live in
// code (`musicTerms.ts`) under stable namespaced ids; `PracticeDB.musicTerms`
// holds only the owner's custom terms and their edits of built-ins, keyed by
// the same id. Gusheh titles are deliberately NOT terms: a repeated name needs
// its dastgāh and source to mean anything.

export type MusicTermKind = 'dastgah' | 'form' | 'composer';

export interface MusicTerm {
  id: ID;
  kind: MusicTermKind;
  /** Display name. Built-in Persian names are Farsi. */
  name: string;
  /** Exact spellings that mean this term (search AND identity). */
  aliases: string[];
  /** Archived: still readable and filterable, never offered for new entry. */
  archived?: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** A pointer into the vocabulary — the only non-text value a field may hold. */
export interface MusicTermRef {
  termId: ID;
}

/**
 * ONE authoritative value per field: a term reference, or the owner's literal
 * text exactly as written (legacy and custom text are never rewritten).
 */
export type MusicalValue = string | MusicTermRef;

/**
 * Persian-music specific IDENTITY metadata — what the piece IS. The working
 * detail that used to live here (shāhed, ist, forud, ornament/mezrāb notes…)
 * was retired at schema v13: its home is the item's own Working notes.
 */
export interface PersianFields {
  dastgahAvaz?: MusicalValue;
  /** Always literal: a gusheh name is only meaningful beside its dastgāh. */
  gusheh?: string;
  /** Musical form, e.g. pish-darāmad, chahār-mezrāb, tasnif, reng, qet‘e. */
  form?: MusicalValue;
  /** Composer / maestro, e.g. Darvish Khān, Sabā. */
  composer?: MusicalValue;
}

/**
 * Classical-guitar specific IDENTITY metadata. The working detail that used to
 * live here (hand/tone/fingering/tension notes…) was retired at schema v13:
 * its home is the item's own Working notes.
 */
export interface GuitarFields {
  lessonNumber?: string;
  barRange?: string;
}

export interface PracticeItem {
  id: ID;
  instrumentId: ID;
  materialId?: ID;
  /** Optional placement in a pathway stage — this is how items live *in* a path. */
  stageId?: ID;
  /** Optional pathway category (for grouping/labelling within a stage). */
  strand?: StepStrand;
  /** Reference-catalog entry this item was created from — PROVENANCE only since v15. */
  catalogKey?: string;
  /**
   * The reference suggestions this item IS (schema v15), by stable reference
   * id — independent of where the item is placed, so moving or detaching it
   * never defeats reuse. PRESENT (even empty) means the binding is decided;
   * ABSENT means legacy, resolved from `stageId` + `catalogKey` only where
   * that evidence is unique. Several references may name one item.
   */
  catalogRefs?: string[];
  /**
   * Parent piece/étude when this item is one of its parts (a phrase, bars, a
   * section, a technical problem). Parts are ordinary items; this only groups
   * them under the parent for the calm "practise this part next" view.
   */
  parentItemId?: ID;
  title: string;
  itemType: ItemType;
  status: ItemStatus;
  importance: Rating;
  difficulty: Rating;
  primaryFocus?: FocusArea;
  /**
   * Working notes — the item's ONE notebook, and the only persistent free text
   * it carries. Readable and editable while the timer runs. A block's own
   * `observation`/`nextAction` belong to that block, never here.
   */
  notes?: string;
  nextReviewDate?: ISODate;
  /** How nextReviewDate is chosen. Defaults to 'auto' (the scheduling engine). */
  reviewMode?: ReviewMode;
  /** Fixed cadence in days, used when reviewMode === 'interval'. */
  reviewIntervalDays?: number;
  // --- Spaced-repetition state (SM-2-style; maintained by the review engine) ---
  /** Consecutive successful reviews. */
  srReps?: number;
  /** Ease factor (how fast intervals grow); starts at 2.5, floor 1.3. */
  srEase?: number;
  /** The interval (days) that produced the current nextReviewDate. */
  srIntervalDays?: number;
  /**
   * How the CURRENT `nextReviewDate` was chosen. `'auto'` = this engine
   * proposed it; `'user'` = the owner typed/snoozed/re-armed it. ABSENT means
   * legacy-unknown — a date that predates this field, whose provenance the
   * migration must never guess. Unknown and user-chosen future dates are both
   * protected from automatic early changes (§C6).
   */
  nextReviewSource?: ReviewDateSource;
  /**
   * The local calendar day spacing last ADVANCED for this item. An
   * administrative eligibility marker — never a retention score — so a second
   * close on the same day (including after clearing and re-arming the date, or
   * after a reload or sync) cannot advance spacing twice (§A2).
   */
  srLastProgressDay?: ISODate;
  /** Working on this / Keep fresh (schema v17). Absent = derived, see `ReturnIntent`. */
  returnIntent?: ReturnIntent;
  lastPractisedAt?: ISODateTime;
  timesPractised: number;
  totalMinutes: number;
  lastResult?: BlockResult;
  saturationWarning?: boolean;
  /**
   * Binding to one canonical piece of an archive source (schema v14). The
   * archive owns the piece's registry facts; everything else on this item is
   * the owner's.
   */
  source?: ItemSourceRef;
  /**
   * Direct NAS references the owner attached to this item (schema v14) — so
   * useful material needs no artificial lesson to hang from. The same shape and
   * the same resolver as a lesson's references; never attachment bytes.
   */
  references?: LessonRecording[];
  // Instrument-specific metadata, nested to keep the core item readable.
  persian?: PersianFields;
  guitar?: GuitarFields;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// --- Practice block ---------------------------------------------------------

export type BlockMode =
  | 'learn'
  | 'repair'
  | 'integrate'
  | 'maintain'
  | 'perform'
  | 'explore'
  | 'diagnose';

export type FocusArea =
  | 'pitch'
  | 'rhythm'
  | 'tone'
  | 'fingering'
  | 'right_hand'
  | 'left_hand'
  | 'mezrab'
  | 'relaxation'
  | 'memory'
  | 'phrase_direction'
  | 'ornament'
  | 'tahrir'
  | 'transition'
  | 'musical_meaning'
  | 'dynamics'
  | 'tempo'
  | 'body'
  | 'other';

export type BlockResult =
  | 'worse'
  | 'same'
  | 'slightly_better'
  | 'stable_alone'
  | 'stable_in_context'
  | 'performable'
  | 'not_logged';

/**
 * What a block's result is ABOUT (schema v17): `focused` — a chunk or an
 * aspect, the default; `whole` — an explicit whole-item check. Absent on a
 * legacy block, whose scope stays unknown and is never backfilled.
 */
export type EvidenceScope = 'focused' | 'whole';

export interface PracticeBlock {
  id: ID;
  practiceItemId: ID;
  instrumentId: ID;
  materialId?: ID;
  startedAt: ISODateTime;
  endedAt?: ISODateTime;
  durationMinutes: number;
  mode: BlockMode;
  focus: FocusArea;
  constraint?: string;
  result: BlockResult;
  /** What the result describes (schema v17); absent = legacy unknown. */
  scope?: EvidenceScope;
  observation?: string;
  nextAction?: string;
  createdReview: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// --- Review -----------------------------------------------------------------

export type ReviewType =
  | 'retention'
  | 'repair'
  | 'integration'
  | 'maintenance'
  | 'teacher_check';

export interface Review {
  id: ID;
  practiceItemId: ID;
  dueDate: ISODate;
  reviewType: ReviewType;
  reason?: string;
  completedAt?: ISODateTime;
  result?: BlockResult;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// --- Pathways ---------------------------------------------------------------
//
// A Pathway is a fully editable, trustable route to mastery — for any
// instrument. Pathway → Stages → Steps (+ optional guided Routines). Unlike
// the first version, pathways are persisted DATA the user can create, rename,
// reorder and delete. Seeded defaults exist for Guitar (CGS), Setar (radif &
// repertoire) and Tar (Honarestān method), all freely editable.

export type StepStrand =
  | 'warmup'
  | 'right_hand'
  | 'left_hand'
  | 'mezrab'
  | 'chords'
  | 'arpeggios'
  | 'scales'
  | 'exercise'
  | 'rhythm'
  | 'sight_reading'
  | 'radif'
  | 'repertoire'
  | 'improvisation'
  | 'ornament'
  | 'piece'
  | 'phrasing'
  | 'fretboard'
  | 'practice_skills'
  | 'reading_theory'
  | 'technique'
  | 'other';

export type StepKind = 'video' | 'exercise' | 'drill' | 'piece' | 'reading' | 'checkpoint';

export type StepStatus = 'todo' | 'in_progress' | 'done';

export interface Pathway {
  id: ID;
  /** The instrument this path is for (undefined = general / cross-instrument). */
  instrumentId?: ID;
  name: string;
  source?: string;
  description?: string;
  /** Free-form guidance shown at the top of the path (e.g. how it's used). */
  note?: string;
  /**
   * User-pinned "where I am now". Teacher-led work jumps around, so the
   * current stage is the user's choice; when unset (or stale) it falls back
   * to the first stage that isn't complete.
   */
  currentStageId?: ID;
  archived?: boolean;
  /**
   * Reference suggestions the owner hid IN THIS PATHWAY (schema v15). Hiding
   * is visibility only: it never hides, deletes or completes an owned item.
   */
  hiddenRefs?: string[];
  order: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface PathwayStage {
  id: ID;
  pathwayId: ID;
  /** Short label, e.g. "1A", "Shur", "Book 1". Free text. */
  code: string;
  title: string;
  /** Optional section heading to group stages under (e.g. "Level 1", "Book 1"). */
  group?: string;
  intro?: string;
  order: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/**
 * A reference suggestion shown inside a stage (e.g. a gushe in the radif, a CGS
 * lesson area). It is *not* persisted data — it's code-defined guidance the user
 * turns into a real PracticeItem with one tap. `key` is stable within its stage.
 */
export interface CatalogEntry {
  key: string;
  stageId: ID;
  title: string;
  strand: StepStrand;
  kind: StepKind;
  /** "What it is / what to notice" — supports conscious practice. */
  about?: string;
  /** Practice guidance. */
  notes?: string;
  targetBpm?: number;
  persian?: PersianFields;
  guitar?: GuitarFields;
}

export interface RoutineSegment {
  label: string;
  minutes: number;
  note?: string;
  essential?: boolean;
  /**
   * Optional binding to a real practice item — so this segment's actual
   * elapsed running time is recorded as practice when the routine finishes.
   * Unbound (the default) stays exactly what it was: a pure countdown that
   * logs nothing.
   */
  itemId?: ID;
}

export interface PathwayRoutine {
  id: ID;
  /**
   * Optional at rest — a pre-v11 routine on a General (no-instrument) pathway
   * has none, and the migration must never invent one. REQUIRED for every
   * newly created routine (enforced by the store, not this type).
   */
  instrumentId?: ID;
  /** Optional placement, not identity — a routine may exist unplaced ("my Setar warm-up"). */
  pathwayId?: ID;
  /** Optional stage the routine belongs to (undefined = whole pathway, or unplaced). */
  stageId?: ID;
  name: string;
  segments: RoutineSegment[];
  order: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

// --- Lesson agenda ----------------------------------------------------------
//
// The ONE collection behind "what I committed to prepare for a class" and
// "what I want to ask my teacher". It replaces the item's rolling
// `assignedForLesson` boolean and its single mutable `teacherQuestion`
// string, both of which could only ever describe the NEXT class and could
// only ever hold one question.
//
// Two kinds, one discriminated union — never separate independently
// toggleable booleans for next-class / asked / archived / completed:
//
//   preparation — "work on this item before THAT class". Names one item and
//                 one lesson. This is what supplies practice urgency.
//   question    — "ask THIS at THAT class". Carries its own text (so several
//                 questions never overwrite each other), an optional item it
//                 concerns, and an open → asked lifecycle with an optional
//                 answer. A question alone NEVER changes practice priority.
//
// `lessonId` absent means deliberately UNASSIGNED — the honest state for a
// migrated legacy commitment (whose target was never recorded) and for a new
// one captured when the instrument has no upcoming lesson. It is a
// relationship/question collection, not a second practice task system.

export type LessonAgendaKind = 'preparation' | 'question';

interface LessonAgendaCommon {
  id: ID;
  instrumentId: ID;
  /** The lesson this names. ABSENT = deliberately unassigned. */
  lessonId?: ID;
  /**
   * The lesson this used to name, kept when that lesson was deleted or the
   * entry was detached — so history stays identifiable rather than silently
   * losing which class it belonged to.
   */
  detachedFromLessonId?: ID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface LessonPreparation extends LessonAgendaCommon {
  kind: 'preparation';
  itemId: ID;
}

export interface LessonQuestion extends LessonAgendaCommon {
  kind: 'question';
  /** The question itself, verbatim. Multiline text stays ONE question. */
  text: string;
  /** The item it concerns, if any. A question can stand on its own. */
  itemId?: ID;
  /** When it was actually asked. Absent = still open. Reversible. */
  askedAt?: ISODateTime;
  /** What the teacher said. Optional; only meaningful once asked. */
  answer?: string;
  /** The item this used to concern, kept when that item was deleted. */
  detachedFromItemId?: ID;
}

export type LessonAgendaEntry = LessonPreparation | LessonQuestion;

// --- Attachments ------------------------------------------------------------
//
// File metadata is persisted in the main DB (small, reactive); the actual file
// bytes live as Blobs in IndexedDB (see src/store/idb.ts), keyed by id.

export type AttachmentKind = 'pdf' | 'image' | 'audio' | 'other';

/** What an attachment belongs to. */
export type AttachmentOwnerType = 'item' | 'lesson';

export interface AttachmentMeta {
  id: ID;
  ownerType: AttachmentOwnerType;
  /** Id of the owning PracticeItem or Lesson. */
  ownerId: ID;
  name: string;
  mime: string;
  size: number;
  kind: AttachmentKind;
  createdAt: ISODateTime;
}

// --- Scheduling settings ----------------------------------------------------

/**
 * User-adjustable knobs for the review engine and the Session Plan. Every field
 * has a sane default (`DEFAULT_SCHEDULING_PARAMS` in `scheduling.ts`), so an
 * absent `PracticeDB.settings` means "use the defaults" — nothing is required.
 * Bounds are enforced by `clampSchedulingParams`, never claimed only in docs.
 */
export interface SchedulingParams {
  /** Days after the 1st good review (SM-2). Bounds 1–4, default 2. */
  sm2FirstIntervalDays: number;
  /** Days after the 2nd good review (SM-2). Bounds 3–10, default 6. */
  sm2SecondIntervalDays: number;
  /** Days to relearn after a slip (SM-2 reset). Bounds 1–3, default 1. */
  sm2SlipResetDays: number;
  /** Share of a session's minutes reserved for warm-up. Bounds 0.10–0.15. */
  warmupShare: number;
  /** Share of a session's minutes reserved for deep work. Bounds 0.25–0.40. */
  deepWorkShare: number;
  /** Shortest review slot in the plan, minutes. Bounds 2–5, default 3. */
  reviewSlotMinMinutes: number;
  /** Longest review slot in the plan, minutes. Bounds 5–12, default 7. */
  reviewSlotMaxMinutes: number;
}

// --- Persisted database -----------------------------------------------------

export const SCHEMA_VERSION = 17;

export interface PracticeDB {
  schemaVersion: number;
  instruments: Instrument[];
  materials: Material[];
  items: PracticeItem[];
  blocks: PracticeBlock[];
  reviews: Review[];
  pathways: Pathway[];
  pathwayStages: PathwayStage[];
  pathwayRoutines: PathwayRoutine[];
  attachments: AttachmentMeta[];
  lessons: Lesson[];
  /** Lesson commitments and teacher questions (schema v12). */
  lessonAgenda: LessonAgendaEntry[];
  /**
   * Accepted archive source graphs (schema v14) — the ONE canonical home for
   * registry facts, session facts, roles, memberships, resource availability,
   * caveats and the owner's own suppression decisions. Items and lessons carry
   * only a key into this, so a resource is never copied per item.
   */
  archiveSources: ArchiveSource[];
  /** Custom musical terms and edits of built-in ones (schema v15). */
  musicTerms: MusicTerm[];
  /** Optional scheduling knobs; undefined ⇒ DEFAULT_SCHEDULING_PARAMS. */
  settings?: SchedulingParams;
}

/** Shape of a JSON export file. */
export interface ExportFile {
  app: 'practice-compass';
  schemaVersion: number;
  exportedAt: ISODateTime;
  data: PracticeDB;
}
