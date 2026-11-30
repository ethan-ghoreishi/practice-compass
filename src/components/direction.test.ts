import { describe, expect, it } from 'vitest';

/**
 * Layout follows the direction of the content it shows.
 *
 * A title and the details that belong to it sit in ONE group that carries
 * `dir="auto"`, so a Persian item reads as one right-aligned block instead of
 * splitting across the card — the title hugging one edge while its own caption
 * hugs the other. Direction is resolved natively by the browser from the first
 * strong character; nothing here detects or reorders text in JavaScript.
 *
 * The completion boundary is mechanical, not a matter of care. After this lane
 * `dir="auto"` appears on GROUPS and on free-text FIELDS — never bare on a
 * title element. This test asserts BOTH halves, so a missed title fails and a
 * whole skipped file fails; "fixing" a file by DELETING the attribute fails
 * too, which is important because that would break Farsi rendering outright.
 *
 * jsdom cannot evaluate any of this — it resolves no `dir=auto` and computes no
 * `text-align` — so this reads the source instead, and the owner's device check
 * (ac-6) is what proves the rendering. This test proves COMPLETENESS.
 */

/**
 * Every page and shared component, as source text. Read through Vite's raw
 * loader rather than node:fs: `src` is compiled without node types, and a glob
 * means a NEW file is swept in automatically rather than needing to be
 * remembered.
 */
const under = (dir: string, modules: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(modules).map(([path, source]) => [`${dir}/${path.split('/').pop()}`, source as string]),
  );

const SOURCES: Record<string, string> = {
  ...under('pages', import.meta.glob('../pages/*.tsx', { query: '?raw', import: 'default', eager: true })),
  ...under('components', import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true })),
};

/** Classes that mark an element as a TITLE — direction may not sit on these. */
const TITLE_CLASSES = ['truncate', 'title-md', 'page-title', 'stage-unit-title', 'row-title'];

/** Native controls own their own text; direction on them is a FIELD, not a group. */
const FIELD_TAGS = ['input', 'textarea', 'select'];

/**
 * Every surface that renders user-authored text and must therefore carry
 * direction on at least one group. Recorded here (and in AGENTS.md) so the next
 * lane inherits the list rather than re-deriving it.
 */
const SURFACES = [
  'pages/Today.tsx',
  'pages/StartBlock.tsx',
  'pages/ActiveBlock.tsx',
  'pages/CloseBlock.tsx',
  'pages/Repertoire.tsx',
  'pages/ItemDetail.tsx',
  'pages/Lessons.tsx',
  'pages/PathwayDetail.tsx',
  'pages/StageDetail.tsx',
  'pages/SessionPlan.tsx',
  'pages/RoutineRunner.tsx',
  'pages/Materials.tsx',
  'pages/MusicTerms.tsx',
  'pages/Insights.tsx',
  'pages/TeacherReport.tsx',
  'components/ItemCard.tsx',
  'components/ItemMaterial.tsx',
  'components/ClassQuestions.tsx',
  'components/LessonAgenda.tsx',
  'components/Attachments.tsx',
  'components/ReferenceChoices.tsx',
];

/**
 * Titles that genuinely have no group to join, listed so the exception is
 * VISIBLE to a reviewer rather than silently left behind. Each entry must still
 * match a real site — a stale entry fails the test below.
 */
const ALLOWED_TITLE_SITES: { file: string; snippet: string; why: string }[] = [
  // EMPTY, and that is the finding: every title on every surface turned out to
  // have a group it could join — the catalogue row's own text column, the row a
  // lone title shares with its badge, or a wrapper drawn around the title and
  // the caption beneath it. An entry here would be a title the sweep could not
  // reach; the list is kept (and asserted below) so the next one is visible
  // rather than silent.
];

/**
 * Genuine exceptions to `unexemptedPhrase`'s 2+-token rule, visible for the
 * same reason `ALLOWED_TITLE_SITES` is: a stale entry (its `tagSnippet` no
 * longer found on the named group) fails the test below, so an exception
 * can't quietly outlive the code it was written for. Both entries here are
 * TWO+ opaque data expressions that read as a single compound VALUE, not a
 * title split from a foreign caption — the shape this whole family exists to
 * catch:
 * - `{sp.done}/{sp.total}` (PathwayDetail's stage progress) is a numeric
 *   counter ("3/5") — digits carry no bidi risk on their own, unlike an
 *   English WORD dropped into an RTL run.
 * - `` `${pathway.name} — ` `` followed by `{stage.code}` (ItemDetail's
 *   breadcrumb) is one continuous "Pathway — Stage" label built from two
 *   fields, exactly the same kind of compound anchor a lone title already
 *   forms with the badge it sits next to elsewhere in this file — there is
 *   no separate "caption" here to have its own opinion about direction.
 */
const UNEXEMPTED_PHRASE_ALLOWLIST: { file: string; tagSnippet: string; why: string }[] = [
  {
    file: 'pages/PathwayDetail.tsx',
    tagSnippet: '<button className="grow" dir="auto"',
    why: '{sp.done}/{sp.total} is a numeric progress counter, not English words',
  },
  {
    file: 'pages/ItemDetail.tsx',
    tagSnippet: 'stage.pathwayId',
    why: 'pathway name + stage code is one compound breadcrumb label, not a title plus a foreign caption',
  },
  {
    // The two "tokens" here are the bidi-neutral ordinal DIGIT and the
    // QUESTION itself — not English words dropped into an RTL run. Both are
    // bare BY CONSTRUCTION and must stay that way: the ninth finding above
    // established that the <li>'s dir="auto" must resolve from the question
    // (the only field guaranteed present), and dir="auto" skips any
    // descendant carrying its own dir. Isolating either would put the ordinal
    // back on the title's side — the exact bug this shape exists to fix.
    file: 'components/ClassQuestions.tsx',
    tagSnippet: 'key={q.id}',
    why: 'a neutral ordinal digit plus the question that anchors the row — both bare on purpose',
  },
];

/**
 * Every group-level `dir="auto"` site, recorded in source order — duplicates
 * included, because three bare `<div dir="auto">` in the same file (Today.tsx
 * has several) are three separate SITES, not one collapsed entry. This is
 * what "every listed surface has A group" (below) cannot see: a file keeps
 * passing that check as long as ONE of its groups survives, so deleting the
 * Practise-now card's own `dir="auto"` — the exact regression a rejected
 * review found — left Today.tsx's other, unrelated groups to vouch for it.
 * Comparing the WHOLE ordered inventory instead means removing any one of
 * these sites — anywhere in any file — shrinks or reorders the array and
 * fails here, whether or not that file has other groups left.
 *
 * Same visibility contract as ALLOWED_TITLE_SITES: this is a recorded ledger,
 * not a derivation, so a legitimate new group site must be added here (the
 * "keeps every recorded group site current" test below fails until it is),
 * exactly as a title exception must be added to the allowlist above.
 */
const GROUP_SITE_INVENTORY: { file: string; tagName: string; classValue: string }[] = [
  { file: "components/ArchiveRefresh.tsx", tagName: "div", classValue: "" },
  // The metadata-suggestion row: the piece's own name groups with the change
  // proposed for it, and the owner's CURRENT value and the archive's PROPOSED
  // one each resolve from their own content — either may be Farsi or Latin,
  // and neither follows from the other.
  { file: "components/ArchiveRefresh.tsx", tagName: "div", classValue: "" },
  { file: "components/ArchiveRefresh.tsx", tagName: "span", classValue: "" },
  { file: "components/ArchiveRefresh.tsx", tagName: "span", classValue: "" },
  // An attention line's path, resolving its own direction INSIDE the line's
  // one LTR isolate (it was a flex-row <li> group whose separator a Farsi
  // path stranded at the far end).
  { file: "components/ArchiveRefresh.tsx", tagName: "span", classValue: "" },
  // The restore outcome names what was restored, in its own isolate; then each
  // hidden or removed archive entry's source value (piece key, class pair,
  // path) and the title of the item it is hidden on, each in its own isolate
  // between generated LTR copy (this lane).
  { file: "components/ArchiveRefresh.tsx", tagName: "span", classValue: "" },
  { file: "components/ArchiveRefresh.tsx", tagName: "span", classValue: "" },
  { file: "components/ArchiveRefresh.tsx", tagName: "span", classValue: "" },
  { file: "components/Attachments.tsx", tagName: "button", classValue: "grow" },
  { file: "components/ClassQuestions.tsx", tagName: "li", classValue: "row" },
  { file: "components/ClassQuestions.tsx", tagName: "li", classValue: "row" },
  { file: "components/ClassQuestions.tsx", tagName: "div", classValue: "small" },
  { file: "components/ClassQuestions.tsx", tagName: "div", classValue: "tiny faint" },
  { file: "components/ItemCard.tsx", tagName: "div", classValue: "grow" },
  { file: "components/ItemCard.tsx", tagName: "span", classValue: "" },
  { file: "components/ItemMaterial.tsx", tagName: "div", classValue: "grow" },
  { file: "components/ItemMaterial.tsx", tagName: "div", classValue: "grow" },
  { file: "components/ItemNotes.tsx", tagName: "div", classValue: "small notes-read" },
  { file: "components/LessonAgenda.tsx", tagName: "div", classValue: "" },
  { file: "components/LessonAgenda.tsx", tagName: "div", classValue: "small" },
  { file: "components/LessonAgenda.tsx", tagName: "div", classValue: "grow" },
  { file: "components/LessonAgenda.tsx", tagName: "div", classValue: "grow" },
  // Each visible suggestion is a term's own (possibly Farsi) name (this lane).
  { file: "components/MusicalTermField.tsx", tagName: "button", classValue: "btn btn-sm term-option" },
  // A term field's resolution line: the term's own (possibly Farsi) name.
  { file: "components/MusicalTermField.tsx", tagName: "span", classValue: "" },
  // Quick add's instrument picker: the owner's own instrument name (UI refresh, 2026-10-22).
  { file: "components/QuickAdd.tsx", tagName: "span", classValue: "" },
  // Link existing / which item is it / which source: each candidate's own title.
  { file: "components/ReferenceChoices.tsx", tagName: "span", classValue: "" },
  // SuggestionChoice: the item's title, then each suggestion's.
  { file: "components/ReferenceChoices.tsx", tagName: "span", classValue: "" },
  { file: "components/ReferenceChoices.tsx", tagName: "span", classValue: "" },
  { file: "components/ReferenceChoices.tsx", tagName: "span", classValue: "" },
  { file: "components/ReferenceChoices.tsx", tagName: "span", classValue: "" },
  { file: "components/ReferenceChoices.tsx", tagName: "span", classValue: "" },
  { file: "components/ReferenceEditor.tsx", tagName: "li", classValue: "row between" },
  // A held link's own title, inside the "not saved yet" line's isolate, and
  // inside the "no longer waiting" line's; then a chosen class file's title
  // with its generated kind/role line (this lane).
  { file: "components/ReferenceEditor.tsx", tagName: "span", classValue: "" },
  { file: "components/ReferenceEditor.tsx", tagName: "span", classValue: "" },
  { file: "components/ReferenceEditor.tsx", tagName: "div", classValue: "grow" },
  // Review Setar setup (this lane): a declared source's own text, an owner's
  // value in a before/after line (its own isolate), then the two GROUPS —
  // a Keeping fresh row and an organisation card — each resolving from its
  // bare title, the group's first strong text.
  { file: "components/SetarSetupReview.tsx", tagName: "span", classValue: "" },
  { file: "components/SetarSetupReview.tsx", tagName: "span", classValue: "" },
  { file: "components/SetarSetupReview.tsx", tagName: "span", classValue: "small grow" },
  { file: "components/SetarSetupReview.tsx", tagName: "div", classValue: "card card-quiet stack-sm" },
  // "Ask teacher": the item a live question is about, inside its generated line.
  { file: "components/TeacherQuestionCapture.tsx", tagName: "span", classValue: "" },
  // Freed preview time: a recipient's own title inside its "Give to" button.
  { file: "components/ui.tsx", tagName: "span", classValue: "" },
  { file: "pages/ActiveBlock.tsx", tagName: "div", classValue: "eyebrow" },
  { file: "pages/ActiveBlock.tsx", tagName: "div", classValue: "stack-sm" },
  { file: "pages/ActiveBlock.tsx", tagName: "span", classValue: "" },
  { file: "pages/ActiveBlock.tsx", tagName: "span", classValue: "" },
  { file: "pages/CloseBlock.tsx", tagName: "div", classValue: "eyebrow" },
  { file: "pages/CloseBlock.tsx", tagName: "div", classValue: "stack-sm" },
  { file: "pages/Insights.tsx", tagName: "th", classValue: "dim" },
  { file: "pages/Insights.tsx", tagName: "div", classValue: "" },
  { file: "pages/ItemDetail.tsx", tagName: "header", classValue: "stack-sm" },
  { file: "pages/ItemDetail.tsx", tagName: "span", classValue: "" },
  // A study-focus prompt: built-in Farsi wording around the item's own dastgāh (2026-10-23).
  { file: "pages/ItemDetail.tsx", tagName: "link", classValue: "link small" },
  { file: "pages/ItemDetail.tsx", tagName: "div", classValue: "" },
  { file: "pages/ItemDetail.tsx", tagName: "link", classValue: "list-row card-link" },
  { file: "pages/ItemDetail.tsx", tagName: "div", classValue: "list-row" },
  { file: "pages/ItemDetail.tsx", tagName: "link", classValue: "link" },
  { file: "pages/ItemDetail.tsx", tagName: "span", classValue: "dim" },
  { file: "pages/ItemDetail.tsx", tagName: "link", classValue: "link" },
  { file: "pages/ItemDetail.tsx", tagName: "span", classValue: "" },
  { file: "pages/ItemDetail.tsx", tagName: "span", classValue: "" },
  { file: "pages/ItemDetail.tsx", tagName: "span", classValue: "" },
  { file: "pages/Lessons.tsx", tagName: "div", classValue: "row between" },
  { file: "pages/Lessons.tsx", tagName: "span", classValue: "" },
  { file: "pages/Lessons.tsx", tagName: "div", classValue: "row between" },
  // A refused link removal names the link it kept, in its own isolate inside the LTR copy.
  { file: "pages/Lessons.tsx", tagName: "span", classValue: "" },
  { file: "pages/Lessons.tsx", tagName: "div", classValue: "grow" },
  { file: "pages/Lessons.tsx", tagName: "div", classValue: "tiny dim" },
  { file: "pages/Lessons.tsx", tagName: "link", classValue: "grow" },
  // A saved or deleted source's own title, isolated inside its status line.
  { file: "pages/Materials.tsx", tagName: "span", classValue: "" },
  { file: "pages/Materials.tsx", tagName: "span", classValue: "" },
  { file: "pages/Materials.tsx", tagName: "section", classValue: "stack-sm" },
  { file: "pages/Materials.tsx", tagName: "div", classValue: "grow" },
  // A deleted term's own name, isolated inside its save status.
  { file: "pages/MusicTerms.tsx", tagName: "span", classValue: "" },
  // A musical term's name with its spellings and generated caption.
  { file: "pages/MusicTerms.tsx", tagName: "div", classValue: "grow" },
  { file: "pages/PathwayDetail.tsx", tagName: "header", classValue: "stack-sm" },
  { file: "pages/PathwayDetail.tsx", tagName: "span", classValue: "" },
  { file: "pages/PathwayDetail.tsx", tagName: "span", classValue: "" },
  { file: "pages/PathwayDetail.tsx", tagName: "p", classValue: "page-sub" },
  { file: "pages/PathwayDetail.tsx", tagName: "div", classValue: "card card-quiet small dim" },
  // "You are here": the current stage's own code and title (2026-10-22).
  { file: "pages/PathwayDetail.tsx", tagName: "div", classValue: "" },
  { file: "pages/PathwayDetail.tsx", tagName: "div", classValue: "small dim" },
  { file: "pages/PathwayDetail.tsx", tagName: "button", classValue: "grow" },
  { file: "pages/PathwayDetail.tsx", tagName: "div", classValue: "" },
  // A shipped stage offered for restoring (Farsi for Setar and Tar).
  { file: "pages/PathwayDetail.tsx", tagName: "span", classValue: "" },
  // The shared instrument selector's own (owner-editable) instrument names.
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "" },
  // ONE group per discovered heading (dastgāh, form, maestro or source) —
  // the old separate dastgāh and source sections are one grouping now.
  { file: "pages/Repertoire.tsx", tagName: "section", classValue: "stack-sm" },
  { file: "pages/Repertoire.tsx", tagName: "div", classValue: "grow" },
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "" },
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "" },
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "" },
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "" },
  { file: "pages/Repertoire.tsx", tagName: "link", classValue: "row between small card-link" },
  // The offered default pathway's name, after the fixed "Add default pathway: " label.
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "" },
  // An archived pathway's own name, beside its Restore control.
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "small" },
  { file: "pages/Repertoire.tsx", tagName: "div", classValue: "stack-sm" },
  { file: "pages/Repertoire.tsx", tagName: "span", classValue: "" },
  { file: "pages/RoutineRunner.tsx", tagName: "div", classValue: "row between" },
  // The explicit Start screen a bare routine link now shows: the routine's own
  // name leads its group, its generated summary an LTR isolate inside (this lane).
  { file: "pages/RoutineRunner.tsx", tagName: "div", classValue: "stack-sm" },
  { file: "pages/RoutineRunner.tsx", tagName: "div", classValue: "" },
  { file: "pages/RoutineRunner.tsx", tagName: "div", classValue: "tiny faint" },
  { file: "pages/RoutineRunner.tsx", tagName: "span", classValue: "" },
  // The run's contents, before Start and while running: each segment's own
  // name leads its row, its bound item's title an authored value of its own (2026-10-23).
  { file: "pages/RoutineRunner.tsx", tagName: "div", classValue: "grow" },
  { file: "pages/RoutineRunner.tsx", tagName: "div", classValue: "tiny faint" },
  // Routine complete's capture: each recorded item's own title heads its
  // result pills and one-line observation (2026-10-14).
  { file: "pages/RoutineRunner.tsx", tagName: "div", classValue: "small" },
  { file: "pages/SessionPlan.tsx", tagName: "span", classValue: "" },
  { file: "pages/SessionPlan.tsx", tagName: "div", classValue: "" },
  { file: "pages/SessionPlan.tsx", tagName: "span", classValue: "" },
  // Class coverage: an omitted class item's own title, and a resting one's
  // title nested in its generated line.
  { file: "pages/SessionPlan.tsx", tagName: "span", classValue: "" },
  { file: "pages/SessionPlan.tsx", tagName: "span", classValue: "" },
  { file: "pages/SessionPlan.tsx", tagName: "div", classValue: "" },
  // The stage header: its title leads the group, its intro resolves its own (2026-10-22).
  { file: "pages/StageDetail.tsx", tagName: "div", classValue: "stack-sm" },
  { file: "pages/StageDetail.tsx", tagName: "p", classValue: "page-sub" },
  // A hidden suggestion's own title, beside its Restore control (the old
  // Undo banner that deleted an item is gone).
  { file: "pages/StageDetail.tsx", tagName: "span", classValue: "small" },
  { file: "pages/StageDetail.tsx", tagName: "button", classValue: "stage-unit-text" },
  { file: "pages/StageDetail.tsx", tagName: "div", classValue: "" },
  { file: "pages/StartBlock.tsx", tagName: "div", classValue: "grow" },
  { file: "pages/TeacherReport.tsx", tagName: "pre", classValue: "pre" },
  { file: "pages/Today.tsx", tagName: "button", classValue: "`option${!overview && selected?.id === i.id ? ' selected' : ''}`" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  { file: "pages/Today.tsx", tagName: "button", classValue: "grow" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  { file: "pages/Today.tsx", tagName: "link", classValue: "grow" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  // "Now in": the stage's own code and title, under an English eyebrow (2026-10-22).
  { file: "pages/Today.tsx", tagName: "div", classValue: "" },
  { file: "pages/Today.tsx", tagName: "link", classValue: "list-row card-link" },
  { file: "pages/Today.tsx", tagName: "div", classValue: "grow" },
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
  // The Overview's "next:" line: the item's own title nested in its one LTR isolate (2026-10-22).
  { file: "pages/Today.tsx", tagName: "span", classValue: "" },
];

// --- reading the source -----------------------------------------------------

function sourceFiles(): string[] {
  return Object.keys(SOURCES).sort();
}

interface Site {
  file: string;
  line: number;
  tagName: string;
  classValue: string;
  text: string;
  at: number;
}

/** The opening tag that an index sits inside, brace- and quote-aware. */
function enclosingTag(src: string, at: number): string {
  const start = src.lastIndexOf('<', at);
  let depth = 0;
  let i = start + 1;
  while (i < src.length) {
    const c = src[i];
    if (c === '{') depth += 1;
    else if (c === '}') depth -= 1;
    else if (c === '"' || c === "'") {
      const end = src.indexOf(c, i + 1);
      if (end < 0) break;
      i = end;
    } else if (c === '>' && depth === 0) break;
    i += 1;
  }
  return src.slice(start, i + 1);
}

/** The raw text of a tag's className attribute (string or expression). */
function classNameOf(tag: string): string {
  const at = tag.indexOf('className=');
  if (at < 0) return '';
  const from = at + 'className='.length;
  const opener = tag[from];
  if (opener === '"' || opener === "'") {
    const end = tag.indexOf(opener, from + 1);
    return end < 0 ? tag.slice(from + 1) : tag.slice(from + 1, end);
  }
  if (opener !== '{') return '';
  let depth = 0;
  for (let i = from; i < tag.length; i += 1) {
    if (tag[i] === '{') depth += 1;
    else if (tag[i] === '}') {
      depth -= 1;
      if (depth === 0) return tag.slice(from + 1, i);
    }
  }
  return tag.slice(from + 1);
}

/**
 * Blank out `//` and `/* *\/` comments before scanning — a prose comment that
 * mentions `dir="auto"` (this file is full of them, and rightly so) is not an
 * attribute, and matching it anyway produces a phantom site: at best one with
 * no enclosing tag, at worst `enclosingTag` walking backward out of the
 * comment and mis-picking an unrelated real tag from earlier in the file.
 * String and template literals are copied through verbatim — that is where a
 * REAL `dir="auto"` attribute value lives — and every character removed is
 * replaced with a space (newlines kept as newlines) so line numbers and
 * offsets into the rest of the source are unaffected.
 *
 * A `'`/`"` is treated as a real string delimiter only if its MATCHING quote
 * shows up before the next newline. A genuine JS string/JSX attribute value
 * in this codebase is always single-line, so this is a safe bound — and it
 * is a NECESSARY one: plain JSX text containing an apostrophe ("That stage
 * doesn't exist.") is not a string at all, and treating it as one made the
 * scanner consume every real comment and tag after it — including this
 * file's OWN prose, once a comment happened to quote `dir="ltr"` inside that
 * unterminated span — as literal, unstripped text. A backtick template
 * literal has no such single-line guarantee in general (this codebase's
 * few multi-line ones are template literals), so it keeps the unbounded
 * scan.
 */
function stripComments(src: string): string {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const two = src.slice(i, i + 2);
    if (two === '//') {
      while (i < src.length && src[i] !== '\n') {
        out += ' ';
        i += 1;
      }
    } else if (two === '/*') {
      out += '  ';
      i += 2;
      while (i < src.length && src.slice(i, i + 2) !== '*/') {
        out += src[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      out += '  ';
      i += 2;
    } else if (src[i] === '"' || src[i] === "'") {
      const quote = src[i];
      const lineEnd = src.indexOf('\n', i + 1);
      const searchEnd = lineEnd < 0 ? src.length : lineEnd;
      const close = src.indexOf(quote, i + 1);
      if (close < 0 || close > searchEnd) {
        // No same-line match — an apostrophe/quote in plain text, not a
        // real string. Pass it through and keep scanning normally right
        // after it, so a later quote on the same or a later line gets its
        // own fresh (and likely correct) chance to pair up.
        out += src[i];
        i += 1;
        continue;
      }
      out += quote;
      i += 1;
      while (i < close) {
        if (src[i] === '\\' && i + 1 < close) {
          out += src[i] + src[i + 1];
          i += 2;
          continue;
        }
        out += src[i];
        i += 1;
      }
      out += src[i];
      i += 1;
    } else if (src[i] === '`') {
      const quote = src[i];
      out += quote;
      i += 1;
      while (i < src.length && src[i] !== quote) {
        if (src[i] === '\\' && i + 1 < src.length) {
          out += src[i] + src[i + 1];
          i += 2;
          continue;
        }
        out += src[i];
        i += 1;
      }
      if (i < src.length) {
        out += src[i];
        i += 1;
      }
    } else {
      out += src[i];
      i += 1;
    }
  }
  return out;
}

function directionSites(file: string): Site[] {
  const src = stripComments(SOURCES[file]);
  const sites: Site[] = [];
  for (const match of src.matchAll(/dir="auto"/g)) {
    const at = match.index!;
    const tag = enclosingTag(src, at);
    sites.push({
      file,
      line: src.slice(0, at).split('\n').length,
      tagName: (/^<\s*([A-Za-z][\w.]*)/.exec(tag)?.[1] ?? '').toLowerCase(),
      classValue: classNameOf(tag),
      text: tag,
      at,
    });
  }
  return sites;
}

const isTitle = (site: Site) => TITLE_CLASSES.some((c) => new RegExp(`\\b${c}\\b`).test(site.classValue));
const isField = (site: Site) => FIELD_TAGS.includes(site.tagName);
const isGroup = (site: Site) => !isTitle(site) && !isField(site);

const allowed = (site: Site) =>
  ALLOWED_TITLE_SITES.some((e) => e.file === site.file && site.text.includes(e.snippet));

// --- mixed-content groups: a child's OWN bidi base, not just the group's ---
//
// A rejected review found that the inventory above proves a GROUP carries
// direction, but nothing proved that a fixed English sentence or an
// independently-authored value sitting INSIDE that group has a bidi base of
// its own. A Farsi title makes the whole group resolve RTL; anything else in
// that subtree with no `dir` of its own is exposed to that same RTL base —
// which is exactly right for a caption that belongs to the title (that is
// the whole point of grouping), but wrong for fixed page copy or a separately
// authored value that could be a different script entirely.
//
// This can't be reduced to "no bare Latin text in a group": a short fixed
// label immediately followed by its own isolate — `Constraint: ` before
// `<span dir="auto">{value}</span>`, the established shape ActiveBlock set —
// is deliberately left bare, and flagging it would force changes to an
// already-correct, already-reviewed pattern. What actually breaks is a real
// PHRASE (2+ words) that reaches the end of the group with nothing to isolate
// it: `unexemptedPhrase` walks a group's body in source order, accumulating
// exposed literal text (skipping `{…}` expressions, whose content is opaque
// from source) into a run, and clears that run the moment it is immediately
// followed by an element carrying its own `dir=` — the run is exempted
// regardless of length, because whatever risk existed is now the isolate's
// to own. Only a run that survives to the end of the group's body, and that
// reads as a real phrase, is flagged.

/**
 * The element's body span: from just after its own opening tag's `>` to just
 * after its matching closing tag (empty for a self-closing tag). Depth
 * tracking is generic — any opened tag increases it, any closed tag
 * decreases it — since well-formed JSX nests properly regardless of name.
 *
 * A React Fragment shorthand (`<>…</>`) is EVERY bit as much an opening/
 * closing pair as a named tag, and must be counted as one: `</>` starts with
 * `/` so the CLOSING branch below already matched it (correctly decrementing
 * depth), but `<>` starts with neither `/` nor a letter, so it fell through
 * unmatched and never incremented depth. Every `<>…</>` pair inside a body
 * therefore decremented depth ONE MORE TIME than it was ever incremented —
 * on a group whose conditional content used a fragment (`{cond && (<>…
 * </>)}`, the shape `{stage && (<><span>…</span><Link>…</Link></>)}` already
 * uses in this codebase), depth hit zero several tags before the group's
 * REAL close, silently truncating the body `unexemptedPhrase` scans and
 * hiding every violation after that point — exactly the kind of gap a
 * "detectable, not enumerated" claim must not have.
 */
function elementBody(src: string, tag: string, openAt: number): { start: number; end: number } {
  const start = openAt + tag.length;
  if (tag.endsWith('/>')) return { start, end: start };
  let depth = 1;
  let i = start;
  while (i < src.length && depth > 0) {
    if (src[i] === '<') {
      if (src[i + 1] === '/') {
        const close = src.indexOf('>', i);
        i = close < 0 ? src.length : close + 1;
        depth -= 1;
        continue;
      }
      if (src[i + 1] === '>') {
        // Fragment shorthand open, <>. Its close, </>, is matched by the
        // ordinary closing-tag branch above, so this one must increment.
        i += 2;
        depth += 1;
        continue;
      }
      if (/[A-Za-z]/.test(src[i + 1] ?? '')) {
        const inner = enclosingTag(src, i);
        i += inner.length;
        if (!inner.endsWith('/>')) depth += 1;
        continue;
      }
    }
    i += 1;
  }
  return { start, end: i };
}

/**
 * The first exposed, unexempted 2+-token run in a group's body, or null when
 * everything either belongs to an isolate or never accumulates a real phrase.
 * See the block comment above for what "exempted" means.
 *
 * A DATA expression (`{item.title}`, `{ITEM_TYPE_LABELS[item.itemType]}`,
 * `{formatBytes(a.size)}`) counts as ONE opaque token — its actual rendered
 * text is invisible from source, but its mere PRESENCE, unisolated, next to
 * other content is exactly the shape a rejected review found live in the
 * app: `{MATERIAL_SOURCE_LABELS[...]} · {MATERIAL_STATUS_LABELS[...]} ·{' '}
 * {itemCount(...)} item{...}` reads as zero words to a scanner that only
 * counts literal text, yet renders three always-English fragments in a row.
 * Treating each such expression as a token turns that invisible run into a
 * 3+-token hit without ever needing to know what the labels actually say.
 * An expression that contains its own nested JSX (`{cond && <div dir="auto">
 * …</div>}`) is left fully opaque (zero contribution) as before — its
 * children are independent elements, already reachable by the outer scan
 * over the whole file, and forcing them through this same linear buffer
 * would require a real JSX parser this file deliberately doesn't have.
 */
function unexemptedPhrase(src: string, bodyStart: number, bodyEnd: number): string | null {
  let buffer = '';
  // A run is judged at each TAG boundary (open or close) — two adjacent but
  // unrelated elements (e.g. two one-word buttons, "Edit" and "Delete") must
  // never concatenate into a false 2-word phrase. An EXPRESSION boundary does
  // NOT judge the run: `{n} segments · {m} min` is one generated phrase split
  // across two expressions, and judging at each `{` would fragment it into
  // single, individually-innocent words, hiding the real violation.
  const flush = (): string | null => {
    const words = buffer.trim().match(/[A-Za-z]+/g) ?? [];
    buffer = '';
    return words.length >= 2 ? words.join(' ') : null;
  };
  let i = bodyStart;
  while (i < bodyEnd) {
    const c = src[i];
    if (c === '{') {
      const exprStart = i + 1;
      let depth = 1;
      i += 1;
      while (i < bodyEnd && depth > 0) {
        if (src[i] === '{') depth += 1;
        else if (src[i] === '}') depth -= 1;
        i += 1;
      }
      const exprText = src.slice(exprStart, i - 1);
      if (!/<[A-Za-z]/.test(exprText)) buffer += ' X ';
      continue;
    }
    if (c === '<') {
      if (src[i + 1] === '/') {
        const hit = flush();
        if (hit) return hit;
        const close = src.indexOf('>', i);
        i = close < 0 ? bodyEnd : close + 1;
        continue;
      }
      if (/[A-Za-z]/.test(src[i + 1] ?? '')) {
        const hit = flush();
        if (hit) return hit;
        const tag = enclosingTag(src, i);
        if (/\sdir="(auto|ltr|rtl)"/.test(tag)) {
          const body = elementBody(src, tag, i);
          i = body.end; // exempted: leads into its own isolate, whatever its length
        } else {
          i += tag.length; // transparent: its children are scanned in the same pass
        }
        continue;
      }
    }
    buffer += c;
    i += 1;
  }
  return flush();
}

/**
 * Independently-authored values (case ii: a question, a note, an observation
 * — content whose own language cannot be assumed from the title next to it)
 * that carry their own `dir=` isolate, so they resolve from their OWN content
 * rather than the group's. Unlike the fixed-copy phrases above, these are
 * plain expressions (`{q.currentProblem}`, `{pathway.note}`) — their value is
 * opaque from source, so completeness here is a recorded ledger, not a
 * derivation, exactly like ALLOWED_TITLE_SITES and GROUP_SITE_INVENTORY: a
 * legitimate new one must be added, visibly, rather than left silent.
 */
const ISOLATED_VALUE_SITES: { file: string; snippet: string }[] = [
  { file: 'pages/ActiveBlock.tsx', snippet: '<span dir="auto">{active.constraint}</span>' },
  { file: 'pages/ActiveBlock.tsx', snippet: '<span dir="auto">{previousNextAction}</span>' },
  { file: 'pages/PathwayDetail.tsx', snippet: '<p className="page-sub" dir="auto">' },
  { file: 'pages/PathwayDetail.tsx', snippet: 'card-quiet small dim" dir="auto" style={{ marginTop: 4 }}' },
  { file: 'pages/PathwayDetail.tsx', snippet: '<span dir="auto">{pathway.source}</span>' },
  { file: 'pages/RoutineRunner.tsx', snippet: '<div className="tiny faint" dir="auto">' },
  { file: 'pages/RoutineRunner.tsx', snippet: 'Next: <span dir="auto">{segmentTitle(db, next)}</span>' },
  // Form and composer render through the ONE vocabulary reader (`valueLabel`):
  // a term's current name or the owner's own text, never the stored object.
  { file: 'pages/Repertoire.tsx', snippet: '<span dir="auto">{form}</span>' },
  { file: 'pages/Repertoire.tsx', snippet: '<span dir="auto">{composer}</span>' },
  { file: 'components/MusicalTermField.tsx', snippet: '<span dir="auto">{r.term.name}</span>' },
  { file: 'components/ReferenceChoices.tsx', snippet: '<span dir="auto">{i.title}</span>' },
  { file: 'components/ReferenceChoices.tsx', snippet: '<span dir="auto">{m.title}</span>' },
  { file: 'components/ReferenceChoices.tsx', snippet: 'Which study source is <span dir="auto">{courseName}</span>?' },
  { file: 'pages/Repertoire.tsx', snippet: '<span dir="auto">{work.persian.gusheh}</span>' },
  { file: 'pages/Repertoire.tsx', snippet: 'Add default pathway: <span dir="auto">{p.name}</span>' },
  {
    file: 'components/ClassQuestions.tsx',
    snippet: '<div className="tiny faint" dir="auto">\n                      {renderFreeText(q.lastObservation.text)}',
  },
  // The practice screen's Working notes and the block history's own free-text
  // values: each is authored independently of whatever title sits above it, so
  // each resolves from its OWN content.
  { file: 'components/ItemNotes.tsx', snippet: '<div className="small notes-read" dir="auto"' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="auto">{b.observation}</span>' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="auto">{b.nextAction}</span>' },
  // A registry improvement offered on Refresh: the value the owner has and the
  // value the archive proposes are authored independently of each other.
  { file: 'components/ArchiveRefresh.tsx', snippet: "<span dir=\"auto\">{sg.from}</span>" },
  { file: 'components/ArchiveRefresh.tsx', snippet: '<span dir="auto">{sg.to}</span>' },
  // Review Setar setup: each owner-authored before/after value, in its own isolate.
  { file: 'components/SetarSetupReview.tsx', snippet: '<span key={i} dir="auto">' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="auto">{b.constraint}</span>' },
  // Instrument names used to be tracked here too, one exact snippet per site.
  // A sealed review found that shape structurally insufficient FOUR times
  // running: each rework closed only the sites a reviewer had named, while
  // aliases, property access and names fused into template strings kept
  // slipping through undetected. Instrument names are now covered by a
  // dedicated, pattern-driven check below ('an instrument name resolves its
  // own direction wherever it renders') that discovers every renderer of the
  // name mechanically instead of requiring each one to be re-listed here —
  // see that check for the full rationale.
  //
  // ClassQuestions' Problem:/Last time: rows used to be tracked here too, as
  // a value wrapped in its own isolate span. A SEVENTH SEALED FINDING moved
  // them to a "label-first auto row" shape (row carries dir="auto", label
  // isolated dir="ltr" to take it out of the hunt, value left bare) covered
  // by the dedicated shape check below instead of a snippet ledger. A TENTH
  // finding found THAT shape puts the label at the wrong visual end whenever
  // the row resolves RTL: isolating the label makes it an atomic run the
  // bidi algorithm is free to reorder, so its trailing colon landed on the
  // outer edge, detached from the value. The fix stacks caption over value
  // instead of one inline line, which removes the single line the two ever
  // had to contend a resolution source for — so the value is back to being a
  // plain isolated value, tracked in ISOLATED_VALUE_SITES below, and the
  // caption is back to being an ordinary LTR_ISOLATE_SITES entry.
  //
  // ClassQuestions' q.question used to be tracked here too, isolated with
  // its own dir="auto" span while the title was left bare to anchor the
  // <li>. An OWNER-observed regression found that backwards: the title is
  // optional and independently authored, so anchoring the li on it split
  // the ordinal from the question whenever the two differed in language.
  // The roles are now reversed — title isolated, question bare — which
  // makes the title's new dir="auto" a plain GROUP_SITE_INVENTORY entry
  // (same tag/class as the old question entry, so that ledger needs no
  // edit) rather than a value-ledger one, and adds a dedicated shape check
  // below ('the question anchors the group's direction...') asserting the
  // anchor is the question, not the title.
];

/**
 * Fixed English copy or generated metadata (case i: `buildReason`,
 * `relativeDay`, a hardcoded sentence) that is ALWAYS English by
 * construction, wrapped in its own `dir="ltr"` isolate so a Farsi title's RTL
 * base can't drag its trailing punctuation to the visual start. Recorded for
 * the same reason as ISOLATED_VALUE_SITES: a call like `StaleNote` renders
 * from a different function than its call site, so no source scan at the
 * call site can see whether its OWN return value is isolated.
 */
const LTR_ISOLATE_SITES: { file: string; snippet: string }[] = [
  // Review Setar setup: generated evidence, and each change line as ONE
  // isolate — label, current value, arrow, new value — the owner's words
  // nested inside it, each in its own dir="auto" (never sibling isolates).
  { file: 'components/SetarSetupReview.tsx', snippet: '<span dir="ltr">{p.evidence}</span>' },
  { file: 'components/SetarSetupReview.tsx', snippet: '<span dir="ltr">\n                      {FIELD[p.field]}: <Value db={db} v={p.before} />' },
  // Refresh Setar archive: a difference line and an attention line, each ONE
  // isolate with its values nested.
  { file: 'components/ArchiveRefresh.tsx', snippet: "<span dir=\"ltr\">\n            {FIELD_NAMES[sg.field]}: {sg.from ? <span dir=\"auto\">{sg.from}</span> : 'none'} → <span dir=\"auto\">{sg.to}</span>" },
  { file: 'components/ArchiveRefresh.tsx', snippet: '<span dir="ltr">\n              <span dir="auto">{displayReferencePath(d.path)}</span> — {displayReferencePath(d.reason)}' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">{recs.best.reason}</span>' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">{rec.reason}</span>' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">due {relativeDay(r.dueDate, now)}</span>' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">{routine.segments.length} segments · {total} min</span>' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">Running far past its target' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">routine running ▸</span>' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">plan running ▸</span>' },
  { file: 'pages/Today.tsx', snippet: '<span dir="ltr">{ITEM_STATUS_LABELS[item.status]}</span>' },
  {
    file: 'pages/Today.tsx',
    snippet: '<span dir="ltr">\n                        {recs.best ? (\n                          <>\n                            next: <span dir="auto">{recs.best.score.item.title}</span>',
  },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="ltr">{next.reason}</span>' },
  // "Add new levels from this course": the course's own level code and focus
  // line, generated reference data the owner never edits.
  {
    file: 'pages/PathwayDetail.tsx',
    snippet: '<span dir="ltr">\n            {o.code} — {o.title}',
  },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="ltr">Study source:</span>{\' \'}' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="ltr">\n                  {a.kind} · {formatBytes(a.size)}' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="ltr">{ITEM_TYPE_LABELS[item.itemType]}</span>' },
  {
    file: 'pages/ItemDetail.tsx',
    snippet: '<span className="tiny faint" dir="ltr">\n            {RATING_LABELS.difficulty.toLowerCase()} {item.difficulty}/5',
  },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="ltr">Noticed:</span>{\' \'}' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="ltr">Decided to try next:</span>{\' \'}' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span dir="ltr">Constraint:</span>{\' \'}' },
  { file: 'pages/ItemDetail.tsx', snippet: '<span className="tiny warn-flag" dir="ltr">saturated — consider resting</span>' },
  { file: 'pages/SessionPlan.tsx', snippet: '<span dir="ltr">{seg.reason}</span>' },
  { file: 'pages/CloseBlock.tsx', snippet: '<span dir="ltr">A few seconds to capture what happened.</span>' },
  { file: 'pages/StageDetail.tsx', snippet: '{routine.segments.length} segments · {total} min{bound' },
  { file: 'pages/StageDetail.tsx', snippet: '<span dir="ltr">{meta.join(\' · \')}</span>' },
  { file: 'components/ReferenceChoices.tsx', snippet: "<span className=\"tiny faint\" dir=\"ltr\">\n              {sameTitle?.(i) ? 'same title · ' : ''}" },
  { file: 'pages/MusicTerms.tsx', snippet: "<span dir=\"ltr\">\n            {builtIn ? 'built-in' : 'yours'} · {term.aliases.length} other spelling" },
  { file: 'pages/PathwayDetail.tsx', snippet: '<span dir="ltr">{routine.segments.length} segments · {total} min</span>' },
  { file: 'pages/PathwayDetail.tsx', snippet: "<span className=\"badge tone-progress\" dir=\"ltr\">{isPinned ? 'Current · pinned' : 'Current'}</span>" },
  { file: 'pages/PathwayDetail.tsx', snippet: '<span className="badge tone-good" dir="ltr">Done</span>' },
  { file: 'pages/PathwayDetail.tsx', snippet: '<span className="tiny faint" dir="ltr">{sp.addedItems} item{sp.addedItems' },
  { file: 'pages/PathwayDetail.tsx', snippet: "<span dir=\"ltr\">{sp.total} piece{sp.total === 1 ? '' : 's'}</span>" },
  { file: 'pages/Lessons.tsx', snippet: '<span className="badge tone-progress" dir="ltr">' },
  { file: 'pages/Lessons.tsx', snippet: '<span className="tiny faint" dir="ltr">no class planned</span>' },
  { file: 'pages/Lessons.tsx', snippet: '<span dir="ltr">{meta}</span>' },
  { file: 'pages/Lessons.tsx', snippet: '<span dir="ltr">\n                    Set your NAS base URL in' },
  { file: 'pages/Lessons.tsx', snippet: '<span dir="ltr">\n                    Your NAS base URL isn’t a valid web address' },
  // An archive-derived association says so in the same generated isolate (this lane).
  { file: 'pages/Lessons.tsx', snippet: '<span dir="ltr">{ITEM_STATUS_LABELS[item.status]}{fromArchive.has(item.id) ? \' · in this class’s archive\' : \'\'}</span>' },
  { file: 'pages/RoutineRunner.tsx', snippet: '<span className="tiny faint" dir="ltr">{minutes} min</span>' },
  { file: 'pages/StartBlock.tsx', snippet: '<span dir="ltr">{ITEM_TYPE_LABELS[item.itemType]}</span>' },
  { file: 'pages/Insights.tsx', snippet: '<span dir="ltr">{insight.body}</span>' },
  { file: 'pages/ActiveBlock.tsx', snippet: '<span className="chip" dir="ltr">{BLOCK_MODE_LABELS[active.mode]}</span>' },
  { file: 'pages/ActiveBlock.tsx', snippet: '<span className="chip" dir="ltr">{FOCUS_LABELS[active.focus]}</span>' },
  {
    file: 'pages/Repertoire.tsx',
    snippet: '<span className="tiny faint" dir="ltr">\n              {g.works.length} work',
  },
  { file: 'pages/Repertoire.tsx', snippet: '<span dir="ltr">\n                {work.lastPractisedAt' },
  { file: 'components/ItemMaterial.tsx', snippet: '<span dir="ltr">\n            On your NAS' },
  { file: 'components/ItemMaterial.tsx', snippet: '<span dir="ltr">\n              On this device' },
  { file: 'components/ClassQuestions.tsx', snippet: '<span dir="ltr">Last observed {q.lastObservation.at.slice(0, 10)}</span>' },
  { file: 'components/ItemCard.tsx', snippet: '<span dir="ltr">{ITEM_TYPE_LABELS[item.itemType]}</span>' },
  { file: 'components/ItemCard.tsx', snippet: '<span dir="ltr">{FOCUS_LABELS[item.primaryFocus]}</span>' },
  { file: 'components/Attachments.tsx', snippet: '<span dir="ltr">\n            {att.kind} · {formatBytes(att.size)}' },
  {
    file: 'pages/Materials.tsx',
    snippet: '<span dir="ltr">\n                          {MATERIAL_SOURCE_LABELS[m.sourceType]}',
  },
];

// --- an isolate must be INLINE, never a block that resolves its own align --
//
// A rejected review found `ItemMaterial.tsx` fixing a Farsi title's detail
// line with `<div className="tiny faint" dir="ltr">…</div>` — a BLOCK
// carrying the isolate directly. `text-align: start`, inherited from the
// group, is a per-BOX computed value: it resolves against that box's OWN
// `direction`, not the group's. Give the block its own `dir="ltr"` and its
// `text-align: start` resolves LEFT regardless of the group's (possibly RTL)
// resolved direction — splitting the detail from a right-aligned Farsi title
// exactly as before, just relocated. An INLINE isolate (`<span dir="ltr">`)
// never has this problem: `text-align` is a block-level concept, so a span's
// own `dir` only isolates the Unicode bidi algorithm's treatment of the text
// inside it and never touches which edge the enclosing block aligns to. This
// is therefore not a location to enumerate but a SHAPE to ban outright: no
// `dir="ltr"`/`dir="rtl"` may ever sit on a tag other than `span`/`bdi`,
// full stop, so this class of bug cannot come back in any file, named here
// or not.
const INLINE_ISOLATE_TAGS = ['span', 'bdi'];

function isolateSites(file: string): Site[] {
  const src = stripComments(SOURCES[file]);
  const sites: Site[] = [];
  for (const match of src.matchAll(/dir="(?:ltr|rtl)"/g)) {
    const at = match.index!;
    const tag = enclosingTag(src, at);
    sites.push({
      file,
      line: src.slice(0, at).split('\n').length,
      tagName: (/^<\s*([A-Za-z][\w.]*)/.exec(tag)?.[1] ?? '').toLowerCase(),
      classValue: classNameOf(tag),
      text: tag,
      at,
    });
  }
  return sites;
}

// --- a native list marker is never relied on for a direction-variable item -
//
// A rejected review found `ClassQuestions.tsx`'s `<ol>` reserving gutter
// space with `paddingInlineStart` alone while its `<li>`s each resolve their
// OWN direction via `dir="auto"`, and the first fix reserved symmetric
// `paddingInline` instead, reasoning that a marker landing on either side
// would then have room. A SIXTH SEALED FINDING, checked on the owner's own
// iPhone, found the number still escaping the card even with that room
// reserved: an outside `::marker`'s exact position for a direction-variable
// list item is a browser implementation detail — exactly the class of thing
// jsdom cannot compute either, which is why a padding measurement was ever
// trusted to stand in for it — not a distance a gutter can be sized against.
// The fix stops accommodating the native marker and removes it instead
// (`listStyle: 'none'`), rendering the ordinal as a real element: the FIRST
// child of a flex `<li dir="auto">`, so flexbox's own direction-aware row
// axis (a spec-mandated behaviour, unlike marker positioning) puts it on the
// correct side and keeps it inside the content box by construction — it can
// no longer escape a card it is now genuinely inside of. This scans every
// `<ol>`/`<ul>` in the app (not just the one known today) and asserts the
// mechanism directly: a list containing a `dir="auto"` `<li>` must disable
// the native marker outright, and that `<li>` must itself be a flex/grid
// container able to reorder its own content — a shape check on the fix
// itself, not a measurement around a browser behaviour nothing here can
// verify.
function listSites(file: string): { file: string; line: number; tag: string; autoLiTags: string[] }[] {
  const src = stripComments(SOURCES[file]);
  const sites: { file: string; line: number; tag: string; autoLiTags: string[] }[] = [];
  for (const match of src.matchAll(/<(ol|ul)\b/g)) {
    const at = match.index!;
    const tag = enclosingTag(src, at);
    if (tag.endsWith('/>')) continue;
    const body = elementBody(src, tag, at);
    const bodyText = src.slice(body.start, body.end);
    sites.push({
      file,
      line: src.slice(0, at).split('\n').length,
      tag,
      autoLiTags: [...bodyText.matchAll(/<li\b[^>]*\sdir="auto"[^>]*>/g)].map((m) => m[0]),
    });
  }
  return sites;
}

/** True when the list's own inline style disables the native marker outright
 *  (`listStyle`/`listStyleType: 'none'`) — the only thing about a marker's
 *  own rendered position a source scan can actually verify, unlike a
 *  padding measurement around a mechanism jsdom cannot compute either. */
function disablesNativeMarker(tag: string): boolean {
  const style = tag.match(/style=\{\{([^}]*)\}\}/)?.[1] ?? '';
  return /\blistStyle(?:Type)?\s*:\s*['"]none['"]/.test(style);
}

/** True when a `<li>` tag is itself a flex (or grid) container — the
 *  mechanism that lets its own content (an ordinal, a badge) reorder with
 *  its own resolved direction instead of depending on a static layout. */
function isDirectionAwareContainer(liTag: string): boolean {
  // `.row` is `display: flex` in global.css — this is a source scan trusting
  // a fact declared in a different file; renaming or redefining that class
  // would silently blind this check.
  if (/\bclassName="[^"]*\brow\b[^"]*"/.test(liTag)) return true;
  const style = liTag.match(/style=\{\{([^}]*)\}\}/)?.[1] ?? '';
  return /display\s*:\s*['"](?:flex|grid)['"]/.test(style);
}

// --- a row's alignment comes from its value, never a label marked out of the hunt ---
//
// A SEVENTH SEALED FINDING found `ClassQuestions.tsx`'s Problem:/Last time:
// rows still misaligned after the sixth rework: giving the VALUE its own
// `dir="auto"` isolate (or later, `display: inline-block`) makes the value's
// OWN characters shape correctly, but the ROW that positions "Label: value"
// as a unit was left bare, inheriting whichever direction the TITLE above it
// happened to resolve to — right for a Farsi title, left for an English one
// — regardless of what script the value itself was written in. An
// English-titled item with a Farsi problem note left the whole "Problem:
// ..." row pinned to the left, exactly where the label's own inherited
// direction put it, with the value's internal shaping correct but its
// POSITION wrong.
//
// The fix gives the ROW itself `dir="auto"`, and marks the LABEL —
// `Problem:`/`Last time:`, never the value — with its own `dir="ltr"`. This
// is not because the label's text ever changes; it is because `dir="auto"`
// skips a descendant that carries its own `dir` when hunting for a first
// strong character (the same mechanism the group-vs-title rule above relies
// on). Marking the label takes it OUT of that hunt, so the row's resolution
// comes from whatever is left — the value, left deliberately BARE. Marking
// the value too would take BOTH out, leaving the row with no candidate at
// all and a silent fallback to LTR no matter what the value says — the
// regression this check exists to catch. This is a SHAPE check, not a
// ClassQuestions-specific one: it fires on any file using the same
// label-first `dir="auto"` row pattern.
function isLabelFirstAutoRow(file: string, site: Site): boolean {
  const src = stripComments(SOURCES[file]);
  const openAt = src.lastIndexOf('<', site.at);
  const body = elementBody(src, site.text, openAt);
  return /^\s*<span[^>]*\sdir="ltr"[^>]*>[^<]*<\/span>/.test(src.slice(body.start, body.end));
}

// --- an instrument name resolves its own direction, wherever it renders ----
//
// Four consecutive sealed reviews rejected this family for the same root
// cause: every rework closed the handful of sites a reviewer had named by
// file:line, while the same defect kept resurfacing in a shape the fix
// hadn't covered — an alias, a property read, a name folded into a template
// string before anything could render. A location list can only ever be as
// complete as the audit that built it. This discovers every CURRENT
// renderer of an instrument's name mechanically, from the shapes this
// codebase actually uses to produce one, rather than requiring each to be
// re-listed by hand:
//   - the instrumentName(db, id) helper, called directly;
//   - a bare `.instrumentName` property read (a selector row's own field);
//   - a LOCAL ALIAS of either — a destructured, renamed prop
//     (`instrumentName: name`), or a `const X = instrumentName(...)`
//     binding — found by locating the alias's OWN declaration, then
//     scanning the rest of the file for bare reads of it;
//   - a direct `.name` read on an Instrument object bound by iterating
//     `db.instruments` (a `.map`/`.filter().map` callback's own parameter,
//     or an inline `instruments.find(...)?.name` with no variable at all).
// An instrument is renameable in Settings, Farsi included, so every one of
// these is the OWNER'S OWN editable text, never generated copy.
//
// The invariant asserted is the one BEHIND the fix, not the fix's own site
// list: a rendered instrument name resolves its OWN direction — nothing may
// fuse it into a plain string with other text before it renders, and its
// nearest enclosing `dir` (searching outward through real ancestors, never
// a neighbouring SIBLING) must be "auto", never absent and never forced to
// "ltr"/"rtl". A declaration/binding site (the alias's own introduction) is
// not itself a render and is excluded; so is a value forwarded as a JSX
// ATTRIBUTE (`instrumentName={x}`) — that is prop-drilling, not a DOM text
// render, and the component actually receiving it is checked wherever IT
// renders the value (ClassQuestions never does — it only builds
// clipboard/filename text with the prop, never a laid-out block).

/** Index of the `)` matching the `(` at `openAt`, skipping over the contents
 *  of any string/template so a stray bracket character inside one (none
 *  exist in the callbacks this scans today) can never desync the count. */
function matchingParenClose(src: string, openAt: number): number {
  let depth = 0;
  let i = openAt;
  while (i < src.length) {
    const c = src[i];
    if (c === '(') depth += 1;
    else if (c === ')') {
      depth -= 1;
      if (depth === 0) return i;
    } else if (c === '"' || c === "'" || c === '`') {
      const close = src.indexOf(c, i + 1);
      i = close < 0 ? src.length : close;
    }
    i += 1;
  }
  return src.length;
}

/** Walks back over a receiver chain (`db.instruments` → the start of `db`)
 *  so a declaration check lands on the true start of the expression, not
 *  wherever a matched sub-pattern happens to begin inside it. */
function receiverChainStart(src: string, at: number): number {
  let i = at;
  while (i > 0 && src[i - 1] === '.') {
    let k = i - 1;
    while (k > 0 && /[\w$]/.test(src[k - 1] ?? '')) k -= 1;
    if (k === i - 1) break; // a bare '.' with no identifier before it
    i = k;
  }
  return i;
}

/**
 * The tag name, dir value and own body-start offset of every element
 * enclosing position `at`, outermost first — the ANCESTOR chain, not just
 * the nearest opening tag. What resolves a name's direction is the nearest
 * ancestor carrying ANY dir at all, which is not necessarily the immediate
 * parent: ActiveBlock's/CloseBlock's eyebrow divs sit right next to (not
 * inside) the title's own dir="auto" group, so that group must never count
 * for them.
 */
function ancestorChain(src: string, at: number): { tagName: string; dir: string | null; bodyStart: number }[] {
  const stack: { tagName: string; dir: string | null; bodyStart: number }[] = [];
  let i = 0;
  while (i < at) {
    if (src[i] === '<') {
      if (src[i + 1] === '/') {
        const close = src.indexOf('>', i);
        i = close < 0 ? at : close + 1;
        stack.pop();
        continue;
      }
      if (src[i + 1] === '>') {
        stack.push({ tagName: '', dir: null, bodyStart: i + 2 }); // fragment shorthand, never carries dir
        i += 2;
        continue;
      }
      if (/[A-Za-z]/.test(src[i + 1] ?? '')) {
        const tag = enclosingTag(src, i);
        const tagEnd = i + tag.length;
        i = tagEnd;
        if (!tag.endsWith('/>')) {
          const dirMatch = /\sdir="(auto|ltr|rtl)"/.exec(tag);
          const nameMatch = /^<\s*([A-Za-z][\w.]*)/.exec(tag);
          stack.push({ tagName: (nameMatch?.[1] ?? '').toLowerCase(), dir: dirMatch ? dirMatch[1] : null, bodyStart: tagEnd });
        }
        continue;
      }
    }
    i += 1;
  }
  return stack;
}

/**
 * Whatever renders BEFORE position `at` inside a body that runs from
 * `bodyStart` to `at` — real sibling content only, opaque-but-present
 * markers ('X') standing in for anything whose actual text isn't visible
 * from source. Two things are deliberately NOT "preceding content":
 *   - A bare `{` that is the START of the very expression `at` sits inside
 *     (`<span dir="auto">{instrumentName(...)}</span>` has no sibling
 *     before the call, just the brace opening its own container) — this
 *     function stops (returns what it has so far) the moment it finds the
 *     `{…}` or `<tag>…</tag>` that CONTAINS `at`, rather than descending
 *     through it as if it were a finished sibling.
 *   - A ternary/logical-AND's UNTAKEN branch or its own condition text
 *     (`{cond ? instrumentName(db, x) : 'General'}`) — these sit inside
 *     the SAME expression as `at`, never as separate rendered siblings, so
 *     stopping at that expression's boundary (rather than treating its
 *     condition as literal preceding text) is what keeps this from
 *     flagging PathwayDetail's and Repertoire's `cond ? instrumentName(...)
 *     : 'General'` pattern as though "cond ? " had rendered first.
 * A COMPLETE prior `{…}` expression or `<tag>…</tag>` element (one that
 * closes before `at`) DOES count, opaquely — an item's own title rendered
 * in an earlier sibling div is real content even though this text scan
 * can't see what the title actually says.
 */
function contentBefore(src: string, bodyStart: number, at: number): string {
  let i = bodyStart;
  let out = '';
  while (i < at) {
    const c = src[i];
    if (c === '<' && /[A-Za-z]/.test(src[i + 1] ?? '')) {
      const tag = enclosingTag(src, i);
      if (tag.endsWith('/>')) {
        out += 'X'; // a self-closing element — opaque prior content
        i += tag.length;
        continue;
      }
      const body = elementBody(src, tag, i);
      if (body.end <= at) {
        out += 'X'; // this whole child closes before `at` — opaque prior content
        i = body.end;
      } else {
        return out + contentBefore(src, body.start, at); // `at` is inside this child — descend, don't skip it
      }
      continue;
    }
    if (c === '{') {
      const closeAt = matchingBraceClose(src, i);
      if (closeAt <= at) {
        out += 'X'; // a full sibling expression — opaque prior content
        i = closeAt + 1;
      } else {
        return out; // `at` is inside THIS expression — its own condition/branches never count
      }
      continue;
    }
    if (!/\s/.test(c)) out += c; // literal JSX text
    i += 1;
  }
  return out;
}

/**
 * Whether an occurrence at `at` resolves ITS OWN direction — the nearest
 * ancestor carrying any `dir` must be "auto", AND nothing else may render
 * before it within that SAME ancestor's body. A dir="auto" ancestor
 * resolves from whichever strong character comes FIRST in its subtree: if
 * an item's own title (or any other independently-authored value) precedes
 * the name inside the same auto ancestor, the ancestor's resolution belongs
 * to THAT value, not to the name riding along beside it — exactly the
 * classification mistake this whole family exists to catch (ItemCard's row
 * would silently regress this way if its instrument name ever lost its own
 * `<span dir="auto">` and merely sat inside the row's outer auto group).
 * Two real sites deliberately rely on being genuinely FIRST rather than
 * carrying their own isolate — Insights.tsx's `<th dir="auto">` and
 * Today.tsx's cross-instrument `{inst.name}` — and this still accepts both.
 */
function resolvesOwnDirection(src: string, at: number): { ok: boolean; dir: string | null } {
  const chain = ancestorChain(src, at);
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    const entry = chain[i];
    if (entry.dir === null) continue;
    if (entry.dir !== 'auto') return { ok: false, dir: entry.dir };
    return { ok: contentBefore(src, entry.bodyStart, at).length === 0, dir: 'auto' };
  }
  return { ok: false, dir: null };
}

/** `<option>` contents are excluded from this whole family by the contract:
 *  the native control owns their rendering, so no dir treatment applies. */
function isInsideOption(src: string, at: number): boolean {
  return ancestorChain(src, at).some((a) => a.tagName === 'option');
}

/** Index just past the matching `}` for the `{` at `openAt`. */
function matchingBraceClose(src: string, openAt: number): number {
  let depth = 0;
  let i = openAt;
  while (i < src.length) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
    i += 1;
  }
  return src.length;
}

/**
 * True when `matchStart` sits inside a `${…}` template substitution whose
 * enclosing backtick template also holds OTHER literal text — the shape
 * that fuses a name with fixed words into one string before anything can
 * render, so no isolate can ever wrap the name alone by the time it
 * reaches JSX (`Nothing for ${name} yet`, `${instrumentName(db, x)} plan`).
 * A template holding ONLY the one substitution has nothing fused into it.
 */
function isFusedIntoTemplate(src: string, matchStart: number): boolean {
  if (src.slice(matchStart - 2, matchStart) !== '${') return false;
  const subClose = matchingBraceClose(src, matchStart - 1);
  const openBacktick = src.lastIndexOf('`', matchStart);
  const closeBacktick = src.indexOf('`', subClose);
  if (openBacktick < 0 || closeBacktick < 0) return true; // malformed — be conservative
  const body = src.slice(openBacktick + 1, closeBacktick).replace(/\$\{[^{}]*\}/g, '');
  return body.trim().length > 0;
}

/** Every current DOM-text render of an instrument's name in `file`, as
 *  [start, end) spans into the (comment-stripped) source. See the block
 *  comment above for the shapes discovered and excluded. */
function instrumentNameOccurrences(file: string): { at: number; end: number }[] {
  const src = stripComments(SOURCES[file]);
  const occurrences: { at: number; end: number }[] = [];

  const isAttributeValue = (at: number): boolean =>
    /[A-Za-z][\w-]*=\{\s*$/.test(src.slice(Math.max(0, at - 60), at));
  const isDeclarationRhs = (at: number): boolean =>
    /\b(?:const|let)\s+\w+\s*=\s*$/.test(src.slice(Math.max(0, at - 80), at));
  const record = (at: number, end: number) => {
    if (isAttributeValue(at)) return; // prop-drilling — the callee is checked separately
    if (isInsideOption(src, at)) return; // native control owns its own rendering
    occurrences.push({ at, end });
  };

  // instrumentName(db, EXPR) — direct calls. A call bound to a const is an
  // alias, not itself a render; its later bare reads are tracked below.
  for (const m of src.matchAll(/\binstrumentName\(([^()]*)\)/g)) {
    if (isDeclarationRhs(m.index!)) continue;
    record(m.index!, m.index! + m[0].length);
  }

  // X.instrumentName — property reads, receiver chain included so a
  // declaration check lands before the whole expression, not mid-chain.
  // `m.index` is the dot itself, so first step back over the identifier
  // immediately before it (receiverChainStart expects to start AT an
  // identifier, not at a dot).
  for (const m of src.matchAll(/\.\s*instrumentName\b/g)) {
    let idStart = m.index!;
    while (idStart > 0 && /[\w$]/.test(src[idStart - 1] ?? '')) idStart -= 1;
    const start = receiverChainStart(src, idStart);
    if (isDeclarationRhs(start)) continue;
    record(start, m.index! + m[0].length);
  }

  // Local aliases: a destructured, renamed prop (excluding the type
  // annotation `instrumentName: string`, which reads identically), a
  // `const X = instrumentName(...)` binding, or a `const X =
  // …instruments….find(...)?.name` binding — the last generalised past the
  // literal spelling "instrumentName" so a differently-named local (or a
  // future one) is still caught.
  const aliases = new Set<string>();
  for (const m of src.matchAll(/\binstrumentName\s*:\s*(\w+)/g)) {
    if (m[1] !== 'string') aliases.add(m[1]);
  }
  for (const m of src.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*instrumentName\(/g)) {
    aliases.add(m[1]);
  }
  for (const m of src.matchAll(
    /\b(?:const|let)\s+(\w+)\s*=\s*[^;\n]*?\binstruments\b[^;\n]*?\.find\((?:[^()]|\([^()]*\))*\)\s*\??\.\s*name\b/g,
  )) {
    aliases.add(m[1]);
  }
  for (const alias of aliases) {
    for (const m of src.matchAll(new RegExp(`\\b${alias}\\b`, 'g'))) {
      const at = m.index!;
      const end = at + alias.length;
      const before = src.slice(Math.max(0, at - 20), at);
      const after = src.slice(end, end + 20);
      // A BARE alias is a standalone identifier — `.name` on some unrelated
      // object (`routine.name`, `selected.name`) merely ENDS in the same
      // letters and must never count just because a plain-text \b-bounded
      // scan can't tell "name" the alias from "name" the property name.
      if (before.endsWith('.')) continue;
      const isBindingLhs = /\b(?:const|let)\s+$/.test(before) && /^\s*=(?!=)/.test(after);
      const isRenameTarget = /\binstrumentName\s*:\s*$/.test(before);
      // `<ClassQuestions instrumentName={instrumentName} />` — the KEY is
      // this same word too (coincidentally, since the alias here happens to
      // be spelled "instrumentName"); it is the attribute's NAME, not a
      // value being read, and must not be confused with the VALUE right
      // after it, which `record`'s own isAttributeValue check still catches.
      const isAttributeName = /^\s*=\{/.test(after);
      if (isBindingLhs || isRenameTarget || isAttributeName) continue; // the alias's own introduction, not a read
      record(at, end);
    }
  }

  // A per-item `.name` read inside a `db.instruments`/`instruments` iteration
  // — `(?:\.\w+\([^()]*\))*` tolerates any number of chained hops
  // (`.filter(...).map(...)`) before the `.map(` that actually binds a
  // per-instrument callback parameter.
  for (const m of src.matchAll(
    /\binstruments\b(?:\s*\.\s*\w+\([^()]*\))*\s*\.\s*map\(\s*\(?\s*(\w+)\s*\)?\s*=>/g,
  )) {
    const param = m[1];
    const mapOpenParen = m.index! + m[0].lastIndexOf('map(') + 'map('.length - 1;
    const bodyStart = m.index! + m[0].length;
    const bodyEnd = matchingParenClose(src, mapOpenParen);
    const scope = src.slice(bodyStart, bodyEnd);
    for (const im of scope.matchAll(new RegExp(`\\b${param}\\.name\\b`, 'g'))) {
      record(bodyStart + im.index!, bodyStart + im.index! + im[0].length);
    }
  }

  // An inline `instruments.find(...)?.name` with no intermediate variable —
  // the whole expression is the render candidate. One already bound to a
  // `const` was tracked as an alias above instead. `(?:[^()]|\([^()]*\))*`
  // (not the plain `[^()]*` the .map( pattern above gets away with) is
  // needed here because .find's own callback is itself parenthesized —
  // `.find((i) => i.id === x)` nests one paren level that a no-parens-
  // allowed class can never get past.
  for (const m of src.matchAll(
    /\binstruments\b(?:\s*\.\s*\w+\([^()]*\))*\s*\.\s*find\((?:[^()]|\([^()]*\))*\)\s*\??\.\s*name\b/g,
  )) {
    const start = receiverChainStart(src, m.index!);
    if (isDeclarationRhs(start)) continue;
    record(start, m.index! + m[0].length);
  }

  return occurrences.sort((a, b) => a.at - b.at);
}

// --- a forced physical alignment never overrides a data title's own ------
//
// An EIGHTH SEALED FINDING found Repertoire's PathwayCard rendering a
// user-authored pathway name inside a `<button style={{ textAlign: 'left' }}>`
// with no direction-resolving group anywhere between them: a Farsi pathway
// name shaped correctly (the browser's own bidi algorithm needs no help for
// that) and then sat pinned to the English edge, split from the instrument /
// stage caption underneath it. The inline instrument isolate already on that
// caption could never fix it — `text-align` is a BLOCK concept, and this
// file's own "an isolate must be inline" rule exists precisely because a
// `<span>` never participates in one.
//
// Two things have to hold together, which is why this is ONE check rather
// than two: the title needs a `dir="auto"` group to resolve from, AND that
// group has to sit BELOW whatever is forcing a physical alignment and
// re-declare `textAlign: 'start'`, or the direction it resolves never
// reaches the alignment. Either half alone leaves the name exactly where it
// was. `center` is deliberately NOT a forcing value: centred text points at
// no edge, so it cannot misalign an RTL run — only `left`/`right` can, and
// excluding `center` is also what keeps this from demanding an unrequested
// layout change on the deliberately centred practice screens.
//
// The scan resolves a `style={CONST}` / `style={{ ...CONST, x }}` reference
// against module-level `const NAME = { … }` declarations in the same file,
// because that is how the real counterexample this found in Insights.tsx was
// written (`<th style={CELL} dir="auto">{r.instrumentName}</th>`, with CELL
// pinning `textAlign: 'left'`) — a scanner that only read inline literals
// would have called that site clean.

/** Module-level `const NAME = { … }` style objects, by name. */
function styleConstants(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of src.matchAll(/const\s+([A-Za-z_$][\w$]*)\s*(?::\s*[\w.<>]+)?\s*=\s*\{([^{}]*)\}/g)) {
    out[m[1]] = m[2];
  }
  return out;
}

/** The whole text of a tag's `style={…}` attribute value, with any
 *  module-level style constant it names spliced in. */
function styleTextOf(tag: string, consts: Record<string, string>): string {
  const at = tag.indexOf('style=');
  if (at < 0) return '';
  const from = tag.indexOf('{', at);
  if (from < 0) return '';
  let depth = 0;
  let end = tag.length;
  for (let i = from; i < tag.length; i += 1) {
    if (tag[i] === '{') depth += 1;
    else if (tag[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  const inline = tag.slice(from, end);
  const referenced = [...inline.matchAll(/[A-Za-z_$][\w$]*/g)]
    .map((m) => consts[m[0]])
    .filter(Boolean)
    .join(' ');
  return `${inline} ${referenced}`;
}

/** 'left'/'right' when a tag forces a PHYSICAL alignment over its content
 *  (directly or through a style constant), null otherwise. 'center' points
 *  at no edge and never misaligns an RTL run, so it is not forcing. */
function forcedAlign(tag: string, consts: Record<string, string>): string | null {
  return /textAlign\s*:\s*['"](left|right)['"]/.exec(styleTextOf(tag, consts))?.[1] ?? null;
}

/** True when a tag re-declares the logical `textAlign: 'start'`. */
function declaresStart(tag: string, consts: Record<string, string>): boolean {
  return /textAlign\s*:\s*['"]start['"]/.test(styleTextOf(tag, consts));
}

/**
 * Every element carrying a TITLE class whose body renders an OPAQUE data
 * expression — the owner's own text, whose language cannot be known from
 * source. A title made only of literal copy ("Routine complete") is fixed
 * English and never needs a direction of its own.
 */
function dataTitleSites(file: string): { line: number; tag: string; at: number }[] {
  const src = stripComments(SOURCES[file]);
  const out: { line: number; tag: string; at: number }[] = [];
  for (const m of src.matchAll(/<[A-Za-z][\w.]*\s[^>]*className=/g)) {
    const at = m.index!;
    const tag = enclosingTag(src, at + 1);
    if (!TITLE_CLASSES.some((c) => new RegExp(`\\b${c}\\b`).test(classNameOf(tag)))) continue;
    if (tag.endsWith('/>')) continue;
    const body = elementBody(src, tag, at);
    if (!src.slice(body.start, body.end).includes('{')) continue;
    out.push({ line: src.slice(0, at).split('\n').length, tag, at });
  }
  return out;
}

/**
 * The ancestor chain of a title, innermost FIRST, each entry carrying its own
 * opening tag text so this check can read both its `dir` and its alignment.
 */
function ancestorTags(src: string, at: number): { tag: string; dir: string | null }[] {
  return ancestorChain(src, at)
    .map((e) => {
      const tag = enclosingTag(src, e.bodyStart - 1);
      return { tag, dir: e.dir };
    })
    .reverse();
}

// --- the check --------------------------------------------------------------

describe('direction lives on the group', () => {
  it('direction lives on the group: no title element carries dir="auto", and every listed surface has one', () => {
    const all = sourceFiles().flatMap(directionSites);

    // (a) A title that still carries direction is a site the sweep missed: its
    //     own caption still aligns to the opposite edge.
    const onTitles = all
      .filter((s) => isTitle(s) && !allowed(s))
      .map((s) => `${s.file}:${s.line} — dir="auto" on a title (class "${s.classValue.trim()}")`);
    expect(onTitles).toEqual([]);

    // (b) A surface with no group at all is a whole file the sweep skipped —
    //     and deleting the attribute instead of moving it fails here too.
    const withoutGroup = SURFACES.filter(
      (file) => !all.some((s) => s.file === file && isGroup(s)),
    ).map((file) => `${file} — renders user text but carries direction on no group`);
    expect(withoutGroup).toEqual([]);
  });

  it('keeps every listed exception real, so the allowlist cannot rot', () => {
    const all = sourceFiles().flatMap(directionSites);
    for (const entry of ALLOWED_TITLE_SITES) {
      const hit = all.some((s) => s.file === entry.file && s.text.includes(entry.snippet) && isTitle(s));
      expect(hit, `allowlisted exception no longer exists: ${entry.file} (${entry.snippet})`).toBe(true);
    }
  });

  it('keeps every recorded group site current — removing any ONE of them fails, even when its file has others', () => {
    const inventory = sourceFiles()
      .flatMap(directionSites)
      .filter(isGroup)
      .map(({ file, tagName, classValue }) => ({ file, tagName, classValue }));
    expect(inventory).toEqual(GROUP_SITE_INVENTORY);
  });

  it('no fixed English phrase in a group inherits the title\'s bidi base unisolated', () => {
    const exempt = (file: string, tagText: string) =>
      UNEXEMPTED_PHRASE_ALLOWLIST.some((e) => e.file === file && tagText.includes(e.tagSnippet));
    const violations: string[] = [];
    for (const file of sourceFiles()) {
      const src = stripComments(SOURCES[file]);
      for (const site of directionSites(file).filter(isGroup)) {
        if (exempt(file, site.text)) continue;
        const openAt = src.lastIndexOf('<', site.at);
        const body = elementBody(src, site.text, openAt);
        const phrase = unexemptedPhrase(src, body.start, body.end);
        if (phrase) violations.push(`${file}:${site.line} — "${phrase}" is exposed to the group's bidi base`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps every listed unexempted-phrase exception real, so it cannot rot', () => {
    for (const entry of UNEXEMPTED_PHRASE_ALLOWLIST) {
      const hit = sourceFiles()
        .filter((f) => f === entry.file)
        .flatMap(directionSites)
        .filter(isGroup)
        .some((s) => s.text.includes(entry.tagSnippet));
      expect(hit, `allowlisted exception no longer exists: ${entry.file} (${entry.tagSnippet})`).toBe(true);
    }
  });

  it('keeps every independently-authored value isolated from the group it sits in', () => {
    for (const entry of ISOLATED_VALUE_SITES) {
      const hit = SOURCES[entry.file]?.includes(entry.snippet);
      expect(hit, `missing or moved: ${entry.file} — ${entry.snippet}`).toBe(true);
    }
  });

  it('keeps every fixed-English / generated-metadata site isolated from the group it sits in', () => {
    for (const entry of LTR_ISOLATE_SITES) {
      const hit = SOURCES[entry.file]?.includes(entry.snippet);
      expect(hit, `missing or moved: ${entry.file} — ${entry.snippet}`).toBe(true);
    }
  });

  it('a bidi isolate is always inline (span/bdi), never a block that resolves its own alignment', () => {
    const violations = sourceFiles()
      .flatMap(isolateSites)
      .filter((s) => !INLINE_ISOLATE_TAGS.includes(s.tagName))
      .map((s) => `${s.file}:${s.line} — dir="ltr"/"rtl" on a <${s.tagName}>, not an inline span`);
    expect(violations).toEqual([]);
  });

  // A sealed review found FOUR sites forcing an instrument name — the OWNER'S
  // OWN editable text, never generated copy — under dir="ltr" as if it were
  // metadata like ITEM_TYPE_LABELS sitting next to it. Auditing the rest of
  // LTR_ISOLATE_SITES by hand found three more of the identical shape. A
  // location list closes only the sites that happened to exist today; this
  // bans the SHAPE, so a future dir="ltr"/"rtl" wrapped around an instrument
  // name fails here regardless of which file it turns up in. The pattern is
  // deliberately NOT anchored to a call — `\binstrumentName\(` alone missed
  // `{b.instrumentName}` (a property access, no call, no parenthesis) in the
  // very same audit that added this test — so it also matches a bare
  // `instrumentName` identifier, covering a property access and a value
  // passed through as a prop (e.g. `TeacherReport.tsx`'s local `instrumentName`
  // variable), not just a direct call.
  it('no dir="ltr"/"rtl" isolate wraps an instrument name', () => {
    const violations: string[] = [];
    for (const file of sourceFiles()) {
      const src = stripComments(SOURCES[file]);
      for (const site of isolateSites(file)) {
        const openAt = src.lastIndexOf('<', site.at);
        const body = elementBody(src, site.text, openAt);
        const bodyText = src.slice(body.start, body.end);
        if (/\binstrumentName\b|\{inst\}/.test(bodyText)) {
          violations.push(`${file}:${site.line} — an instrument name sits inside a dir="ltr"/"rtl" isolate`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  // See the block comment above `instrumentNameOccurrences` for the full
  // rationale and the shapes discovered. This supersedes the previous
  // approach of listing each fixed site's exact snippet in
  // ISOLATED_VALUE_SITES: that ledger could only ever vouch for sites a
  // human had already found, and four rounds of rejection on this exact
  // family showed that was never enough. Two real sites deliberately keep
  // resolving from an ANCESTOR rather than their own isolate — Insights.tsx's
  // `<th dir="auto">` and Today.tsx's cross-instrument `{inst.name}` — and
  // this check accepts that (it asks about the name's own resolved
  // direction, not the shape of the markup around it); wrapping either in a
  // nested isolate later would silently regress the GROUP's own resolution
  // instead (dir="auto" skips a descendant that carries its own dir when
  // hunting for a first strong character), which is caught separately by
  // `GROUP_SITE_INVENTORY`'s exhaustive equality against any new dir="auto"
  // site, not by this check.
  //
  // Every file is scanned: <option> text is the one exclusion (the native
  // control owns its rendering), applied inside `instrumentNameOccurrences`.
  it('an instrument name resolves its own direction, wherever it renders', () => {
    const { violations, sitesSeen } = instrumentNameViolations();
    expect(violations).toEqual([]);
    // A scanner that silently finds nothing is not proof of nothing being
    // wrong — this fails if a regression in the discovery patterns above
    // ever made them stop matching entirely (every shape they cover is
    // exercised by real code in this app today).
    expect(sitesSeen).toBeGreaterThan(0);
  });

  it('a list with a direction-variable item never relies on the native marker, and lays that item out as a direction-aware flex container', () => {
    const violations: string[] = [];
    for (const site of sourceFiles().flatMap(listSites)) {
      if (site.autoLiTags.length === 0) continue;
      if (!disablesNativeMarker(site.tag)) {
        violations.push(`${site.file}:${site.line} — <ol>/<ul> relies on a native marker for an li whose direction can vary`);
      }
      for (const liTag of site.autoLiTags) {
        if (!isDirectionAwareContainer(liTag)) {
          violations.push(
            `${site.file}:${site.line} — a dir="auto" <li> isn't itself a flex/grid container, so its own content can't reorder with its direction`,
          );
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it("a label-first auto row's value stays bare, so the row still has a direction to resolve from", () => {
    const violations: string[] = [];
    let rowsSeen = 0;
    for (const file of sourceFiles()) {
      const src = stripComments(SOURCES[file]);
      for (const site of directionSites(file).filter(isGroup)) {
        if (!isLabelFirstAutoRow(file, site)) continue;
        rowsSeen += 1;
        const openAt = src.lastIndexOf('<', site.at);
        const body = elementBody(src, site.text, openAt);
        const bodyText = src.slice(body.start, body.end);
        const afterLabel = bodyText.replace(/^\s*<span[^>]*\sdir="ltr"[^>]*>[^<]*<\/span>/, '');
        if (/\sdir="(?:auto|ltr|rtl)"/.test(afterLabel)) {
          violations.push(
            `${file}:${site.line} — the value in a label-first row carries its own dir, leaving the row with nothing left to resolve from`,
          );
        }
      }
    }
    expect(violations).toEqual([]);
    // Same discipline as the instrument-name check above: a scanner that
    // silently matches nothing is not proof nothing needs checking.
    expect(rowsSeen).toBeGreaterThan(0);
  });

  // An OWNER-observed regression found ClassQuestions' <li dir="auto">
  // anchored on the wrong candidate: the title was left bare (leading the
  // hunt) while the question carried its own isolate — so an item whose
  // title and question differed in language put the ordinal on the
  // title's side while the question (the only field questionsForNextClass
  // actually guarantees is non-empty) resolved its own, different
  // direction and landed on the opposite edge, unattached from the
  // marker entirely. Matching-language seed data never exposed this: the
  // bug only shows when the two differ. Fixed by reversing which one is
  // bare — the question anchors the <li>, the title gets its own isolate
  // — and asserted directly here rather than trusting seed data again.
  it("the question anchors ClassQuestions' <li>, not the independently-authored title", () => {
    const file = 'components/ClassQuestions.tsx';
    const src = stripComments(SOURCES[file]);
    // The item's own <li>, not one of renderFreeText's bullet rows (which
    // now carry dir="auto" of their own and appear earlier in the file).
    const liSite = directionSites(file).find((s) => s.tagName === 'li' && s.text.includes('key={q.id}'));
    expect(liSite, 'ClassQuestions\' <li dir="auto"> site not found').toBeTruthy();
    const openAt = src.lastIndexOf('<', liSite!.at);
    const body = elementBody(src, liSite!.text, openAt);
    const bodyText = src.slice(body.start, body.end);
    const smallDivs = [...bodyText.matchAll(/<div className="small"[^>]*>/g)].map((m) => m[0]);
    expect(smallDivs.length, 'expected a title div and a question div').toBeGreaterThanOrEqual(2);
    const [titleTag, questionTag] = smallDivs;
    expect(titleTag, 'the title must carry its own dir="auto" isolate, out of the <li>\'s hunt').toMatch(
      /\sdir="auto"/,
    );
    expect(questionTag, "the question must stay bare so the <li> resolves from it").not.toMatch(/\sdir=/);
  });

  // An EIGHTH SEALED FINDING: Repertoire's PathwayCard forced a user-authored
  // pathway name left (the button's own textAlign:'left') with no
  // direction-resolving group anywhere above it, so a Persian pathway read
  // against the English edge while its own caption sat beside it. The two
  // halves are asserted together because either alone leaves the name where
  // it was: a group to resolve the direction FROM, and that same group
  // re-declaring the logical `textAlign: 'start'` below whatever pinned a
  // physical one. Discovered mechanically from the shapes the app actually
  // uses (a title class whose body renders an opaque data expression; an
  // alignment pinned inline OR through a module-level style constant), not
  // from a list of locations a reviewer happened to name.
  it('no forced left/right alignment overrides a data title\'s own resolved direction', () => {
    const violations: string[] = [];
    let titlesSeen = 0;
    for (const file of sourceFiles()) {
      const src = stripComments(SOURCES[file]);
      const consts = styleConstants(src);
      for (const title of dataTitleSites(file)) {
        // A title carrying its own dir is an isolate (fixed copy deliberately
        // pinned), judged by the isolate rules above, not by this one.
        if (/\sdir="(auto|ltr|rtl)"/.test(title.tag)) continue;
        const chain = [{ tag: title.tag, dir: null as string | null }, ...ancestorTags(src, title.at + 1)];
        const forcedAt = chain.findIndex((e) => forcedAlign(e.tag, consts) !== null);
        if (forcedAt < 0) continue; // nothing forces a physical edge on this title
        titlesSeen += 1;
        const where = `${file}:${title.line} [${classNameOf(title.tag).trim()}]`;
        // The group must sit strictly BELOW the forcing element (a smaller
        // index is nearer the title), resolve direction, and restore start.
        const group = chain.slice(0, forcedAt).find((e) => e.dir !== null);
        if (!group) {
          violations.push(`${where} — forced ${forcedAlign(chain[forcedAt].tag, consts)} with no dir group between`);
        } else if (group.dir !== 'auto') {
          violations.push(`${where} — the nearest group pins dir="${group.dir}" instead of resolving the title's own`);
        } else if (!declaresStart(group.tag, consts)) {
          violations.push(`${where} — its dir="auto" group never restores textAlign:'start', so the resolved direction never reaches the alignment`);
        }
      }
      // The same defect one level up, in a shape no title-class filter can
      // see: a group that resolves a direction and then pins a physical edge
      // ON ITSELF. Insights' per-instrument <th style={CELL} dir="auto"> was
      // exactly this — CELL pinning textAlign:'left' over the owner's own
      // (renameable, Farsi-capable) instrument name.
      for (const group of directionSites(file).filter(isGroup)) {
        const forced = forcedAlign(group.text, consts);
        if (forced) {
          violations.push(
            `${file}:${group.line} — a dir="auto" group pins textAlign:'${forced}', overriding the direction it just resolved`,
          );
        }
      }
    }
    expect(violations).toEqual([]);
    // Same discipline as the checks above: a scanner that silently matches
    // nothing is not proof that nothing needed checking.
    expect(titlesSeen).toBeGreaterThan(0);
  });

  // The same EIGHTH FINDING's second half: renderFreeText rendered every line
  // of a multi-line question/problem/observation bare, so one Farsi line
  // dragged every following English line RTL (and the reverse). Each line is
  // independently authored and resolves its OWN direction — except the FIRST,
  // which stays bare ON PURPOSE: it is the only strong text left for the
  // enclosing dir="auto" (the item's <li>, the Problem/Last-time value
  // wrapper) to resolve from, since the title is already isolated. Isolating
  // it too would leave the whole item with no resolution source and a silent
  // LTR fallback — the ninth finding, back again. Mutation-tested both ways:
  // making the first line resolve its own direction fails here, and so does
  // leaving the rest bare.
  it('every line after the anchor of a multi-line free-text field resolves its own direction', () => {
    const file = 'components/ClassQuestions.tsx';
    const src = stripComments(SOURCES[file]);
    const at = src.indexOf('function bullet(');
    expect(at, 'renderFreeText\'s per-line renderer not found').toBeGreaterThan(-1);
    const end = src.indexOf('\nfunction renderFreeText', at);
    const liTags = [...src.slice(at, end).matchAll(/<li\b[^>]*>/g)].map((m) => m[0]);
    expect(liTags.length, 'expected an anchor branch and an own-direction branch').toBe(2);
    const bare = liTags.filter((t) => !/\sdir=/.test(t));
    const own = liTags.filter((t) => /\sdir="auto"/.test(t));
    expect(bare.length, 'exactly one line — the anchor — stays bare').toBe(1);
    expect(own.length, 'every other line carries its own dir="auto"').toBe(1);
    // …and the branch that gets the isolate is the one chosen for lines
    // AFTER the first, never the first itself.
    expect(src.slice(at, end)).toMatch(/return own \? \(\s*<li key=\{key\} dir="auto"/);
    expect(src.slice(end)).toMatch(/bullet\(line, i, i > 0\)/);
  });

  // A LINE IS ONE ISOLATE. Inside a dir="auto" group a generated line that
  // embeds values — "Kind: before → after", "composer — yours: X · archive:
  // Y" — was a run of SIBLING isolates: label, value, arrow, value. Each one
  // resolved its own direction correctly, which is all the ledgers above
  // could see; but a Farsi title turns the group RTL, and an RTL paragraph
  // lays sibling isolates out right to left — the label at the far edge, the
  // arrow pointing at the OLD value. The order on screen is the browser's
  // (tests/setar-review-ui.browser.test.ts measures it); the SHAPE that
  // produces it is banned here, and a generated line is ONE inline dir="ltr"
  // isolate with each value nested inside it in its own dir="auto".
  //
  // What makes siblings a LINE rather than a list: generated copy cut into a
  // fragment that only reads joined to its neighbour — a dir="ltr"/"rtl"
  // isolate whose own text starts or ends with a space or a joiner (":", "→",
  // "—", "·"). A list of whole metadata pieces with its separators OUTSIDE
  // the isolates ("سه‌تار · composed piece · Technique") is not one: in an RTL
  // group its pieces run right to left, which is that group's reading order.
  // Only a group that CAN resolve RTL is judged — one with a bare data
  // expression (its title) to resolve from; a group whose every text carries
  // its own dir has nothing to find and is always LTR. Fragments and {…}
  // expressions are transparent (`{cond && <span dir="ltr">…</span>}` is as
  // much a sibling as any other); an isolate's own children are not judged,
  // because nesting values in one isolate is the required shape.
  it('a generated line inside a group is one ltr isolate with its values nested', () => {
    type Kid = { tag: string; at: number; dir: string | null };
    /** Direct child elements of a body [start, end): fragments and expressions are transparent. */
    const childrenOf = (src: string, start: number, end: number): Kid[] => {
      const out: Kid[] = [];
      let i = start;
      while (i < end) {
        if (src[i] === '<' && /[A-Za-z]/.test(src[i + 1] ?? '')) {
          const tag = enclosingTag(src, i);
          out.push({ tag, at: i, dir: /\sdir="(auto|ltr|rtl)"/.exec(tag)?.[1] ?? null });
          i = elementBody(src, tag, i).end;
          continue;
        }
        i += 1;
      }
      return out;
    };
    /** A bare data expression the group can resolve its direction from, outside every isolate. */
    const resolvesFromData = (src: string, start: number, end: number): boolean => {
      let i = start;
      while (i < end) {
        if (src[i] === '<' && /[A-Za-z]/.test(src[i + 1] ?? '')) {
          const tag = enclosingTag(src, i);
          i = /\sdir="/.test(tag) ? elementBody(src, tag, i).end : i + tag.length;
          continue;
        }
        if (src[i] === '{') {
          let depth = 1;
          let j = i + 1;
          while (j < end && depth > 0) {
            depth += src[j] === '{' ? 1 : src[j] === '}' ? -1 : 0;
            j += 1;
          }
          const expr = src.slice(i + 1, j - 1);
          if (expr.trim() && !/<[A-Za-z>]/.test(expr) && !/^\s*(['"`])[^'"`]*\1\s*$/.test(expr)) return true; // a stripped {/* comment */} is empty
          i += 1; // JSX inside: scan it in this same pass
          continue;
        }
        i += 1;
      }
      return false;
    };
    /** Generated copy cut to join a neighbour: JSX text (newline-bearing edges trimmed) starting or ending with a space or a joiner. */
    const isFragment = (src: string, kid: Kid) => {
      const body = elementBody(src, kid.tag, kid.at);
      const text = src
        .slice(body.start, body.end)
        .replace(/<\/[^>]*>$/, '')
        .replace(/\{[^{}]*\}/g, 'X')
        .replace(/^\s*\n\s*|\s*\n\s*$/g, '');
      return /^[\s:→←—–·]|[\s:→←—–·]$/.test(text);
    };
    const violations: string[] = [];
    let judged = 0;
    for (const file of sourceFiles()) {
      const src = stripComments(SOURCES[file]);
      const visit = (tag: string, openAt: number) => {
        const body = elementBody(src, tag, openAt);
        const kids = childrenOf(src, body.start, body.end);
        const directed = kids.filter((k) => k.dir !== null);
        if (directed.length >= 2 && directed.some((k) => k.dir !== 'auto' && isFragment(src, k))) {
          const line = src.slice(0, openAt).split('\n').length;
          violations.push(`${file}:${line} — one line made of ${directed.length} sibling isolates (${directed.map((k) => k.dir).join(', ')})`);
        }
        // A nested dir="auto" is a group of its own, judged from the outer
        // loop; an ltr/rtl isolate holds its values on purpose.
        for (const k of kids) if (k.dir === null) visit(k.tag, k.at);
      };
      for (const site of directionSites(file).filter(isGroup)) {
        const openAt = src.lastIndexOf('<', site.at);
        const body = elementBody(src, site.text, openAt);
        if (!resolvesFromData(src, body.start, body.end)) continue;
        judged += 1;
        visit(site.text, openAt);
      }
    }
    expect(violations).toEqual([]);
    expect(judged).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// The four structural families the UI refresh (2026-10-22) closed. Each is a
// SHAPE read from source, reported together, and each is proved by a seeded
// regression below; tests/ui-conformance.browser.test.ts measures the same
// surfaces on screen (ac-2). Supported shapes and reasoned exclusions:
//
//  1. DATA-TITLE ANCHORS. A title-class element rendering an opaque data
//     expression sits inside a dir="auto" group, and that group, when it is
//     a block, re-declares `textAlign: 'start'` (WebKit inherits a physical
//     alignment otherwise, so the resolved direction never reaches the edge),
//     or 'center' on a deliberately centred screen.
//     Excluded: a title inside an isolate (a pinned `dir`), judged by the
//     isolate rules; ui.tsx's EmptyState, whose `title` is a ReactNode its
//     callers compose (an owner value inside it carries its own dir="auto").
//  2. GENERATED WORDS WITH OWNER VALUES. (a) Inside a dir="auto" group,
//     generated words never sit bare beside an isolate ("due <span dir=ltr>",
//     "gusheh: <span dir=auto>"): in a group that resolves RTL they land on
//     the wrong side of it. They join ONE inline dir="ltr" isolate with the
//     values nested. (b) Inside a dir="ltr"/"rtl" isolate, an owner value
//     (a title, name, code, label, question, answer, observation or note) is
//     never fused bare into the generated words: it is nested in its own
//     dir="auto" element. Excluded: values in an attribute (aria-label,
//     title) and numbers, which carry no strong direction.
//  3. LABEL SEPARATORS. A dir="ltr"/"rtl" isolate's own text never begins or
//     ends with whitespace: a separator inside the isolate travels with it
//     to whichever edge the isolate lands on, so in an RTL row the gap is on
//     the far side and the label touches its value.
//  4. INSTRUMENT NAMES ACROSS FILES: the check above, now over every file —
//     <option> text is its only exclusion.
// ---------------------------------------------------------------------------

const DATA_TITLE_EXCLUSIONS: { file: string; snippet: string; why: string }[] = [
  {
    file: 'components/ui.tsx',
    snippet: '<div className="title-md" style={{ marginBottom: 4 }}>',
    why: "EmptyState's title is a ReactNode its callers compose; an owner value inside it carries its own dir=\"auto\"",
  },
];

/** Inline-level tags: text-align is a block concept they never take part in. */
const INLINE_TAGS = ['span', 'bdi', 'strong', 'em', 'b', 'i', 'small'];

function dataTitleAnchorViolations(): string[] {
  const out: string[] = [];
  for (const file of sourceFiles()) {
    const src = stripComments(SOURCES[file]);
    const consts = styleConstants(src);
    for (const title of dataTitleSites(file)) {
      if (/\sdir="/.test(title.tag)) continue;
      // Only owner text the title shows OUTSIDE its own isolates needs the
      // group: a name already in its own dir="auto" span resolves itself.
      const body = elementBody(src, title.tag, title.at);
      const exposed = bodyParts(src, body.start, body.end).some(
        (p) => (p.kind === 'expr' && OWNER_VALUE.test(codeOf(p.text))) || (p.kind === 'el' && p.dir === null && /\{[^}]*\}/.test(src.slice(p.at, elementBody(src, p.tag, p.at).end)) && OWNER_VALUE.test(codeOf(src.slice(p.at, elementBody(src, p.tag, p.at).end)))),
      );
      if (!exposed) continue;
      if (DATA_TITLE_EXCLUSIONS.some((e) => e.file === file && title.tag.includes(e.snippet))) continue;
      const where = `${file}:${title.line} [${classNameOf(title.tag).trim()}]`;
      const group = ancestorTags(src, title.at + 1).find((e) => e.dir !== null);
      if (!group) {
        out.push(`${where} — a data title with no dir="auto" group to anchor it`);
        continue;
      }
      if (group.dir !== 'auto') continue; // inside an isolate: the isolate rules judge it
      const tagName = (/^<\s*([A-Za-z][\w.]*)/.exec(group.tag)?.[1] ?? '').toLowerCase();
      // 'center' on a deliberately centred screen points at no edge, so it
      // cannot misalign an RTL run either.
      if (!INLINE_TAGS.includes(tagName) && !declaresStart(group.tag, consts) && !/textAlign\s*:\s*['"]center['"]/.test(styleTextOf(group.tag, consts))) {
        out.push(`${where} — its dir="auto" group never re-declares textAlign 'start'`);
      }
    }
  }
  return out;
}

/** Owner-authored text, by the property or binding it is read from. */
const OWNER_VALUE = /(?:^|[^\w$])(?:[\w$]+\.)*(?:title|name|code|label|question|answer|observation|nextAction|notes|intro|gusheh)\b(?!\s*\()/;

type Part = { kind: 'el'; tag: string; at: number; dir: string | null } | { kind: 'text'; text: string } | { kind: 'expr'; text: string; at: number };

/**
 * The direct children of a body, in source order: elements (with their dir),
 * literal text, and opaque expressions. An expression holding JSX is
 * TRANSPARENT — the elements inside it (`{cond && <span>…</span>}`, a list's
 * `.map(…)`) are children like any other — and a pure string literal
 * (`{' '}`, `{'due '}`) is text.
 */
function bodyParts(src: string, start: number, end: number): Part[] {
  const out: Part[] = [];
  let i = start;
  let text = '';
  const flush = () => {
    if (text) out.push({ kind: 'text', text });
    text = '';
  };
  while (i < end) {
    if (src[i] === '<' && /[A-Za-z]/.test(src[i + 1] ?? '')) {
      flush();
      const tag = enclosingTag(src, i);
      out.push({ kind: 'el', tag, at: i, dir: /\sdir="(auto|ltr|rtl)"/.exec(tag)?.[1] ?? null });
      i = elementBody(src, tag, i).end;
      continue;
    }
    if (src[i] === '<' && src[i + 1] === '/') break;
    if (src[i] === '{') {
      const close = matchingBraceClose(src, i);
      const expr = src.slice(i + 1, close);
      const literal = /^\s*(['"])([^'"]*)\1\s*$/.exec(expr);
      if (literal) {
        text += literal[2];
      } else if (/<[A-Za-z]/.test(expr)) {
        flush();
        for (let j = i + 1; j < close; j += 1) {
          if (src[j] === '<' && /[A-Za-z]/.test(src[j + 1] ?? '') && !/[\w$)\]]\s*$/.test(src.slice(Math.max(i + 1, j - 3), j))) {
            const tag = enclosingTag(src, j);
            out.push({ kind: 'el', tag, at: j, dir: /\sdir="(auto|ltr|rtl)"/.exec(tag)?.[1] ?? null });
            j = elementBody(src, tag, j).end - 1;
          }
        }
      } else {
        flush();
        out.push({ kind: 'expr', text: expr, at: i });
      }
      i = close + 1;
      continue;
    }
    text += src[i];
    i += 1;
  }
  flush();
  return out;
}

/** An expression's code with its string literals emptied (template substitutions kept). */
const codeOf = (expr: string) =>
  expr.replace(/'[^'\n]*'|"[^"\n]*"/g, "''").replace(/`(?:[^`$]|\$(?!\{))*`/g, '``');

const WORD = /[A-Za-z]{2,}/;

function generatedWordViolations(): string[] {
  const out: string[] = [];
  for (const file of sourceFiles()) {
    const src = stripComments(SOURCES[file]);
    // (a) bare generated words beside an isolate, inside a group.
    const visit = (tag: string, openAt: number) => {
      const body = elementBody(src, tag, openAt);
      const parts = bodyParts(src, body.start, body.end);
      parts.forEach((p, k) => {
        if (p.kind !== 'text' || !WORD.test(p.text)) return;
        const near = [parts[k - 1], parts[k + 1]].filter(Boolean);
        if (near.some((n) => n.kind === 'el' && n.dir !== null)) {
          out.push(`${file}:${src.slice(0, openAt).split('\n').length} — "${p.text.trim()}" sits bare beside an isolate in a dir="auto" group`);
        }
      });
      for (const p of parts) if (p.kind === 'el' && p.dir === null) visit(p.tag, p.at);
    };
    for (const site of directionSites(file).filter(isGroup)) visit(site.text, src.lastIndexOf('<', site.at));
    // (b) an owner value fused bare into an isolate's generated words.
    for (const site of isolateSites(file)) {
      const openAt = src.lastIndexOf('<', site.at);
      const body = elementBody(src, site.text, openAt);
      const parts = bodyParts(src, body.start, body.end);
      const words = parts.some((p) => (p.kind === 'text' && WORD.test(p.text)) || (p.kind === 'expr' && /(['"`])[^'"`]*[A-Za-z]{2,}[^'"`]*\1/.test(p.text)));
      for (const p of parts) {
        if (p.kind !== 'expr') continue;
        const fused = [...p.text.matchAll(/\$\{([^{}]*)\}/g)].some((m) => OWNER_VALUE.test(codeOf(m[1])));
        if (fused || (words && OWNER_VALUE.test(codeOf(p.text)))) {
          out.push(`${file}:${site.line} — an owner value ({${p.text.trim().slice(0, 50)}}) is fused into an isolate's generated words`);
        }
      }
    }
  }
  return out;
}

function labelSeparatorViolations(): string[] {
  const out: string[] = [];
  for (const file of sourceFiles()) {
    const src = stripComments(SOURCES[file]);
    for (const site of isolateSites(file)) {
      const openAt = src.lastIndexOf('<', site.at);
      const body = elementBody(src, site.text, openAt);
      const parts = bodyParts(src, body.start, body.end);
      const first = parts[0];
      const last = parts[parts.length - 1];
      const edge = (p: (typeof parts)[number] | undefined, re: RegExp) =>
        p?.kind === 'text' ? re.test(p.text.replace(/\n\s*/g, '')) && !/^\s*$/.test(p.text.replace(/\n\s*/g, '')) : false;
      if (edge(first, /^\s/) || edge(last, /\s$/)) {
        out.push(`${file}:${site.line} — a separator sits inside the isolate ${site.text.slice(0, 40)}…`);
      }
    }
  }
  return out;
}

function instrumentNameViolations(): { violations: string[]; sitesSeen: number } {
  const violations: string[] = [];
  let sitesSeen = 0;
  for (const file of sourceFiles()) {
    const src = stripComments(SOURCES[file]);
    const occurrences = instrumentNameOccurrences(file);
    sitesSeen += occurrences.length;
    for (const { at, end } of occurrences) {
      const line = src.slice(0, at).split('\n').length;
      if (isFusedIntoTemplate(src, at)) {
        violations.push(`${file}:${line} — an instrument name is fused into a template string before it renders`);
        continue;
      }
      const { ok, dir } = resolvesOwnDirection(src, at);
      if (!ok) {
        const found =
          dir === null
            ? 'no dir="" ancestor at all'
            : dir === 'auto'
              ? 'a dir="auto" ancestor whose resolution is already claimed by something preceding it'
              : `an ancestor forces dir="${dir}"`;
        violations.push(`${file}:${line} — "${src.slice(at, end)}" resolves its direction from ${found}`);
      }
    }
  }
  return { violations, sitesSeen };
}

/** Run `check` against the sources with ONE site reverted, then restore them. */
function seeded<T>(file: string, from: string, to: string, check: () => T): T {
  const original = SOURCES[file];
  expect(original.includes(from), `seed site not found in ${file}: ${from}`).toBe(true);
  SOURCES[file] = original.replace(from, to);
  try {
    return check();
  } finally {
    SOURCES[file] = original;
  }
}

describe('owner text and generated words', () => {
  it('owner text and generated words keep their own direction', () => {
    const report = {
      'data-title anchors': dataTitleAnchorViolations(),
      'generated words with owner values': generatedWordViolations(),
      'label separators': labelSeparatorViolations(),
      'instrument names': instrumentNameViolations().violations,
    };
    expect(report).toEqual({
      'data-title anchors': [],
      'generated words with owner values': [],
      'label separators': [],
      'instrument names': [],
    });
  });

  it('keeps every data-title exclusion real, so it cannot rot', () => {
    for (const e of DATA_TITLE_EXCLUSIONS) {
      expect(dataTitleSites(e.file).some((t) => t.tag.includes(e.snippet)), `${e.file}: ${e.snippet}`).toBe(true);
    }
  });

  it('each added shape fails when one fixed site is reverted', () => {
    const cases: [string, string, string, string, () => string[]][] = [
      ['data-title anchor', 'pages/StageDetail.tsx', '<div className="stack-sm" dir="auto" style={{ textAlign: \'start\' }}>\n            <h1', '<div className="stack-sm">\n            <h1', dataTitleAnchorViolations],
      ['generated word beside an isolate', 'pages/Today.tsx', '<span dir="ltr">due {relativeDay(r.dueDate, now)}</span>', 'due <span dir="ltr">{relativeDay(r.dueDate, now)}</span>', generatedWordViolations],
      ['owner value fused into an isolate', 'pages/Today.tsx', 'next: <span dir="auto">{recs.best.score.item.title}</span>', '{`next: ${recs.best.score.item.title}`}', generatedWordViolations],
      ['label separator', 'pages/ItemDetail.tsx', '<span dir="ltr">Study source:</span>{\' \'}', '<span dir="ltr">Study source: </span>', labelSeparatorViolations],
      ['instrument name', 'components/QuickAdd.tsx', '<span dir="auto">{i.name}</span>', '{i.name}', () => instrumentNameViolations().violations],
    ];
    for (const [shape, file, from, to, check] of cases) {
      const clean = check().length;
      expect(seeded(file, from, to, check).length, `${shape}: reverting ${file} is caught`).toBeGreaterThan(clean);
    }
  });
});
