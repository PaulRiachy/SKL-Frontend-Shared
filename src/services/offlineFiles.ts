// "Save offline" for materials and library books (ARCHITECTURE §offline, spec #27). The signed link is fetched
// right before the download (api/files `getFileUrl`), the file goes to DocumentDir/materials/, and the
// fileId → path entry goes into store/offlineIndex. Mock files are data URIs: written straight from base64.
// Detox: the `stubDownload` launch arg skips the network and blob-util and saves a fake entry (dev/launchArgs).
// Download state (progress, error) is in memory and subscribable: `useOfflineFile(fileId)`.
import { useSyncExternalStore } from 'react';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { getFileUrl } from '../api/files';
import { appliedLaunchArgs } from '../dev/launchArgs';
import { offlineIndex, type OfflineEntry } from '../store/offlineIndex';

export type OfflineStatus = 'idle' | 'downloading' | 'saved' | 'error';

export interface OfflineFileState {
  status: OfflineStatus;
  /** 0–1 while downloading. */
  progress: number;
  entry?: OfflineEntry;
}

const EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'video/mp4': 'mp4',
};

const running = new Map<string, { progress: number }>();
const failed = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

function emit(): void {
  version += 1;
  for (const l of [...listeners]) {
    l();
  }
}

offlineIndex.subscribe(emit);

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function offlineFileState(fileId: string): OfflineFileState {
  const job = running.get(fileId);
  if (job) {
    return { status: 'downloading', progress: job.progress };
  }
  const entry = offlineIndex.get(fileId);
  if (entry) {
    return { status: 'saved', progress: 1, entry };
  }
  return { status: failed.has(fileId) ? 'error' : 'idle', progress: 0 };
}

/** The saved copy as a `file://` URI, or undefined. */
export function offlineUri(fileId: string): string | undefined {
  const entry = offlineIndex.get(fileId);
  return entry ? `file://${entry.path}` : undefined;
}

const dir = () => `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/materials`;

/** Downloads `fileId` for offline use. Resolves with the entry; rejects (and marks the row) on failure. */
export async function saveOffline(fileId: string): Promise<OfflineEntry> {
  const existing = offlineIndex.get(fileId);
  if (existing) {
    return existing;
  }
  if (running.has(fileId)) {
    throw new Error('ALREADY_DOWNLOADING');
  }
  running.set(fileId, { progress: 0 });
  failed.delete(fileId);
  emit();
  try {
    const entry = appliedLaunchArgs().stubDownload ? await stubSave(fileId) : await download(fileId);
    running.delete(fileId);
    offlineIndex.set(fileId, entry); // emits
    return entry;
  } catch (e) {
    running.delete(fileId);
    failed.add(fileId);
    emit();
    throw e;
  }
}

async function stubSave(fileId: string): Promise<OfflineEntry> {
  const link = await getFileUrl(fileId);
  return {
    path: `/stub/materials/${fileId}`,
    name: link.name,
    contentType: link.contentType,
    sizeBytes: link.sizeBytes,
    savedAt: new Date().toISOString(),
  };
}

async function download(fileId: string): Promise<OfflineEntry> {
  const link = await getFileUrl(fileId);
  const folder = dir();
  if (!(await ReactNativeBlobUtil.fs.exists(folder))) {
    await ReactNativeBlobUtil.fs.mkdir(folder);
  }
  const path = `${folder}/${fileId}.${EXTENSIONS[link.contentType] ?? 'bin'}`;
  const dataUri = /^data:[^;]+;base64,(.*)$/s.exec(link.url);
  if (dataUri) {
    await ReactNativeBlobUtil.fs.writeFile(path, dataUri[1], 'base64');
  } else {
    const res = await ReactNativeBlobUtil.config({ path })
      .fetch('GET', link.url)
      .progress({ interval: 250 }, (received, total) => {
        const job = running.get(fileId);
        if (job && Number(total) > 0) {
          job.progress = Math.min(1, Number(received) / Number(total));
          emit();
        }
      });
    const status = res.info().status;
    if (status < 200 || status >= 300) {
      await ReactNativeBlobUtil.fs.unlink(path).catch(() => undefined);
      throw new Error(`DOWNLOAD_FAILED_${status}`);
    }
  }
  return {
    path,
    name: link.name,
    contentType: link.contentType,
    sizeBytes: link.sizeBytes,
    savedAt: new Date().toISOString(),
  };
}

/** Removes one saved copy (file + index entry). */
export async function removeOffline(fileId: string): Promise<void> {
  const entry = offlineIndex.get(fileId);
  offlineIndex.remove(fileId);
  if (entry && !appliedLaunchArgs().stubDownload) {
    await ReactNativeBlobUtil.fs.unlink(entry.path).catch(() => undefined);
  }
}

/** Logout: delete every saved file. The index itself goes with `skl.user`. */
export async function deleteAllOffline(): Promise<void> {
  running.clear();
  failed.clear();
  offlineIndex.clear();
  if (!appliedLaunchArgs().stubDownload) {
    await ReactNativeBlobUtil.fs.unlink(dir()).catch(() => undefined);
  }
}

/** Live state of one file's offline copy. */
export function useOfflineFile(fileId: string | undefined): OfflineFileState {
  useSyncExternalStore(subscribe, () => version);
  return fileId ? offlineFileState(fileId) : { status: 'idle', progress: 0 };
}

/** Tests: forget in-memory jobs. */
export function resetOfflineFilesForTests(): void {
  running.clear();
  failed.clear();
  emit();
}
