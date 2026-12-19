// C07: the Postman export (API-LAYER Â§7) is a valid v2.1 collection covering the whole registry.
import { endpoints } from '../../api/endpoints';
import { clearMockHandlers } from '../../api/transport/mock';
import { buildPostmanExport, POSTMAN_SCHEMA } from '../postman/buildCollection';
import type { PostmanExport } from '../postman/buildCollection';

let out: PostmanExport;

beforeAll(async () => {
  clearMockHandlers();
  out = await buildPostmanExport();
});
afterAll(() => clearMockHandlers());

const allIds = Object.values(endpoints).flatMap(m => Object.values(m).map(e => e.id));

it('is a v2.1 collection with one folder per module and every registry entry once', () => {
  const { collection } = out;
  expect(collection.info.schema).toBe(POSTMAN_SCHEMA);
  expect(collection.item.map(f => f.name)).toEqual(Object.keys(endpoints));
  const names = collection.item.flatMap(f => f.item.map(i => i.name));
  expect(names).toHaveLength(124);
  expect(new Set(names).size).toBe(names.length);
  expect(names.sort()).toEqual([...allIds].sort());
});

it('every {{var}} used is defined by the environments or the collection', () => {
  const text = JSON.stringify(out.collection);
  const used = new Set([...text.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]));
  for (const env of Object.values(out.environments)) {
    const defined = new Set([...env.values.map(v => v.key), ...out.collection.variable.map(v => v.key)]);
    expect([...used].filter(v => !defined.has(v))).toEqual([]);
  }
});

it('mocked entries carry a saved example and a status test', () => {
  expect(out.mocked).toEqual(
    expect.arrayContaining(['auth.login', 'config.cms', 'config.badges', 'home.student', 'home.teacher', 'help.get', 'files.upload', 'files.get']),
  );
  expect(out.mocked).toHaveLength(124); // C44: +5 (exams.update, invigilation mySwaps/swapDetail/decideSwap/cancelSwap). C43: +2 (agenda.createEntry, homework.delete). C37: +14 (exams 7, invigilation 4, reports 2, help +1). auth 7, config 7, home 2, timetable 1, calendar 1, exams 1, attendance 4, agenda 5, lessonLog 2, homework 10, grades 2, reportCards 7, notifications 3, help 1, files 2, materials 7 (C35: +5 teacher), library 1, conduct 5 (C36: +2 teacher), announcements 2 (C36: +1), messaging 4, fees 6 (C42: +cards, deleteCard), slips 2, meetings 3, documentRequests 3 (C42: +download), profiles 4, teacherClasses 2, gradebook 8
  const item = (id: string) => out.collection.item.flatMap(f => f.item).find(i => i.name === id)!;
  const login = item('auth.login');
  expect(login.request.auth).toEqual({ type: 'noauth' });
  expect(JSON.parse(login.response[0].body)).toMatchObject({ expiresIn: 900, user: { roles: ['parent'] } });
  const home = item('home.student');
  expect(home.request.url.raw).toBe('{{baseUrl}}/students/{{studentId}}/home');
  expect(JSON.parse(home.response[0].body)).toHaveProperty('feesSummary');
  expect(home.event[0].script.exec.join('\n')).toContain('"feesSummary"');
  expect(item('auth.logout').response[0].code).toBe(204);
  // C37: every registry entry is mocked now, so there is no unmocked entry left to check for a generic 2xx test.
});
