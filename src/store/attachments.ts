import {
  attachmentPolicy,
  newId,
  nowISO,
  type AttachmentKind,
  type AttachmentMeta,
  type AttachmentOwnerType,
} from '../domain';
import { deleteBlob, getBlob, putBlob, storageSettled } from './idb';
import { useStore } from './useStore';

// ---------------------------------------------------------------------------
// Attachment API. Blobs live in IndexedDB (src/store/idb.ts); lightweight
// metadata lives in the reactive store. An attachment belongs to a practice
// item OR a lesson (ownerType + ownerId).
// ---------------------------------------------------------------------------

export function kindForMime(mime: string): AttachmentKind {
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  return 'other';
}

export async function addAttachment(
  ownerType: AttachmentOwnerType,
  ownerId: string,
  file: File,
): Promise<AttachmentMeta> {
  const policy = attachmentPolicy(file.size, file.type || '');
  if (policy.level === 'block') throw new Error(policy.message);
  const id = newId();
  await putBlob(id, ownerId, file);
  const meta: AttachmentMeta = {
    id,
    ownerType,
    ownerId,
    name: file.name || 'file',
    mime: file.type || 'application/octet-stream',
    size: file.size,
    kind: kindForMime(file.type || ''),
    createdAt: nowISO(),
  };
  // The owner can be deleted while the bytes are written: then there is nothing to attach to.
  if (!useStore.getState().addAttachmentMeta(meta)) {
    throw new Error(`the ${ownerType === 'lesson' ? 'class' : 'practice item'} it was added to is gone, so it was not attached.`);
  }
  // Resolves only once the RECORD has landed too: bytes stored beside a record
  // the device refused are no attachment. A refusal takes the record back out
  // of memory (the bytes stay, unreferenced and harmless) and rejects, so no
  // picker ever says a file was added that reopening would not show.
  try {
    await storageSettled();
  } catch (err) {
    useStore.getState().removeAttachmentMeta(id);
    throw err;
  }
  return meta;
}

/**
 * The record goes first and the bytes only once that has LANDED: deleting the
 * bytes first left a failed write describing a file this device no longer had.
 * Rejects when the record could not be written; the bytes are then kept, and
 * so is the record on screen — it is still what storage holds.
 */
export async function removeAttachment(id: string): Promise<void> {
  const meta = useStore.getState().db.attachments.find((a) => a.id === id);
  useStore.getState().removeAttachmentMeta(id);
  try {
    await storageSettled();
  } catch (err) {
    if (meta) useStore.getState().addAttachmentMeta(meta);
    throw err;
  }
  await deleteBlob(id);
}

/** Object URL for viewing/downloading; caller must revoke it when done. */
export async function attachmentObjectURL(id: string): Promise<string | null> {
  const blob = await getBlob(id);
  return blob ? URL.createObjectURL(blob) : null;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
