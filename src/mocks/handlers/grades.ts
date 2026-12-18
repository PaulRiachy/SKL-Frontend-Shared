// §6i Grades handlers, student side (spec-grades.md #39–#40, spec-screens #14–#15). S P T (a teacher of the
// class). The real server reads stored averages; the mock derives them from the seed the same way the
// averages job does: subject = weightPct-weighted mean of PUBLISHED, marked assessments (out of 20), general =
// coefficient-weighted mean of the subject averages. Rank/classSize are left out for students when
// `rankVisibleToStudents` is off. The teacher gradebook (#41–#48) lands in C31.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { GradeSubject, PublishedAssessment, StudentGrades, SubjectGrades } from '../../api/types/grades';
import { mentionFor, mentionWire } from '../../utils/format';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { isEmpty } from '../scenarios';
import type { SeedAssessment, SeedSubjectGrades } from '../seed/grades';
import { accessStudentOrTeacher, rankHiddenFor } from './access';

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Published and marked (drafts and empty scores never count, absent ≠ 0). */
export function published(assessments: SeedAssessment[]): (SeedAssessment & { score: number })[] {
  return assessments.filter((a): a is SeedAssessment & { score: number } => !a.draft && a.score !== null);
}

/** Unrounded subject average out of 20, or null without a published mark. */
export function subjectAverage(subject: SeedSubjectGrades): number | null {
  const rows = published(subject.assessments);
  const weight = rows.reduce((s, a) => s + a.weightPct, 0);
  if (!rows.length || weight === 0) {
    return null;
  }
  return rows.reduce((s, a) => s + (a.score / a.max) * 20 * a.weightPct, 0) / weight;
}

/** Unrounded coefficient-weighted general average, or null. */
export function generalAverage(subjects: SeedSubjectGrades[]): number | null {
  let sum = 0;
  let coef = 0;
  for (const subject of subjects) {
    const avg = subjectAverage(subject);
    if (avg !== null && subject.coefficient > 0) {
      sum += avg * subject.coefficient;
      coef += subject.coefficient;
    }
  }
  return coef ? sum / coef : null;
}

function teacherOf(classId: string, code: string): string {
  const assignment = db.teachingAssignments.find(a => a.classId === classId && a.subjectCode === code);
  return (assignment && find.user(assignment.teacherId)?.displayName) ?? '';
}

export function registerGradesHandlers(): void {
  registerMockHandler(endpoints.grades.forStudent, req =>
    withCaller<StudentGrades>(req, user => {
      const access = accessStudentOrTeacher(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const term = db.terms.find(t => t.termId === termId);
      if (!term) {
        return problem(404, 'NOT_FOUND', 'Unknown term');
      }
      const student = access.student;
      const seeded = isEmpty(req) ? [] : (db.grades[student.id]?.[termId] ?? []);
      const history = db.termHistory[student.id];
      // The seeded history is the terms before the 1st term 2026–2027; later terms add the earlier
      // terms of this year (ADR-023: `trend` = the terms before the one asked for).
      const earlier = db.terms
        .filter(t => t.number < term.number)
        .map(t => ({ term: `${find.class(student.classId)?.grade ?? ''} T${t.number}`, avg: generalAverage(db.grades[student.id]?.[t.termId] ?? []) }))
        .filter((t): t is { term: string; avg: number } => t.avg !== null)
        .map(t => ({ term: t.term, average: round1(t.avg) }));
      const trend = [...(history?.trend ?? []), ...earlier];
      const general = generalAverage(seeded);
      const subjects: GradeSubject[] = seeded.map(s => {
        const avg = subjectAverage(s);
        return {
          subjectId: s.subjectId,
          name: find.subject(s.code)?.name ?? s.code,
          code: s.code,
          teacher: teacherOf(student.classId, s.code),
          average: avg === null ? null : round1(avg),
          mention: avg === null ? null : (mentionWire(mentionFor(round1(avg))) as GradeSubject['mention']),
          marks: published(s.assessments).length,
          coefficient: s.coefficient,
        };
      });
      const last = trend[trend.length - 1];
      const rank = history?.rank[termId];
      const body: StudentGrades = {
        generalAverage: general === null ? null : round1(general),
        mention: general === null ? null : (mentionWire(mentionFor(round1(general))) as StudentGrades['mention']),
        calculationStatus: general === null ? 'pendingCalculation' : 'ready',
        deltaFromLastTerm: general !== null && last ? round1(round1(general) - last.average) : null,
        trend: isEmpty(req) ? [] : trend,
        subjects,
        rank: null,
        classSize: null,
      };
      const classSize = find.class(student.classId)?.studentsCount;
      if (general !== null && rank !== undefined && classSize !== undefined && !rankHiddenFor(user)) {
        body.rank = rank;
        body.classSize = classSize;
      }
      return { body };
    }),
  );

  registerMockHandler(endpoints.grades.subject, req =>
    withCaller<SubjectGrades>(req, user => {
      const access = accessStudentOrTeacher(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const student = access.student;
      const subject = db.grades[student.id]?.[termId]?.find(s => s.subjectId === String(req.path.subjectId));
      if (!subject) {
        return problem(404, 'NOT_FOUND', 'Subject not taught to this class');
      }
      const avg = isEmpty(req) ? null : subjectAverage(subject);
      const assessments: PublishedAssessment[] = published(subject.assessments)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(a => ({
          assessmentId: a.id,
          name: a.name,
          type: a.type,
          weightPct: a.weightPct,
          date: a.date,
          score: a.score,
          max: a.max,
          outOf20: round1((a.score / a.max) * 20),
        }));
      return {
        body: {
          subject: find.subject(subject.code)?.name ?? subject.code,
          teacher: teacherOf(student.classId, subject.code),
          average: avg === null ? null : round1(avg),
          mention: avg === null ? null : (mentionWire(mentionFor(round1(avg))) as GradeSubject['mention']),
          assessments: isEmpty(req) ? [] : assessments,
          calculationStatus: avg === null ? 'pendingCalculation' : 'ready',
        },
      };
    }),
  );
}
