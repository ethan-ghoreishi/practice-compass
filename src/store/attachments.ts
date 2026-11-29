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
  useStore.getState().addAttachmentMeta(meta);
  return meta;
}

/**
 * The record goes first and the bytes only once that has LANDED: deleting the
 * bytes first left a failed write describing a file this device no longer had.
 * Rejects when the record could not be written; the bytes are then kept.
 */
export async function removeAttachment(id: string): Promise<void> {
  useStore.getState().removeAttachmentMeta(id);
  await storageSettled();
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
