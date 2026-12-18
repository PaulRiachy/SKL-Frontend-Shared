// C32: teacher report cards (#53 checklist, #50/#51 teacher variants, #54 comments, #55 submit) against the mock
// backend (ADR-040). Dana Khoury teaches Maths in EB9 B (homeroom), EB9 A and S1 B.
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { db } from '../../../mocks/db';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';
import { teacherCardId } from '../../../mocks/seed/teacherReportCards';

setupMockBackend();

const OMAR = 'stu-1041';
const LINA = 'stu-9b03';
const card = (classId: string, studentId: string) => teacherCardId(classId, studentId);
const forClass = (classId: string) => api.call(endpoints.reportCards.forClass, { path: { classId } });
const patch = (reportCardId: string, body: Record<string, unknown>) =>
  api.call(endpoints.reportCards.updateComments, { path: { reportCardId }, body: { subjectId: 'subj-M', ...body } });
const submit = (reportCardId: string) => api.call(endpoints.reportCards.submit, { path: { reportCardId } });

describe('#53 checklist', () => {
  it('EB9 B: homeroom, prototype statuses, ranks over the whole roster', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const c = await forClass('cls-eb9b');
    expect(c).toMatchObject({
      isHomeroom: true,
      commentsDueAt: '2026-12-04',
      releaseAt: '2026-12-11',
      className: 'EB9 B',
      summary: { draft: 23, commented: 2, submitted: 0, approved: 3, total: 28 },
    });
    const omar = c.students.find(s => s.studentId === OMAR)!;
    expect(omar).toMatchObject({ fullName: 'Omar Haddad', generalAvg: 15.6, mention: 'veryGood', status: 'commented', classSize: 28 });
    const ranks = c.students.map(s => s.rank);
    expect(ranks).toContain(1);
    expect(c.students.find(s => s.fullName === 'Rana Saad')!.rank).toBe(1);
  });

  it('EB9 A: not the homeroom teacher; an unknown class 404; a class they do not teach 403', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    expect((await forClass('cls-eb9a')).isHomeroom).toBe(false);
    await expect(forClass('cls-nope')).rejects.toMatchObject({ status: 404 });
    await expect(forClass('cls-eb6a')).rejects.toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
  });

  it('a student gets 403', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(forClass('cls-eb9b')).rejects.toMatchObject({ status: 403 });
  });
});

describe('#50 / #51 teacher variants', () => {
  it('detail carries the snapshot plus the flat teacher fields (C43); the PDF is a draft until approval', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const d = await api.call(endpoints.reportCards.detail, { path: { reportCardId: card('cls-eb9b', OMAR) } });
    expect(d.student.fullName).toBe('Omar Haddad');
    expect(d.subjects).toHaveLength(8);
    expect(d).toMatchObject({ status: 'commented', isHomeroom: true, editableSubjectIds: ['subj-M'] });
    expect(d.subjectComment).toContain('Good progress');
    expect(d).not.toHaveProperty('edit');
    const draft = await api.call(endpoints.reportCards.pdf, { path: { reportCardId: card('cls-eb9b', OMAR) } });
    expect(draft.name.startsWith('DRAFT')).toBe(true);
    const approved = await api.call(endpoints.reportCards.pdf, { path: { reportCardId: card('cls-eb9b', 'stu-9b01') } });
    expect(approved.name.startsWith('DRAFT')).toBe(false);
  });
});

describe('#54 comments and #55 submit', () => {
  it('draft → commented → submitted, then locked (409)', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const id = card('cls-eb9b', LINA);
    expect((await patch(id, { subjectComment: 'Fine.' })).status).toBe('draft');
    expect((await patch(id, { homeroomComment: 'Good.', conduct: 'Good', effort: 'Good' })).status).toBe('commented');
    expect((await submit(id)).status).toBe('submitted');
    await expect(patch(id, { subjectComment: 'More.' })).rejects.toMatchObject({ status: 409, code: 'ALREADY_SUBMITTED' });
    await expect(submit(id)).rejects.toMatchObject({ status: 409, code: 'ALREADY_SUBMITTED' });
    expect((await forClass('cls-eb9b')).summary.submitted).toBe(1);
  });

  it('submit needs every comment: 422 REPORT_CARD_INCOMPLETE with the missing fields', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const id = card('cls-eb9b', LINA);
    await patch(id, { subjectComment: 'Fine.' });
    await expect(submit(id)).rejects.toMatchObject({
      status: 422,
      code: 'REPORT_CARD_INCOMPLETE',
      errors: { homeroomComment: ['required'], conduct: ['required'], effort: ['required'] },
    });
  });

  it('a subject teacher submits with the subject comment alone; homeroom fields are 403', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const id = card('cls-eb9a', firstOf('cls-eb9a'));
    await expect(patch(id, { homeroomComment: 'No.' })).rejects.toMatchObject({ status: 403, code: 'NOT_HOMEROOM' });
    await patch(id, { subjectComment: 'Good progress this term.' });
    expect((await submit(id)).status).toBe('submitted');
  });

  it('validation: too long, bad mention, wrong subject', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const id = card('cls-eb9b', LINA);
    await expect(patch(id, { subjectComment: 'x'.repeat(501) })).rejects.toMatchObject({ status: 400, errors: { subjectComment: ['too_long'] } });
    await expect(patch(id, { conduct: 'meh' })).rejects.toMatchObject({ status: 400 });
    await expect(patch(id, { subjectId: 'subj-Ar', subjectComment: 'x' })).rejects.toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
  });
});

const firstOf = (classId: string): string => db.rosters[classId][0].studentId;

describe('C43: two subjects in one class, subjectId rules', () => {
  it('S1 B: the teacher may edit both subjects; a comment without subjectId is 400; submit needs both comments', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const id = card('cls-s1b', firstOf('cls-s1b'));
    const d = await api.call(endpoints.reportCards.detail, { path: { reportCardId: id } });
    expect(d.editableSubjectIds).toEqual(['subj-M', 'subj-Ph']);
    await expect(
      api.call(endpoints.reportCards.updateComments, { path: { reportCardId: id }, body: { subjectComment: 'Fine.' } }),
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_FIELDS' });
    await patch(id, { subjectComment: 'Maths fine.' });
    await expect(submit(id)).rejects.toMatchObject({ status: 422, code: 'REPORT_CARD_INCOMPLETE' });
    await patch(id, { subjectId: 'subj-Ph', subjectComment: 'Physics fine.' });
    expect((await submit(id)).status).toBe('submitted');
    const after = await api.call(endpoints.reportCards.detail, { path: { reportCardId: id } });
    expect(after.editableSubjectIds).toEqual([]);
  });
});
