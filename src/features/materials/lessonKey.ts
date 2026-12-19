// A stable key for a lesson group. The backend leaves `lessonId` out when materials are not tied to a logged
// lesson, so fall back to the day + subject (one group per subject and day then).
import type { MaterialLessonGroup } from '../../api/types/materials';

export function lessonKey(g: Pick<MaterialLessonGroup, 'lessonId' | 'date' | 'subjectId' | 'subject' | 'period'>): string {
  return g.lessonId ?? [g.date, g.subjectId ?? g.subject, g.period ?? ''].join(':');
}
