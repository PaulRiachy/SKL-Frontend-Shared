import { endpoints } from '../endpoints';
import type { AnyEndpoint } from '../def';
import { pathParamNames, splitPath } from '../path';

const all: AnyEndpoint[] = Object.values(endpoints).flatMap(m => Object.values(m) as AnyEndpoint[]);
const byId = (id: string) => all.find(e => e.id === id);

describe('endpoint registry', () => {
  it('registers all 113 endpoints of spec §6a–6t, plus homework.teacherDetail (ADR-041), the 3 direct-API-only ones of C42 (cards, deleteCard, document download) and the 2 of C43 (agenda.createEntry, homework.delete) and the 5 of C44 (exams.update, 4 swap calls)', () => {
    expect(all).toHaveLength(124);
  });

  it('stamps id, module and name', () => {
    for (const [module, entries] of Object.entries(endpoints)) {
      for (const [name, e] of Object.entries(entries) as [string, AnyEndpoint][]) {
        expect(e.id).toBe(`${module}.${name}`);
        expect(e.module).toBe(module);
        expect(e.name).toBe(name);
      }
    }
  });

  it('has unique ids and unique method + path', () => {
    expect(new Set(all.map(e => e.id)).size).toBe(all.length);
    // homework.teacherDetail shares #31's method + path (one URL, two response shapes by role, ADR-041).
    const own = all.filter(e => e.id !== 'homework.teacherDetail');
    expect(new Set(own.map(e => `${e.method} ${splitPath(e.path).basePath}`)).size).toBe(own.length);
  });

  it('goes live module by module: the foundation, the C48 student entries and the C49 parent entries are live (teacher goes live in C50)', () => {
    expect(all.filter(e => e.live).map(e => e.id).sort()).toEqual([
'agenda.forStudent',
'agenda.sign',
'announcements.list',
'attendance.forStudent',
'auth.changePassword',
'auth.forgotPassword',
'auth.login',
'auth.logout',
'auth.refresh',
'auth.registerDevice',
'auth.resetPassword',
'calendar.range',
'conduct.acknowledge',
'conduct.forStudent',
'conduct.reply',
'config.children',
'config.cms',
'config.cmsPublic',
'config.preferences',
'config.profile',
'config.updatePreferences',
'config.updateProfile',
'documentRequests.create',
'documentRequests.list',
'exams.timetable',
'fees.forStudent',
'fees.receipt',
'fees.saveCard',
'files.get',
'files.upload',
'grades.forStudent',
'grades.subject',
'homework.detail',
'homework.forStudent',
'homework.handIn',
'library.forStudent',
'materials.forStudent',
'materials.markViewed',
'meetings.book',
'meetings.cancel',
'meetings.forStudent',
'messaging.conversations',
'messaging.messages',
'messaging.send',
'messaging.startConversation',
'notifications.list',
'notifications.markAllRead',
'notifications.markRead',
'profiles.addPickup',
'profiles.removePickup',
'profiles.requestMedicalUpdate',
'profiles.student',
'reportCards.acknowledge',
'reportCards.detail',
'reportCards.forStudent',
'reportCards.pdf',
'slips.forStudent',
'slips.respond',
'timetable.week',
].sort());
  });

  it('has well-formed spec paths', () => {
    for (const e of all) {
      expect(e.path).toMatch(/^\/[a-z]/);
      expect(e.path).not.toMatch(/^\/api/);
      expect(splitPath(e.path).basePath).not.toMatch(/[?&=]/);
      for (const p of pathParamNames(e.path)) {
        expect(p).toMatch(/^[a-z][A-Za-z]*$/);
      }
    }
  });

  it('sets the flags where the spec says', () => {
    const ids = (pred: (e: AnyEndpoint) => boolean) => all.filter(pred).map(e => e.id).sort();
    // conduct.reply: row #91 doesn't list the header, spec §1.2 asks for it on message sends (ADR-033).
    expect(ids(e => e.idempotent)).toEqual(['agenda.addNote', 'agenda.createEntry', 'agenda.sign', 'conduct.reply', 'fees.pay', 'homework.create', 'homework.handIn', 'messaging.send']);
    expect(ids(e => e.multipart)).toEqual(['files.upload']);
    expect(ids(e => e.etag)).toEqual(['config.cms']);
    expect(ids(e => !e.auth)).toEqual([
      'auth.forgotPassword',
      'auth.login',
      'auth.refresh',
      'auth.resetPassword',
      'config.cmsPublic',
    ]);
  });

  it('keeps the spec paths of key entries verbatim', () => {
    expect(byId('auth.refresh')).toMatchObject({ method: 'POST', path: '/auth/refresh' });
    expect(byId('files.get')).toMatchObject({ method: 'GET', path: '/files/{fileId}' });
    expect(byId('grades.subject')?.path).toBe('/students/{studentId}/grades/{subjectId}?termId=');
    expect(byId('lessonLog.save')).toMatchObject({ method: 'PUT', path: '/classes/{classId}/lessons/{date}/{period}' });
    expect(byId('config.cms')?.path).toBe('/cms/config?role=&locale=');
  });

  it('is frozen', () => {
    expect(Object.isFrozen(endpoints)).toBe(true);
    expect(Object.isFrozen(endpoints.auth.login)).toBe(true);
  });
});
