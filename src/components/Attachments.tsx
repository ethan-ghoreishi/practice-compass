import { useEffect, useMemo, useRef, useState } from 'react';
import { attachmentPolicy, attachmentsOwnedBy, type AttachmentMeta, type AttachmentOwnerType } from '../domain';
import { useStore } from '../store/useStore';
import {
  addAttachment,
  attachmentObjectURL,
  formatBytes,
  removeAttachment,
} from '../store/attachments';
import { MusicIcon, PlusIcon, ReportIcon } from './icons';

/**
 * Adding files, shared by every picker. A file is said added only once its
 * record has landed (`addAttachment`); one the device refuses — and every file
 * picked after it — stays here for Try again, never silently dropped, and the
 * input is cleared at once so the same file can be picked again. What waits
 * belongs to the owner it was picked FOR: shown, and retried, only there —
 * never on whichever item or class this screen shows by the time of the tap.
 */
// eslint-disable-next-line react-refresh/only-export-components -- the one shared add-files lifecycle for both pickers
export function useAddFiles(ownerType: AttachmentOwnerType, ownerId: string) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ownerType: AttachmentOwnerType; ownerId: string; text: string } | null>(null);
  const [pending, setPending] = useState<{ ownerType: AttachmentOwnerType; ownerId: string; files: File[] } | null>(null);
  async function add(owner: { ownerType: AttachmentOwnerType; ownerId: string }, files: File[]) {
    const say = (text: string) => setNote({ ...owner, text });
    setBusy(true);
    setPending(null);
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const policy = attachmentPolicy(f.size, f.type || '');
        if (policy.level === 'block') {
          say(`“${f.name}” (${formatBytes(f.size)}) was not added: ${policy.message}`);
          continue;
        }
        try {
          await addAttachment(owner.ownerType, owner.ownerId, f);
        } catch (err) {
          // Said where it happened; a refused write stores nothing it can't name.
          setPending({ ...owner, files: files.slice(i) });
          say(`“${f.name}” was not added: ${err instanceof Error ? err.message : 'this device refused the write.'}`);
          return;
        }
        if (policy.level === 'warn') say(`“${f.name}” is ${formatBytes(f.size)}. ${policy.message}`);
      }
    } finally {
      setBusy(false);
    }
  }
  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length > 0) void add({ ownerType, ownerId }, files);
  }
  const here = (o: { ownerType: AttachmentOwnerType; ownerId: string } | null) => !!o && o.ownerType === ownerType && o.ownerId === ownerId;
  const unsaved = here(pending) ? pending!.files : [];
  return {
    busy,
    note: here(note) ? note!.text : null,
    setNote: (text: string | null) => setNote(text === null ? null : { ownerType, ownerId, text }),
    unsaved,
    onFiles,
    retry: () => here(pending) && void add(pending!, pending!.files),
  };
}

export function AddFilesNote({ note, unsaved, retry, dismiss }: { note: string | null; unsaved: File[]; retry: () => void; dismiss: () => void }) {
  if (!note) return null;
  return (
    <div className="card card-quiet small" role="status" style={{ color: 'var(--tone-warn)' }}>
      {note}{' '}
      {unsaved.length > 0 && (
        <button type="button" className="btn btn-sm" style={{ minHeight: 44 }} onClick={retry}>
          Try again
        </button>
      )}{' '}
      <button className="link tiny" style={{ background: 'none', border: 'none' }} onClick={dismiss}>
        OK
      </button>
    </div>
  );
}

/** File list + upload for anything that owns attachments (item or lesson). */
export default function Attachments({
  ownerType,
  ownerId,
  emptyHint,
}: {
  ownerType: AttachmentOwnerType;
  ownerId: string;
  emptyHint?: string;
}) {
  const all = useStore((s) => s.db.attachments);
  // ownerId alone can collide (an item and a lesson can share an id), so
  // ownership is only correct checked together with ownerType.
  const list = useMemo(
    () => attachmentsOwnedBy(all, ownerType, ownerId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [all, ownerType, ownerId],
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const { busy, note: sizeNote, setNote: setSizeNote, unsaved, onFiles, retry } = useAddFiles(ownerType, ownerId);

  return (
    <section className="stack-sm">
      <div className="row between">
        <div className="section-label">Files</div>
        <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
          <PlusIcon /> {busy ? 'Adding…' : 'Add file'}
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,image/*,audio/*"
        multiple
        hidden
        onChange={onFiles}
      />
      <AddFilesNote note={sizeNote} unsaved={unsaved} retry={retry} dismiss={() => setSizeNote(null)} />
      {list.length === 0 ? (
        <div className="card card-quiet small dim">
          {emptyHint ??
            "Attach the PDFs, photos or scores for this item — your teacher's hand-outs, a page from the radif, a recording. They're stored on your device."}
        </div>
      ) : (
        <div className="stack-sm">
          {list.map((a) => (
            <AttachmentRow key={a.id} att={a} onRefused={setSizeNote} />
          ))}
        </div>
      )}
    </section>
  );
}

function AttachmentRow({ att, onRefused }: { att: AttachmentMeta; onRefused: (note: string) => void }) {
  const [thumb, setThumb] = useState<string | null>(null);

  useEffect(() => {
    if (att.kind !== 'image') return;
    let alive = true;
    let url: string | null = null;
    attachmentObjectURL(att.id).then((u) => {
      if (alive && u) {
        url = u;
        setThumb(u);
      } else if (u) {
        URL.revokeObjectURL(u);
      }
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [att.id, att.kind]);

  async function open() {
    const u = await attachmentObjectURL(att.id);
    if (u) {
      window.open(u, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(u), 60_000);
    }
  }

  return (
    <div className="card row" style={{ gap: 12 }}>
      {att.kind === 'image' && thumb ? (
        <img
          src={thumb}
          alt={att.name}
          style={{ width: 46, height: 46, objectFit: 'cover', borderRadius: 8, flex: 'none' }}
        />
      ) : (
        <div className="stage-badge" style={{ background: 'var(--surface-2)', color: 'var(--text-dim)' }}>
          {att.kind === 'audio' ? <MusicIcon width={18} height={18} /> : <ReportIcon width={18} height={18} />}
        </div>
      )}
      <button
        className="grow"
        dir="auto"
        style={{ background: 'none', border: 'none', textAlign: 'start', cursor: 'pointer', color: 'inherit', minWidth: 0 }}
        onClick={open}
      >
        <div className="truncate">{att.name}</div>
        {/* Generated English metadata, never user text — its own dir="ltr"
            isolate keeps it from inheriting a Farsi file name's RTL base.
            Inline (span), not dir="ltr" on this block: the button's own
            text-align:start would otherwise resolve LEFT for this div
            specifically, splitting it from a right-aligned Farsi name. */}
        <div className="tiny faint">
          <span dir="ltr">
            {att.kind} · {formatBytes(att.size)}
          </span>
        </div>
      </button>
      <button className="btn btn-sm" onClick={open}>
        Open
      </button>
      <button
        className="btn btn-ghost btn-sm btn-danger"
        aria-label={`Remove ${att.name}`}
        onClick={() => {
          // The record goes first; a write this device refuses keeps the file's bytes, and says so.
          if (confirm(`Remove "${att.name}"?`))
            removeAttachment(att.id).catch((err) =>
              onRefused(`“${att.name}” was not removed on this device — its file is kept. ${err instanceof Error ? err.message : ''}`.trim()),
            );
        }}
      >
        Remove
      </button>
    </div>
  );
}
