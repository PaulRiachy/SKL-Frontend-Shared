// §6g Files handlers (spec-files.md #28 #29). POST /files stores a fake fileId that points at the local
// URI the app sent; GET /files/{id} returns that URI as the "signed" link (10 min, video 2 h).
// Material files (C18) are seeded as data URIs (board PNGs, demo PDFs) and open for the class.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { FilePurpose } from '../../api/types/files';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import type { SeedUser } from '../seed/types';
import { accessStudent } from './access';

const PURPOSES: readonly FilePurpose[] = ['submission', 'material', 'homework', 'signature', 'excuse', 'announcement', 'examPaper', 'answerKey'];
const TYPES = ['image/jpeg', 'image/png', 'application/pdf', 'video/mp4'];
const LIMIT = 10 * 1024 * 1024;
const VIDEO_LIMIT = 200 * 1024 * 1024;
/** RN's FormData descriptor carries no size: assume a typical photo. */
const DEFAULT_SIZE_BYTES = 850 * 1024;

interface FilePart {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

/**
 * Reads RN's FormData (`getParts()`: `{fieldName, uri, name, type}` or `{fieldName, string}`) and the
 * WHATWG FormData of Node/Jest (`get()`). Also accepts a plain object (Postman export, tests).
 */
export function readUpload(body: unknown): { file?: FilePart; purpose?: string } {
  const form = body as {
    getParts?: () => { fieldName: string; uri?: string; name?: string; type?: string; string?: string }[];
    get?: (k: string) => unknown;
  } | null;
  if (!form) {
    return {};
  }
  if (typeof form.getParts === 'function') {
    const parts = form.getParts();
    const f = parts.find(p => p.fieldName === 'file');
    const p = parts.find(x => x.fieldName === 'purpose');
    return {
      file: f?.uri ? { uri: f.uri, name: f.name ?? 'file', type: f.type ?? '' } : undefined,
      purpose: p?.string,
    };
  }
  const pick = (k: string): unknown => (typeof form.get === 'function' ? form.get(k) : (form as Record<string, unknown>)[k]);
  const file = pick('file') as Partial<FilePart> | string | null;
  const purpose = pick('purpose');
  return {
    file: file && typeof file === 'object' && file.uri ? { uri: file.uri, name: file.name ?? 'file', type: file.type ?? '', size: file.size } : undefined,
    purpose: typeof purpose === 'string' ? purpose : undefined,
  };
}

/** Class files (materials): the class's students, their guardians, and the class's teachers. */
function inClass(user: SeedUser, classId: string): boolean {
  const students = db.students.filter(s => s.classId === classId);
  return (
    students.some(s => accessStudent(user, s.id).ok) ||
    db.teachingAssignments.some(a => a.teacherId === user.id && a.classId === classId) ||
    find.class(classId)?.homeroomTeacherId === user.id
  );
}

export function registerFilesHandlers(): void {
  registerMockHandler(endpoints.files.upload, req =>
    withCaller(req, user => {
      const { file, purpose } = readUpload(req.body);
      if (!file || !purpose || !(PURPOSES as readonly string[]).includes(purpose)) {
        return problem(400, 'INVALID_FIELDS', 'file and purpose are required');
      }
      const isVideo = file.type === 'video/mp4';
      if (!TYPES.includes(file.type) || (isVideo && purpose !== 'material')) {
        return problem(415, undefined, 'Unsupported file type');
      }
      const sizeBytes = file.size ?? DEFAULT_SIZE_BYTES;
      if (sizeBytes > (isVideo ? VIDEO_LIMIT : LIMIT)) {
        return problem(413, undefined, 'File too large');
      }
      const fileId = nextId('file');
      db.files.push({ fileId, ownerId: user.id, purpose, uri: file.uri, name: file.name, contentType: file.type, sizeBytes });
      return { status: 201, body: { fileId, contentType: file.type, sizeKb: Math.ceil(sizeBytes / 1024) } };
    }),
  );

  registerMockHandler(endpoints.files.get, req =>
    withCaller(req, user => {
      const row = db.files.find(f => f.fileId === String(req.path.fileId));
      if (!row) {
        return problem(404, 'NOT_FOUND', 'File not found');
      }
      // FileAccess (mock): the uploader, or a file published to everyone. Module cards that attach
      // files to records (submissions seen by the teacher, signatures…) widen this rule.
      const forLinkedStudent = (row.studentIds ?? []).some(id => accessStudent(user, id).ok);
      const forClass = (row.classIds ?? []).some(id => inClass(user, id));
      // C33: a hand-in opens for the teacher of that homework's class and subject.
      const forTeacher =
        row.purpose === 'submission' &&
        db.homework.some(
          hw =>
            Object.values(db.homeworkState[hw.homeworkId] ?? {}).some(s => s.files?.some(f => f.fileId === row.fileId)) &&
            db.teachingAssignments.some(a => a.teacherId === user.id && a.classId === hw.classId && a.subjectCode === hw.subjectCode),
        );
      // C35: a hidden material's file is closed to students and parents.
      const hiddenFromViewer = !user.roles.includes('teacher') && db.materials.some(m => m.fileId === row.fileId && m.hidden);
      if (hiddenFromViewer) {
        return problem(403, 'FORBIDDEN', 'You cannot open this file');
      }
      if (row.ownerId !== user.id && row.audience !== 'all' && !forLinkedStudent && !forClass && !forTeacher) {
        return problem(403, 'FORBIDDEN', 'You cannot open this file');
      }
      const ttlMs = row.contentType === 'video/mp4' ? 2 * 60 * 60_000 : 10 * 60_000;
      return {
        body: {
          url: row.uri,
          expiresAt: new Date(mockClock.now().getTime() + ttlMs).toISOString(),
          contentType: row.contentType,
          name: row.name,
          sizeBytes: row.sizeBytes,
          captionsUrl: null,
        },
      };
    }),
  );
}
