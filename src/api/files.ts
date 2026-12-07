// One file pipeline (spec §1.1, §6g; ARCHITECTURE §10).
// - Upload: POST /files (multipart + purpose) → fileId, then the feature request references it.
// - Download: GET /files/{fileId} → a signed link (10 min, video 2 h). Asked again when it expires.
// Photo compression (~2 MB) and upload progress come with the first upload screen (C16).
import { api } from './client';
import { endpoints } from './endpoints';
import { AppError } from './errors';
import { qk } from './queryKeys';
import { raceAbort } from './session';
import type { FileLink, FilePurpose, UploadFileResponse } from './types/files';
import { currentNow } from '../hooks/useNow';

const MB = 1024 * 1024;

export const UPLOAD_LIMIT_BYTES = 10 * MB;
export const VIDEO_MATERIAL_LIMIT_BYTES = 200 * MB;
export const UPLOAD_TIMEOUT_MS = 5 * 60_000;
/** Ask for a new link when less than this is left. */
export const LINK_REFRESH_MARGIN_MS = 60_000;

/** jpg, png, pdf, mp4. No PowerPoint: slides are uploaded as PDF. */
export const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'application/pdf', 'video/mp4'] as const;

export interface LocalFile {
  /** file:// or content:// URI from a picker or the camera. */
  uri: string;
  name: string;
  /** MIME type. */
  type: string;
  /** Size if the picker reports it. Checked on the phone; the server checks again (413). */
  sizeBytes?: number;
}

const BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
};

/**
 * Pickers disagree on MIME types: some Android pickers say `image/jpg`, some give none or
 * `application/octet-stream`. Normalise, and fall back to the file extension.
 */
export function normalizeMimeType(file: Pick<LocalFile, 'name' | 'type'>): string {
  const type = (file.type || '').toLowerCase().trim();
  if (type === 'image/jpg' || type === 'image/pjpeg') {
    return 'image/jpeg';
  }
  if (type && type !== 'application/octet-stream') {
    return type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return BY_EXTENSION[ext] ?? type;
}

/** Returns the error the server would give (415 / 413), so the user learns before uploading. */
export function validateUpload(file: LocalFile, purpose: FilePurpose): AppError | null {
  const type = normalizeMimeType(file);
  if (!(ALLOWED_UPLOAD_TYPES as readonly string[]).includes(type)) {
    return new AppError({ kind: 'validation', status: 415, code: 'FILE_TYPE_NOT_ALLOWED' });
  }
  const isVideo = type === 'video/mp4';
  if (isVideo && purpose !== 'material') {
    return new AppError({ kind: 'validation', status: 415, code: 'FILE_TYPE_NOT_ALLOWED' });
  }
  const limit = isVideo ? VIDEO_MATERIAL_LIMIT_BYTES : UPLOAD_LIMIT_BYTES;
  if (file.sizeBytes !== undefined && file.sizeBytes > limit) {
    return new AppError({ kind: 'validation', status: 413, code: 'FILE_TOO_LARGE' });
  }
  return null;
}

export async function uploadFile(
  file: LocalFile,
  purpose: FilePurpose,
  opts: { signal?: AbortSignal } = {},
): Promise<UploadFileResponse> {
  const invalid = validateUpload(file, purpose);
  if (invalid) {
    throw invalid;
  }
  const form = new FormData();
  // React Native's FormData takes a { uri, name, type } descriptor for a local file.
  form.append('file', { uri: file.uri, name: file.name, type: normalizeMimeType(file) } as unknown as Blob);
  form.append('purpose', purpose);
  return api.call(endpoints.files.upload, { body: form, timeoutMs: UPLOAD_TIMEOUT_MS, signal: opts.signal });
}

// ---- signed links -------------------------------------------------------------------------------

const links = new Map<string, FileLink>();
const pending = new Map<string, Promise<FileLink>>();

/** Milliseconds this link can still be used safely (expiry minus the margin). */
export function linkLifeMs(link: Pick<FileLink, 'expiresAt'>, now: Date = currentNow()): number {
  return Date.parse(link.expiresAt) - LINK_REFRESH_MARGIN_MS - now.getTime();
}

export function isLinkFresh(link: Pick<FileLink, 'expiresAt'>, now: Date = currentNow()): boolean {
  return linkLifeMs(link, now) > 0;
}

/**
 * A usable signed link for `fileId`: cached while fresh, asked again when it is about to expire or
 * with `force` (e.g. after the viewer gets a 403 from the storage URL). Concurrent calls share a request.
 */
export async function getFileUrl(
  fileId: string,
  opts: { force?: boolean; signal?: AbortSignal } = {},
): Promise<FileLink> {
  const hit = links.get(fileId);
  if (!opts.force && hit && isLinkFresh(hit)) {
    return hit;
  }
  const inFlight = pending.get(fileId);
  if (inFlight && !opts.force) {
    return raceAbort(inFlight, opts.signal);
  }
  // Shared request: no caller signal, so one viewer closing doesn't fail the others.
  const p = api
    .call(endpoints.files.get, { path: { fileId } })
    .then(link => {
      links.set(fileId, link);
      return link;
    })
    .finally(() => {
      if (pending.get(fileId) === p) {
        pending.delete(fileId);
      }
    });
  pending.set(fileId, p);
  return raceAbort(p, opts.signal);
}

/** Logout (C08) clears the links. */
export function clearFileUrlCache(): void {
  links.clear();
  pending.clear();
}

/** For viewers: `useQuery(fileUrlQueryOptions(fileId))`. Goes stale when the link nears expiry. */
export function fileUrlQueryOptions(fileId: string) {
  return {
    queryKey: qk.files.url(fileId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getFileUrl(fileId, { signal }),
    staleTime: (query: { state: { data?: FileLink } }) => {
      const data = query.state.data;
      return data ? Math.max(0, linkLifeMs(data)) : 0;
    },
  };
}
