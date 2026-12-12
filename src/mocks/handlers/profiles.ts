// §6r Student profile handler (spec-profiles.md #103, spec-screens #33 #40). One handler, two answers by
// role: health, emergency contacts and pickups are null for the student. #104–#106: C28.
import { endpoints } from '../../api/endpoints';
import { registerMockHandler } from '../../api/transport/mockRegistry';
import type { ProfileContact, StudentProfile } from '../../api/types/profiles';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { listOrEmpty } from '../scenarios';
import { RELATIONSHIP } from '../seed/profiles';
import { accessStudent, localeOf, staffShortName } from './access';

export function registerProfilesHandlers(): void {
  registerMockHandler(endpoints.profiles.student, req =>
    withCaller<StudentProfile>(req, user => {
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const s = access.student;
      const locale = localeOf(req.headers);
      const extra = db.studentProfiles[s.id];
      const account = find.user(s.userId);
      const cls = find.class(s.classId);
      const stats = db.studentStats[s.id];
      const forParent = user.roles.includes('parent') && user.studentId !== s.id;
      const contacts: ProfileContact[] = listOrEmpty(
        req,
        db.guardianLinks
          .filter(l => l.studentId === s.id)
          .flatMap(l => {
            const g = find.user(l.parentUserId);
            return g ? [{ name: g.displayName, relationship: RELATIONSHIP[l.relationship][locale], phone: g.phone }] : [];
          }),
      );
      return {
        headers: { 'cache-control': 'no-store' },
        body: {
          fullName: s.fullName,
          studentNo: s.studentNumber,
          class: [cls?.name, extra?.classNote?.[locale]].filter(Boolean).join(' · '),
          homeroom: staffShortName(cls?.homeroomTeacherId ?? ''),
          termAverage: stats?.termAverage ?? null,
          attendanceRate: stats?.attendancePct ?? 0,
          officialExam: extra?.officialExam?.[locale] ?? null,
          email: account?.email ?? '',
          phone: account?.phone ?? null,
          contacts,
          address: extra?.address[locale] ?? null,
          health: forParent ? (extra?.health ?? null) : null,
          emergencyContacts: forParent ? contacts : null,
          authorizedPickups: forParent ? (extra?.pickups ?? []) : null,
          medicalUpdateRequest: null,
        },
      };
    }),
  );
}
