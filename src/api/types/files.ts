// §6g Files (docs/reference/spec-files.md, spec-screens.md #11 #13).
import type { SignedUrl, Uuid } from './common';

export type FilePurpose =
  | 'submission'
  | 'material'
  | 'homework'
  | 'signature'
  | 'excuse'
  | 'announcement'
  | 'examPaper'
  | 'answerKey';

/** POST /files is multipart: `file=<binary>`, `purpose=<FilePurpose>`. Built by `api/files.ts`. */
export type UploadFileRequest = FormData;

export interface UploadFileResponse {
  fileId: Uuid;
  contentType: string;
  sizeKb: number;
}

/** GET /files/{fileId}: a signed link with the full file metadata. */
export interface FileLink extends SignedUrl {
  contentType: string;
  name: string;
  sizeBytes: number;
  /** WebVTT captions for videos. The example sends `null`. */
  captionsUrl?: string | null;
}
