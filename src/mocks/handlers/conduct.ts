// §6o Conduct notes handler (spec-conduct.md #87, spec-screens #20). Students see their own notes, parents
// their linked children's (403 NOT_LINKED otherwise). The summary covers the whole term (detentions count
// as warnings); `acknowledged`/`replySent` go to parents only. Teacher list/create: C36; acknowledge/reply: C24/C25.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { ConductNote, ConductNotes } from '../../api/types/conduct';
import { withCaller } from '../auth';
import { db } from '../db';
import { isEmpty, listOrEmpty } from '../scenarios';
import type { SeedConductNote } from '../seed/conduct';
import { accessStudent, staffShortName } from './access';

function toNote(n: SeedConductNote, forParent: boolean): ConductNote {
  return {
    id: n.id,
    type: n.type,
    category: n.category,
    text: n.text,
    by: { name: staffShortName(n.byUserId), role: n.byUserId === 'office' ? 'office' : 'teacher' },
    date: n.date,
    parentNotified: n.parentNotified,
    acknowledged: forParent ? n.acknowledged : null,
    replySent: forParent ? n.replySent : null,
  };
}

export function registerConductHandlers(): void {
  registerMockHandler(endpoints.conduct.forStudent, req =>
    withCaller<ConductNotes>(req, user => {
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const term = db.terms.find(t => t.termId === termId);
      if (!term) {
        return problem(404, 'NOT_FOUND', 'Unknown term');
      }
      const student = access.student;
      const forParent = user.roles.includes('parent') && user.studentId !== student.id;
      const rows = listOrEmpty(
        req,
        db.conductNotes.filter(n => n.studentId === student.id && n.termId === termId),
      ).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id)));
      // Empty scenario: a term with no grade and no notes yet.
      const grade = isEmpty(req) ? undefined : db.conductGrades[student.id]?.[termId];
      const year = db.school.academicYear.replace('-', '–');
      return {
        body: {
          term: `${term.label} ${year}`,
          grade: grade?.grade ?? '',
          gradeBy: grade ? `${staffShortName(grade.byUserId)} (homeroom)` : '',
          summary: {
            positive: rows.filter(n => n.type === 'positive').length,
            concern: rows.filter(n => n.type === 'concern').length,
            warning: rows.filter(n => n.type === 'warning' || n.type === 'detention').length,
          },
          items: rows.map(n => toNote(n, forParent)),
        },
      };
    }),
  );
}
