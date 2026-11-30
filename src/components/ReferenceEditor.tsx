import { useMemo, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { storageSettled } from '../store/idb';
import { getNasBaseUrl } from '../store/backup';
import {
  archiveRootUrl,
  classFileChoices,
  displayReferencePath,
  newReferenceRefusal,
  normalizeBaseUrl,
  relativizeReference,
  resolveRecording,
  type ID,
  type ISODate,
  type LessonFileKind,
} from '../domain';
import { Field } from './ui';

// ---------------------------------------------------------------------------
// A DIRECT reference on a practice item: a link the owner types or pastes, or
// ONE file chosen from a class of this instrument.
//
// Useful material does not always come out of a class, and hanging it on an
// artificial lesson to make it visible is the kind of structure this app keeps
// refusing to invent. This attaches it to the piece itself — the same
// reference SHAPE and the same resolver as a lesson's own references and the
// archive's, so there is one way a file is named and one way it is opened. A
// chosen class file is pinned the same way: a path, never a copy, never piece
// membership in that class and never a sibling's.
//
// The bytes stay where they are. This is a path, never an upload, never an
// attachment blob, never anything that reaches sync or a backup payload.
// ---------------------------------------------------------------------------

const KINDS: LessonFileKind[] = ['video', 'pdf', 'doc', 'audio'];

/** The one durable operation a status line speaks for — the item and the very reference it made or removed, never "whatever is in memory now". */
type Op = { kind: 'add' | 'remove'; itemId: ID; refId: ID; title: string; editorRevision?: number; panel?: 'link' | 'class' };
type Save = { state: 'saving' | 'saved' | 'failed' | 'gone'; op: Op };

export default function ReferenceEditor({ itemId }: { itemId: string }) {
  const db = useStore((s) => s.db);
  const item = db.items.find((i) => i.id === itemId);
  const addItemReference = useStore((s) => s.addItemReference);
  const removeItemReference = useStore((s) => s.removeItemReference);
  const persistAgain = useStore((s) => s.persistAgain);
  const [open, setOpen] = useState<'link' | 'class' | null>(null);
  const [title, setTitle] = useState('');
  const [path, setPath] = useState('');
  const [kind, setKind] = useState<LessonFileKind>('pdf');
  const [lessonId, setLessonId] = useState('');
  const [refusal, setRefusal] = useState<string | null>(null);
  const [save, setSave] = useState<Save | null>(null);
  // The words on screen NOW, read when a write lands — never a closure's copy.
  const editorRevision = useRef(0);
  const saveSeq = useRef(0);
  const linkOpener = useRef<HTMLButtonElement>(null);
  const classOpener = useRef<HTMLButtonElement>(null);
  const groups = useMemo(() => (open === 'class' ? classFileChoices(db, itemId) : []), [db, itemId, open]);

  if (!item) return null;
  const base = getNasBaseUrl();
  const root = archiveRootUrl(base);
  // A pasted URL under this device's base is stored as the path beneath it, so
  // the reference survives a base change and works on the other device too.
  const stored = relativizeReference(base, path);
  const typedRefusal = stored.trim() ? newReferenceRefusal(stored) : null;
  const resolution = stored.trim() && !typedRefusal ? resolveRecording(base, { path: stored }) : null;
  const refs = item.references ?? [];
  const group = groups.find((g) => g.lessonId === lessonId) ?? groups[0];

  const setDraft = (next: { title?: string; path?: string }) => {
    editorRevision.current++;
    if (next.title !== undefined) setTitle(next.title);
    if (next.path !== undefined) setPath(next.path);
  };

  function show(panel: 'link' | 'class') {
    editorRevision.current++;
    setOpen(panel);
    setRefusal(null);
  }

  /** Close one panel — and only if it is still the one open: a later choice is never undone by an earlier landing. */
  function close(to: 'link' | 'class') {
    editorRevision.current++;
    setOpen((o) => (o === to ? null : o));
    setRefusal(null);
    requestAnimationFrame(() => (to === 'link' ? linkOpener : classOpener).current?.focus());
  }

  /**
   * "Saved" only once THIS operation's write lands, and only the latest save
   * speaks; a refused write keeps what was typed or chosen. A typed link
   * clears only while the field still holds the words that were saved.
   */
  function acknowledge(op: Op) {
    const mine = ++saveSeq.current;
    setSave({ state: 'saving', op });
    void storageSettled().then(
      () => {
        if (mine !== saveSeq.current) return;
        setSave(op.kind === 'remove' ? null : { state: 'saved', op });
        if (op.kind === 'add' && op.panel && op.editorRevision === editorRevision.current) {
          if (op.panel === 'link') setDraft({ title: '', path: '' });
          close(op.panel);
        }
      },
      () => {
        if (mine === saveSeq.current) setSave({ state: 'failed', op });
      },
    );
  }

  /** Try again writes the failed operation only while THAT reference still stands as it left it — never whatever memory holds now. */
  function retry(op: Op) {
    const now = useStore.getState().db.items.find((i) => i.id === op.itemId);
    const present = !!now && (now.references ?? []).some((r) => r.id === op.refId);
    if (!now || present !== (op.kind === 'add')) return setSave({ state: 'gone', op });
    persistAgain();
    acknowledge(op);
  }

  function addLink() {
    const out = addItemReference(itemId, { title, path: stored, kind });
    if ('refusal' in out) return setRefusal(out.refusal);
    setRefusal(null);
    acknowledge({ kind: 'add', itemId, refId: out.id, title: displayReferencePath(title.trim() || stored), panel: 'link', editorRevision: editorRevision.current });
  }

  /** A file chosen from ONE class: the reference records that class, so it is never read as another holding the same file. */
  function choose(file: { title: string; path: string; kind: LessonFileKind }, lesson: { lessonId: ID; date: ISODate }) {
    const out = addItemReference(itemId, { title: file.title, path: file.path, kind: file.kind, date: lesson.date, lessonId: lesson.lessonId });
    if ('refusal' in out) return setRefusal(out.refusal);
    setRefusal(null);
    acknowledge({ kind: 'add', itemId, refId: out.id, title: file.title, panel: 'class', editorRevision: editorRevision.current });
  }

  return (
    <section className="stack-sm" aria-label="Add material">
      {refs.length > 0 && (
        <ul className="stack-sm" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {/* Direction on the ROW, not on the title — and the row is a flex
              container, so its own resolved direction decides which side the
              Remove action sits on. */}
          {refs.map((r) => (
            <li key={r.id} className="row between" dir="auto" style={{ gap: 8, textAlign: 'start' }}>
              <span className="grow truncate">{displayReferencePath(r.title)}</span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ minHeight: 44 }}
                aria-label={`Remove the link ${displayReferencePath(r.title)}`}
                onClick={() => {
                  removeItemReference(itemId, r.id);
                  acknowledge({ kind: 'remove', itemId, refId: r.id, title: displayReferencePath(r.title) });
                }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button
          ref={linkOpener}
          type="button"
          className="btn btn-sm"
          style={{ minHeight: 44 }}
          aria-expanded={open === 'link'}
          onClick={() => (open === 'link' ? close('link') : show('link'))}
        >
          {open === 'link' ? 'Close' : 'Add a link'}
        </button>
        <button
          ref={classOpener}
          type="button"
          className="btn btn-sm"
          style={{ minHeight: 44 }}
          aria-expanded={open === 'class'}
          onClick={() => (open === 'class' ? close('class') : show('class'))}
        >
          {open === 'class' ? 'Close' : 'Choose a class file'}
        </button>
      </div>

      {save && (
        <div className="tiny" role="status" style={{ color: save.state === 'failed' ? 'var(--tone-alert)' : undefined }}>
          {save.state === 'failed' ? (
            <>
              <span dir="ltr">
                Not saved on this device yet — “<span dir="auto">{save.op.title}</span>” is held here.
              </span>{' '}
              <button type="button" className="btn btn-sm" onClick={() => retry(save.op)}>
                Try again
              </button>
            </>
          ) : save.state === 'gone' ? (
            <span dir="ltr">
              “<span dir="auto">{save.op.title}</span>” is no longer waiting here — nothing was written for it.
            </span>
          ) : (
            <span className="faint" dir="ltr">
              {save.state === 'saved' ? 'Saved.' : 'Saving…'}
            </span>
          )}
        </div>
      )}

      {refusal && (
        <div className="tiny" role="alert" style={{ color: 'var(--tone-alert)' }}>
          <span dir="ltr">{refusal}</span>
        </div>
      )}

      {open === 'link' && (
        <div className="stack-sm">
          <Field label="What is it?" hint="A name you will recognise later.">
            <input className="input" dir="auto" aria-label="What is it?" autoFocus value={title} onChange={(e) => setDraft({ title: e.target.value })} />
          </Field>
          <Field
            label="Path or link"
            hint="Paste a link from the archive, or type the path under your media base. The bytes stay where they are."
          >
            <input
              className="input"
              aria-label="Path or link"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={path}
              onChange={(e) => {
                setDraft({ path: e.target.value });
                setRefusal(null);
              }}
            />
          </Field>
          <label className="tiny" style={{ textAlign: 'start' }}>
            <span dir="ltr">Kind</span>
            <select className="input" value={kind} onChange={(e) => { editorRevision.current++; setKind(e.target.value as LessonFileKind); }}>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          {(typedRefusal || resolution) && (
            <div className="tiny faint" style={{ textAlign: 'start' }}>
              <span dir="ltr">
                {typedRefusal
                  ? typedRefusal
                  : resolution!.status === 'ok'
                    ? `Stored as “${displayReferencePath(stored)}” and opened from this device’s media base.`
                    : resolution!.status === 'no-base'
                      ? 'Saved as a path; set a media base URL in Settings to open it. Practice works without it.'
                      : 'That media base is not a usable web address — the link is kept and opens once Settings has a working one.'}
              </span>
            </div>
          )}
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn btn-sm btn-primary" style={{ minHeight: 44 }} onClick={addLink} disabled={!stored.trim() || !!typedRefusal}>
              Add link
            </button>
            {root && normalizeBaseUrl(base) && (
              <a className="btn btn-sm" href={root} target="_blank" rel="noreferrer">
                Open archive root
              </a>
            )}
          </div>
        </div>
      )}

      {open === 'class' &&
        (groups.length === 0 ? (
          <p className="tiny faint" style={{ margin: 0 }}>
            <span dir="ltr">No class of this instrument holds a file yet.</span>
          </p>
        ) : (
          <div className="stack-sm">
            <label className="tiny" style={{ textAlign: 'start' }}>
              <span dir="ltr">Class</span>
              <select className="input" autoFocus value={group?.lessonId ?? ''} onChange={(e) => { editorRevision.current++; setLessonId(e.target.value); }}>
                {groups.map((g) => (
                  <option key={g.lessonId} value={g.lessonId}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
            {group && (
              <ul className="stack-sm" role="list" aria-label={`Files in ${group.label}`} style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {group.files.map((f) => (
                  <li key={f.key} className="row between" style={{ gap: 8 }}>
                    <div className="grow" dir="auto" style={{ minWidth: 0, textAlign: 'start' }}>
                      <div className="truncate">{f.title}</div>
                      <div className="tiny faint">
                        <span dir="ltr">
                          {f.kind} · {f.role}
                          {f.wholeClass ? ' · whole class' : ''}
                          {f.pinned ? ' · already in this item’s material' : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ minHeight: 44, flex: 'none' }}
                      disabled={f.pinned}
                      aria-label={`Use ${f.title} from ${group.label}`}
                      onClick={() => choose(f, group)}
                    >
                      Use
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
    </section>
  );
}
