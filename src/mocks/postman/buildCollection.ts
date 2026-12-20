// Postman export (API-LAYER §7): builds a v2.1 collection + 3 environments from the endpoint registry
// and the mock handlers' default fixtures. Pure (no fs, no native imports): scripts/postman-export.ts
// writes the files; Jest checks the structure (mocks/__tests__/postman.test.ts).
import { endpoints } from '../../api/endpoints';
import type { AnyEndpoint } from '../../api/def';
import { getMockHandler } from '../../api/transport/mockRegistry';
import type { MockResult } from '../../api/transport/mockRegistry';
import { startSession } from '../auth';
import { db, resetDb } from '../db';
import { registerAllHandlers } from '../handlers';
import { DEMO_LOGINS } from '../seed/people';

export const POSTMAN_SCHEMA = 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json';

/** Sample values for path params and query hints; also the environment defaults. */
export const SAMPLE_VARS: Record<string, string> = {
  studentId: 'stu-1041',
  classId: 'cls-eb9b',
  teacherId: 'u-301',
  termId: 'term-1',
  role: 'parent',
  locale: 'en',
  date: '2026-11-16',
  period: '2',
  weekOf: '2026-11-16',
  from: '2026-11-01',
  to: '2026-11-30',
  page: '1',
  pageSize: '20',
};

/** Request bodies for the mocked mutations (and the login used by the pre-request script). */
const SAMPLE_BODIES: Record<string, unknown> = {
  'auth.login': { email: '{{demoEmail}}', password: '{{demoPassword}}', device: { pushToken: 'postman-{{demoEmail}}', platform: 'android', locale: 'en' } },
  'auth.refresh': { refreshToken: '{{refreshToken}}' },
  'auth.logout': { refreshToken: '{{refreshToken}}' },
  'auth.forgotPassword': { email: '{{demoEmail}}', locale: 'en' },
  'auth.resetPassword': { email: '{{demoEmail}}', token: 'token-from-the-email', newPassword: 'NewPass123' },
  'auth.changePassword': { currentPassword: '{{demoPassword}}', newPassword: 'NewPass123' },
  'auth.registerDevice': { pushToken: 'postman-{{demoEmail}}', platform: 'android', locale: 'en' },
  'config.updateProfile': { phone: '+961 3 445 908' },
  'config.updatePreferences': { notify: { grades: false } },
  'agenda.sign': {
    dates: ['2026-11-13'],
    signatureFileId: 'fileId-from-POST-files',
    signerName: 'Fadi Haddad',
    noteToTeacher: 'Seen, thank you.',
    confirmedRead: true,
  },
  'agenda.addNote': { date: '2026-11-17', text: 'Bring the geometry set on Thursday', notifyParents: true },
  'agenda.remind': { date: '2026-11-13' },
  'lessonLog.save': { chapter: 'Ch.4 Thales’ theorem — converse', covered: 'Statement and worked examples.' },
  'attendance.excuse': { reasonCode: 'trafficTransportDelay', note: 'Road closed on the Ring.' },
  'reportCards.acknowledge': { signerName: 'Fadi Haddad', confirmedRead: true },
  'fees.saveCard': { gatewayToken: 'tok_mock_mastercard_5511_202903' },
  'fees.pay': { feeIds: ['fee-0', 'fee-1'], savedCardId: 'card-4242' },
  'slips.respond': { decision: 'signed', signerName: 'Fadi Haddad', confirmedConsent: true },
  'conduct.create': { studentId: 'stu-9b06', type: 'concern', category: 'Homework', text: 'Exercises p.84 not submitted.', notifyParent: true },
  'announcements.create': {
    title: 'Radicals quiz results are in',
    body: 'Class average 14.3/20. Corrections due Monday.',
    audience: { classIds: ['cls-eb9b'], includeStudents: true, includeParents: true },
    attachmentFileIds: [],
  },
  'conduct.reply': { text: 'Thank you, noted. We will talk to Omar about it.' },
  'profiles.requestMedicalUpdate': { requestType: 'profileReview' },
  'homework.create': { classCourseId: 'cc-cls-eb9b-M', title: 'Quadratic equations', instructions: 'Exercises 1–6 p.90', dueDate: '2026-11-25', maxMark: 10 },
  'homework.review': { mark: 8, feedback: 'Show all your steps.' },
  'homework.requestRedo': { reason: 'Only problems 1–3 were in the photo.' },
  'homework.remind': { notifyStudent: true, notifyParent: true },
  'exams.create': { classId: 'cls-eb9b', title: 'Brevet mock exam', type: 'mixed', questionCount: 20, termId: 'term-1', date: '2026-12-10' },
  'exams.uploadPaper': { paperFileId: 'file-paper', answerKeyFileId: 'file-key' },
  'exams.update': { classId: 'cls-eb9b', title: 'Brevet mock exam (edited)', type: 'mixed', questionCount: 20, termId: 'term-1', date: '2026-12-10' },
  'invigilation.requestSwap': { replacementTeacherId: 'u-302', replacementDutyId: 'duty-4', reason: 'Medical appointment that morning' },
  'invigilation.updateSwap': { replacementTeacherId: 'u-302', replacementDutyId: 'duty-5', reason: 'Family matter' },
  'invigilation.decideSwap': { approved: true, revision: 1 },
  'help.contactSupport': { category: 'technical', subject: 'Roll call will not save', text: 'It spins forever on P3.' },
  'profiles.addPickup': { fullName: 'Joanna Haddad', relationship: 'Aunt', phone: '+96170987654' },
};

/** Which demo user the example is recorded as (default: the parent, whose shapes are the richest). */
const EXAMPLE_CALLER: Record<string, string> = {
  'home.teacher': DEMO_LOGINS.teacher,
  'help.get': DEMO_LOGINS.teacher,
  'homework.teacherDetail': DEMO_LOGINS.teacher,
  'homework.forClass': DEMO_LOGINS.teacher,
  'homework.create': DEMO_LOGINS.teacher,
  'homework.studentSubmission': DEMO_LOGINS.teacher,
  'homework.review': DEMO_LOGINS.teacher,
  'homework.requestRedo': DEMO_LOGINS.teacher,
  'homework.remind': DEMO_LOGINS.teacher,
  'agenda.forClass': DEMO_LOGINS.teacher,
  'agenda.addNote': DEMO_LOGINS.teacher,
  'agenda.remind': DEMO_LOGINS.teacher,
  'lessonLog.list': DEMO_LOGINS.teacher,
  'lessonLog.save': DEMO_LOGINS.teacher,
  'conduct.forClass': DEMO_LOGINS.teacher,
  'conduct.create': DEMO_LOGINS.teacher,
  'announcements.create': DEMO_LOGINS.teacher,
  'exams.list': DEMO_LOGINS.teacher,
  'exams.create': DEMO_LOGINS.teacher,
  'exams.detail': DEMO_LOGINS.teacher,
  'exams.publish': DEMO_LOGINS.teacher,
  'exams.autoGrade': DEMO_LOGINS.teacher,
  'exams.submissions': DEMO_LOGINS.teacher,
  'exams.uploadPaper': DEMO_LOGINS.teacher,
  'invigilation.mine': DEMO_LOGINS.teacher,
  'invigilation.swapCandidates': DEMO_LOGINS.teacher,
  'invigilation.requestSwap': DEMO_LOGINS.teacher,
  'invigilation.updateSwap': DEMO_LOGINS.teacher,
  'exams.update': DEMO_LOGINS.teacher,
  'invigilation.mySwaps': DEMO_LOGINS.teacher,
  'invigilation.swapDetail': DEMO_LOGINS.teacher,
  'invigilation.decideSwap': DEMO_LOGINS.teacher,
  'invigilation.cancelSwap': DEMO_LOGINS.teacher,
  'reports.teacher': DEMO_LOGINS.teacher,
  'reports.export': DEMO_LOGINS.teacher,
  'help.contactSupport': DEMO_LOGINS.teacher,
};

// ---- Postman v2.1 types (the subset we write) ----------------------------------------------------

export interface PmKV {
  key: string;
  value: string;
  disabled?: boolean;
  type?: string;
}
export interface PmScript {
  listen: 'prerequest' | 'test';
  script: { type: 'text/javascript'; exec: string[] };
}
export interface PmUrl {
  raw: string;
  host: string[];
  path: string[];
  query?: PmKV[];
}
export interface PmRequest {
  method: string;
  header: PmKV[];
  url: PmUrl;
  body?:
    | { mode: 'raw'; raw: string; options: { raw: { language: 'json' } } }
    | { mode: 'formdata'; formdata: { key: string; type: 'file' | 'text'; src?: string; value?: string }[] };
  auth?: { type: 'noauth' };
  description?: string;
}
export interface PmResponse {
  name: string;
  originalRequest: PmRequest;
  status: string;
  code: number;
  _postman_previewlanguage: 'json' | 'text';
  header: PmKV[];
  body: string;
}
export interface PmItem {
  name: string;
  request: PmRequest;
  response: PmResponse[];
  event: PmScript[];
}
export interface PmFolder {
  name: string;
  item: PmItem[];
}
export interface PmCollection {
  info: { name: string; description: string; schema: string };
  auth: { type: 'bearer'; bearer: PmKV[] };
  event: PmScript[];
  variable: PmKV[];
  item: PmFolder[];
}
export interface PmEnvironment {
  name: string;
  values: (PmKV & { enabled: boolean })[];
  _postman_variable_scope: 'environment';
}

// ---- helpers ------------------------------------------------------------------------------------

const STATUS_TEXT: Record<number, string> = { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content' };

function splitPath(path: string): { segments: string[]; queryKeys: string[] } {
  const [base, hint = ''] = path.split('?');
  const segments = base
    .split('/')
    .filter(Boolean)
    .map(s => s.replace(/^\{(\w+)\}$/, '{{$1}}'));
  const queryKeys = hint
    .split('&')
    .map(p => p.split('=')[0])
    .filter(Boolean);
  return { segments, queryKeys };
}

function paramNames(path: string): string[] {
  return [...path.split('?')[0].matchAll(/\{(\w+)\}/g)].map(m => m[1]);
}

function buildRequest(entry: AnyEndpoint): PmRequest {
  const { segments, queryKeys } = splitPath(entry.path);
  const query: PmKV[] = queryKeys.map(key =>
    SAMPLE_VARS[key] !== undefined ? { key, value: `{{${key}}}` } : { key, value: '', disabled: true },
  );
  const rawQuery = query.filter(q => !q.disabled).map(q => `${q.key}=${q.value}`).join('&');
  const req: PmRequest = {
    method: entry.method,
    header: [
      { key: 'Accept', value: 'application/json' },
      { key: 'Accept-Language', value: '{{locale}}' },
    ],
    url: {
      raw: `{{baseUrl}}/${segments.join('/')}${rawQuery ? `?${rawQuery}` : ''}`,
      host: ['{{baseUrl}}'],
      path: segments,
      ...(query.length ? { query } : {}),
    },
  };
  if (entry.multipart) {
    req.body = {
      mode: 'formdata',
      formdata: [
        { key: 'file', type: 'file', src: '' },
        { key: 'purpose', type: 'text', value: 'submission' },
      ],
    };
  } else if (entry.method !== 'GET' && entry.method !== 'DELETE') {
    const body = SAMPLE_BODIES[entry.id];
    if (body !== undefined) {
      req.header.push({ key: 'Content-Type', value: 'application/json' });
      req.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
    }
  }
  if (entry.idempotent) {
    req.header.push({ key: 'Idempotency-Key', value: '{{$guid}}' });
  }
  if (!entry.auth) {
    req.auth = { type: 'noauth' };
  }
  return req;
}

/** Fills `{{var}}` placeholders inside sample bodies with real values for the mock call. */
function resolveSample(value: unknown, vars: Record<string, string>): unknown {
  return JSON.parse(JSON.stringify(value ?? null).replace(/\{\{(\w+)\}\}/g, (_m, k: string) => vars[k] ?? ''));
}

async function recordExample(entry: AnyEndpoint): Promise<MockResult | undefined> {
  const handler = getMockHandler(entry);
  if (!handler) {
    return undefined;
  }
  resetDb();
  const email = EXAMPLE_CALLER[entry.id] ?? DEMO_LOGINS.parent;
  const user = db.users.find(u => u.email === email)!;
  const pair = startSession(user.id);
  const vars: Record<string, string> = { ...SAMPLE_VARS, demoEmail: email, demoPassword: 'secret123', refreshToken: pair.refreshToken };
  if (entry.id === 'files.get') {
    db.files.push({ fileId: 'file-0001', ownerId: user.id, purpose: 'submission', uri: 'https://files.example/hw.pdf', name: 'hw.pdf', contentType: 'application/pdf', sizeBytes: 245_000 });
    vars.fileId = 'file-0001';
  }
  if (entry.id === 'agenda.sign') {
    db.files.push({ fileId: 'fileId-from-POST-files', ownerId: user.id, purpose: 'signature', uri: 'https://files.example/signature.png', name: 'signature.png', contentType: 'image/png', sizeBytes: 12_000 });
  }
  if (entry.id.startsWith('homework.')) {
    // Teacher examples: EB9 B's Radicals homework, Karim's hand-in.
    vars.homeworkId = 'hw-371';
    vars.submissionId = 'sub-371-9b02';
    if (entry.id === 'homework.studentSubmission') {
      vars.studentId = 'stu-9b02';
    }
  }
  if (entry.id.startsWith('exams.') && entry.id !== 'exams.timetable') {
    // Teacher examples: the published Radicals quiz (auto-grade works), a draft with files (publish works).
    vars.id = entry.id === 'exams.publish' || entry.id === 'exams.update' ? 'texam-3' : 'texam-2';
    vars.itemId = 'ex-meb9';
  }
  if (entry.id === 'exams.uploadPaper') {
    db.files.push({ fileId: 'file-paper', ownerId: user.id, purpose: 'examPaper', uri: 'https://files.example/paper.pdf', name: 'paper.pdf', contentType: 'application/pdf', sizeBytes: 90_000 });
    db.files.push({ fileId: 'file-key', ownerId: user.id, purpose: 'answerKey', uri: 'https://files.example/key.pdf', name: 'key.pdf', contentType: 'application/pdf', sizeBytes: 40_000 });
  }
  if (entry.id.startsWith('invigilation.')) {
    vars.dutyId = 'duty-1';
    if (entry.id === 'invigilation.updateSwap' || entry.id === 'invigilation.cancelSwap') {
      db.swaps.push({ id: 'swap-1', dutyId: 'duty-1', requesterId: user.id, replacementDutyId: 'duty-4', replacementTeacherId: 'u-302', reason: 'Medical', status: 'pending', colleagueApproval: 'pending', coordinatorApproval: 'pending', revision: 1, requestedAt: '2026-11-21T08:00:00Z', colleagueDecidedAt: null, resolvedAt: null });
      vars.id = 'swap-1';
    }
    if (entry.id === 'invigilation.swapDetail' || entry.id === 'invigilation.decideSwap') {
      vars.id = 'swap-in-1';
    }
  }
  if (entry.id === 'attendance.excuse') {
    vars.id = 'att-8841';
  }
  if (entry.id === 'conduct.acknowledge' || entry.id === 'conduct.reply') {
    vars.id = 'cn-802';
  }
  if (entry.id === 'reportCards.acknowledge') {
    vars.reportCardId = db.reportCards.find(c => !c.acknowledgedBy)?.id ?? '';
  }
  if (entry.id === 'profiles.removePickup') {
    vars.pickupId = 'pk-2';
  }
  if (entry.id === 'notifications.markRead') {
    vars.id = db.notifications.find(n => n.userId === user.id)?.id ?? 'ntf-1';
  }
  const path = Object.fromEntries(paramNames(entry.path).map(p => [p, vars[p] ?? `sample-${p}`]));
  const query = Object.fromEntries(splitPath(entry.path).queryKeys.filter(k => vars[k] !== undefined).map(k => [k, vars[k]]));
  if (entry.id === 'home.teacher') {
    query.date = '2026-11-16';
  }
  const body = entry.multipart
    ? { file: { uri: 'https://files.example/hw.pdf', name: 'hw.pdf', type: 'application/pdf' }, purpose: 'submission' }
    : resolveSample(SAMPLE_BODIES[entry.id], vars) ?? undefined;
  const result = await handler({
    endpoint: entry,
    path,
    query,
    body: body as never,
    headers: { authorization: `Bearer ${pair.accessToken}`, 'accept-language': 'en' },
    scenario: 'default',
  });
  // Through JSON like the wire: undefined fields disappear.
  return result.body === undefined ? result : { ...result, body: JSON.parse(JSON.stringify(result.body)) };
}

function testScript(entry: AnyEndpoint, example: MockResult | undefined): PmScript {
  const exec: string[] = [];
  if (example) {
    const status = example.status ?? (example.body === undefined ? 204 : 200);
    exec.push(`pm.test('status is ${status}', () => pm.response.to.have.status(${status}));`);
    const body = example.body;
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      const keys = Object.keys(body as object);
      exec.push(
        `pm.test('has the required keys', () => {`,
        `  const json = pm.response.json();`,
        `  ${JSON.stringify(keys)}.forEach(k => pm.expect(json).to.have.property(k));`,
        `});`,
      );
    } else if (Array.isArray(body)) {
      exec.push(`pm.test('is an array', () => pm.expect(pm.response.json()).to.be.an('array'));`);
    }
  } else {
    exec.push(`pm.test('status is 2xx', () => pm.expect(pm.response.code).to.be.within(200, 299));`);
  }
  if (entry.id === 'auth.login' || entry.id === 'auth.refresh') {
    exec.push(
      `if (pm.response.code === 200) {`,
      `  const json = pm.response.json();`,
      `  pm.collectionVariables.set('accessToken', json.accessToken);`,
      `  pm.collectionVariables.set('refreshToken', json.refreshToken);`,
      `  pm.collectionVariables.set('accessTokenExpiresAt', String(Date.now() + (json.expiresIn - 30) * 1000));`,
      `}`,
    );
  }
  return { listen: 'test', script: { type: 'text/javascript', exec } };
}

/** Logs in once per token lifetime and stores {{accessToken}} (skipped by anonymous requests). */
const PRE_REQUEST: string[] = [
  `if (pm.request.auth && pm.request.auth.type === 'noauth') { return; }`,
  `const exp = Number(pm.collectionVariables.get('accessTokenExpiresAt') || 0);`,
  `if (pm.collectionVariables.get('accessToken') && Date.now() < exp) { return; }`,
  `pm.sendRequest({`,
  `  url: pm.variables.replaceIn('{{baseUrl}}/auth/login'),`,
  `  method: 'POST',`,
  `  header: { 'Content-Type': 'application/json' },`,
  `  body: { mode: 'raw', raw: JSON.stringify({ email: pm.variables.get('demoEmail'), password: pm.variables.get('demoPassword'), device: { pushToken: 'postman-' + pm.variables.get('demoEmail'), platform: 'android', locale: 'en' } }) },`,
  `}, (err, res) => {`,
  `  if (err || res.code !== 200) { console.warn('SKL login failed', err || res.code); return; }`,
  `  const json = res.json();`,
  `  pm.collectionVariables.set('accessToken', json.accessToken);`,
  `  pm.collectionVariables.set('refreshToken', json.refreshToken);`,
  `  pm.collectionVariables.set('accessTokenExpiresAt', String(Date.now() + (json.expiresIn - 30) * 1000));`,
  `});`,
];

// ---- the export ---------------------------------------------------------------------------------

export interface PostmanExport {
  collection: PmCollection;
  environments: Record<'mock' | 'local' | 'live', PmEnvironment>;
  /** Registry ids that got a saved example (have a mock handler). */
  mocked: string[];
}

export const ENV_BASE_URLS = {
  /** Replace with the Postman Mock Server URL after creating it from this collection. */
  mock: 'https://YOUR-MOCK-ID.mock.pstmn.io',
  local: 'http://localhost:5000',
  live: 'https://api.alarz.edu.lb',
} as const;

export async function buildPostmanExport(): Promise<PostmanExport> {
  registerAllHandlers();
  const folders: PmFolder[] = [];
  const mocked: string[] = [];
  const pathVars = new Set<string>();

  for (const [module, entries] of Object.entries(endpoints)) {
    const items: PmItem[] = [];
    for (const entry of Object.values(entries) as AnyEndpoint[]) {
      paramNames(entry.path).forEach(p => pathVars.add(p));
      const request = buildRequest(entry);
      const example = await recordExample(entry);
      const response: PmResponse[] = [];
      if (example) {
        mocked.push(entry.id);
        const code = example.status ?? (example.body === undefined ? 204 : 200);
        response.push({
          name: `${code} (mock fixture)`,
          originalRequest: request,
          status: STATUS_TEXT[code] ?? String(code),
          code,
          _postman_previewlanguage: example.body === undefined ? 'text' : 'json',
          header: example.body === undefined ? [] : [{ key: 'Content-Type', value: 'application/json' }],
          body: example.body === undefined ? '' : JSON.stringify(example.body, null, 2),
        });
      }
      items.push({
        name: entry.id,
        request: { ...request, description: `${entry.method} ${entry.path}${entry.live ? ' · live' : ''}` },
        response,
        event: [testScript(entry, example)],
      });
    }
    folders.push({ name: module, item: items });
  }
  resetDb();

  const varNames = [...new Set([...Object.keys(SAMPLE_VARS), ...pathVars])].sort();
  const sharedValues = varNames.map(key => ({ key, value: SAMPLE_VARS[key] ?? '', enabled: true }));
  const env = (name: keyof typeof ENV_BASE_URLS, email: string): PmEnvironment => ({
    name: `SKL ${name}`,
    values: [
      { key: 'baseUrl', value: ENV_BASE_URLS[name], enabled: true },
      { key: 'demoEmail', value: email, enabled: true },
      { key: 'demoPassword', value: name === 'live' ? '' : 'secret123', type: 'secret', enabled: true },
      ...sharedValues,
    ],
    _postman_variable_scope: 'environment',
  });

  return {
    collection: {
      info: {
        name: 'SKL API v1 (Al-Arz School)',
        description:
          'Generated from SKL-Frontend-Shared/src/api/endpoints.ts by `npm run postman:export` (API-LAYER §7). ' +
          'Saved examples are the mock fixtures; tests check the status and the required top-level keys. Do not edit by hand.',
        schema: POSTMAN_SCHEMA,
      },
      auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }] },
      event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: PRE_REQUEST } }],
      variable: [
        { key: 'accessToken', value: '' },
        { key: 'refreshToken', value: '' },
        { key: 'accessTokenExpiresAt', value: '0' },
      ],
      item: folders,
    },
    environments: {
      mock: env('mock', DEMO_LOGINS.parent),
      local: env('local', DEMO_LOGINS.parent),
      live: env('live', ''),
    },
    mocked,
  };
}
