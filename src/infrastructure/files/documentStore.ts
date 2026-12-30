import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import type { DocumentKind, MedicalDocument } from '@/src/domain/types';
import { documentsRepo } from '@/src/infrastructure/db/repositories';
import { newId } from '@/src/infrastructure/db/database';

export type PickedAsset = { uri: string; name: string; mimeType?: string | null; size?: number | null };

export function kindFor(mimeType: string | null | undefined, name: string): DocumentKind {
  const mime = (mimeType ?? '').toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) return 'pdf';
  return 'other';
}

function documentsDir(): Directory {
  const dir = new Directory(Paths.document, 'files', 'documents');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

function extensionOf(name: string, mimeType: string | null | undefined): string {
  const fromName = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  if (fromName) return fromName;
  const mime = (mimeType ?? '').toLowerCase();
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'application/pdf') return 'pdf';
  return 'bin';
}

/**
 * Copies a picked file into the app's private documents folder and records it.
 * On web the file stays where the picker left it (blob URL); nothing is uploaded anywhere.
 */
export async function storePickedDocument(asset: PickedAsset): Promise<MedicalDocument> {
  const id = newId();
  const kind = kindFor(asset.mimeType, asset.name);
  let uri = asset.uri;
  let size = asset.size ?? null;
  if (Platform.OS !== 'web') {
    const picked = new File(asset.uri);
    const target = new File(documentsDir(), `${id}.${extensionOf(asset.name, asset.mimeType)}`);
    await picked.copy(target);
    uri = target.uri;
    size = target.size ?? size;
    deleteCachedFile(asset.uri); // the picker leaves a second copy in the cache
  }
  return documentsRepo.insert({ id, name: asset.name, mimeType: asset.mimeType ?? 'application/octet-stream', uri, size, kind });
}

export async function deleteStoredDocument(doc: MedicalDocument): Promise<void> {
  if (Platform.OS !== 'web') {
    try {
      const file = new File(doc.uri);
      if (file.exists) file.delete();
    } catch {
      // Already gone; the row is what matters.
    }
  }
  await documentsRepo.remove(doc.id);
}

/** Deletes a temporary file, only if it lives in this app's cache. Never touches the user's originals. */
export function deleteCachedFile(uri: string): void {
  if (Platform.OS === 'web') return;
  try {
    const full = uri.startsWith('file://') ? uri : `file://${uri}`;
    if (!full.startsWith(Paths.cache.uri)) return;
    const file = new File(full);
    if (file.exists) file.delete();
  } catch {
    // Best effort; the system also clears the cache.
  }
}

/** Wipes every stored attachment file and the app cache. Called from "Borrar datos locales". */
export function deleteAllStoredFiles(): void {
  if (Platform.OS === 'web') return;
  try {
    const dir = new Directory(Paths.document, 'files');
    if (dir.exists) dir.delete();
  } finally {
    for (const entry of Paths.cache.list()) {
      try {
        entry.delete();
      } catch {
        // In use by the system.
      }
    }
  }
}
