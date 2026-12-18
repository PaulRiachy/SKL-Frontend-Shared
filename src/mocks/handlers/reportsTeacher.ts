// §6s Teacher reports (spec-teacher-classes-reports.md #109 #110; screen #79; C37, ADR-045).
// Built from the class rosters and the same deterministic averages as the report cards (teacherReportCards.ranked),
// so the ranking agrees with the report-card checklist. `classId` omitted = every class the caller teaches;
// a class they do not teach is 403 CLASS_NOT_ASSIGNED. Students without an average are left out of the ranking.
// export: a short-lived PDF link (the mock link is not a real file, like the report-card PDFs).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import type { GradeBand, StudentPerformance } from '../../api/types/reports';
import { mentionFor } from '../../utils/format';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find } from '../db';
import { listOrEmpty } from '../scenarios';
import { CLASS_STATS } from '../seed/rosters';
import type { SeedUser } from '../seed/types';
import { ranked } from './teacherReportCards';

const BANDS: { label: string; min: number }[] = [
  { label: '16–20', min: 16 },
  { label: '14–16', min: 14 },
  { label: '12–14', min: 12 },
  { label: '10–12', min: 10 },
  { label: '<10', min: -1 },
];

function classesOf(user: SeedUser, classId: string | undefined): { ids: string[] } | { error: MockResult<never> } {
  if (!user.roles.includes('teacher')) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  const mine = [...new Set(db.teachingAssignments.filter(a => a.teacherId === user.id).map(a => a.classId))];
  if (classId) {
    if (!find.class(classId)) {
      return { error: problem(404, 'NOT_FOUND', 'Unknown class') };
    }
    if (!mine.includes(classId)) {
      return { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
    }
    return { ids: [classId] };
  }
  return { ids: mine };
}

export function registerTeacherReportsHandlers(): void {
  registerMockHandler(endpoints.reports.teacher, req =>
    withCaller(req, user => {
      const scope = classesOf(user, req.query.classId ? String(req.query.classId) : undefined);
      if ('error' in scope) {
        return scope.error;
      }
      const rows = scope.ids.flatMap(id => ranked(id).map(r => ({ ...r, classId: id })));
      const gradeDistribution: GradeBand[] = BANDS.map((b, i) => ({
        label: b.label,
        count: rows.filter(r => r.avg >= b.min && (i === 0 || r.avg < BANDS[i - 1].min)).length,
      }));
      const studentPerformance: StudentPerformance[] = [...rows]
        .sort((a, b) => b.avg - a.avg || a.fullName.localeCompare(b.fullName))
        .map((r, i) => ({
          studentId: r.studentId,
          fullName: r.fullName,
          average: Math.round(r.avg * 10) / 10,
          mention: mentionFor(r.avg),
          rank: i + 1,
        }));
      return {
        body: {
          attendanceByClass: listOrEmpty(
            req,
            scope.ids.map(id => ({ classId: id, className: find.class(id)?.name ?? id, rate: CLASS_STATS[id]?.attendanceRate ?? 0 })),
          ),
          gradeDistribution: req.scenario === 'empty' ? BANDS.map(b => ({ label: b.label, count: 0 })) : gradeDistribution,
          studentPerformance: listOrEmpty(req, studentPerformance),
        },
      };
    }),
  );

  registerMockHandler(endpoints.reports.export, req =>
    withCaller(req, user => {
      const classId = req.query.classId ? String(req.query.classId) : undefined;
      const scope = classesOf(user, classId);
      if ('error' in scope) {
        return scope.error;
      }
      const label = classId ? (find.class(classId)?.name ?? classId).replace(/\s+/g, '') : 'AllClasses';
      return {
        body: {
          url: `https://files.alarz.edu.lb/reports/${user.id}_${label}.pdf?sig=mock&exp=600`,
          expiresAt: new Date(mockClock.now().getTime() + 10 * 60_000).toISOString(),
          name: `Report ${label}.pdf`,
        },
      };
    }),
  );
}
