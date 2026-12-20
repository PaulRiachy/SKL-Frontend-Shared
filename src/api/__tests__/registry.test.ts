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

  it('goes live module by module: after C50 every endpoint the backend has is live, except card payment (ADR-054) and the parent excuse (not flipped in C49)', () => {
    const mocked = all.filter(e => !e.live && e.available !== false).map(e => e.id).sort();
    expect(mocked).toEqual(['attendance.excuse', 'fees.pay']);
    // The endpoints the backend does not have never go live (ADR-049, ADR-051).
    expect(all.filter(e => e.live && e.available === false)).toEqual([]);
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
