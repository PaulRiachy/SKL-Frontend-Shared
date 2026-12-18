// §6r Student profile handler (spec-profiles.md #103, spec-screens #33 #40). One handler, two answers by
// role: health, emergency contacts and pickups are null for the student. #104–#106 (C28, ADR-036): parents ask the
// nurse for a review and add or remove authorised pickups.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import {
  PICKUP_TEXT_MAX,
  type MedicalUpdateCreated,
  type PickupCreated,
  type ProfileContact,
  type StudentProfile,
} from '../../api/types/profiles';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { normalizePhone } from '../../utils/phone';
import { db, find, nextId } from '../db';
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
          authorizedPickups: forParent ? listOrEmpty(req, extra?.pickups ?? []) : null,
          medicalUpdateRequest: forParent ? (db.medicalUpdates[s.id] ?? null) : null,
        },
      };
    }),
  );
  registerMockHandler(endpoints.profiles.requestMedicalUpdate, req =>
    withCaller<MedicalUpdateCreated>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      if (req.body?.requestType !== 'profileReview') {
        return problem(400, 'INVALID_FIELDS', 'Bad request type', { requestType: ['Must be profileReview.'] });
      }
      const id = access.student.id;
      if (db.medicalUpdates[id]) {
        return problem(409, 'MEDICAL_REVIEW_OPEN', 'A review request is already open');
      }
      const requestId = nextId('med');
      db.medicalUpdates[id] = { requestId, status: 'submitted', requestedAt: mockClock.now().toISOString() };
      return { status: 201, body: { requestId, status: 'submitted' } };
    }),
  );

  registerMockHandler(endpoints.profiles.addPickup, req =>
    withCaller<PickupCreated>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const fullName = req.body?.fullName?.trim() ?? '';
      const relationship = req.body?.relationship?.trim() ?? '';
      const phone = normalizePhone(req.body?.phone ?? '');
      const fieldErrors: Record<string, string[]> = {};
      if (!fullName || fullName.length > PICKUP_TEXT_MAX) {
        fieldErrors.fullName = [`Required, at most ${PICKUP_TEXT_MAX} characters.`];
      }
      if (!relationship || relationship.length > PICKUP_TEXT_MAX) {
        fieldErrors.relationship = [`Required, at most ${PICKUP_TEXT_MAX} characters.`];
      }
      if (!phone) {
        fieldErrors.phone = ['Must be a phone number in international format.'];
      }
      if (!phone || Object.keys(fieldErrors).length) {
        return problem(400, 'INVALID_FIELDS', 'Bad pickup', fieldErrors);
      }
      const extra = db.studentProfiles[access.student.id];
      if (!extra) {
        return problem(404, 'NOT_FOUND', 'No profile');
      }
      const taken = extra.pickups.some(
        p => p.phone === phone || p.fullName.toLowerCase() === fullName.toLowerCase(),
      );
      if (taken) {
        return problem(409, 'PICKUP_DUPLICATE', 'This person is already on the list');
      }
      const pickupId = nextId('pk');
      extra.pickups.push({ pickupId, fullName, relationship, phone });
      return { status: 201, body: { pickupId, fullName } };
    }),
  );

  registerMockHandler(endpoints.profiles.removePickup, req =>
    withCaller<void>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const extra = db.studentProfiles[access.student.id];
      const at = extra?.pickups.findIndex(p => p.pickupId === String(req.path.pickupId ?? '')) ?? -1;
      if (!extra || at < 0) {
        return problem(404, 'NOT_FOUND', 'No such pickup');
      }
      extra.pickups.splice(at, 1);
      return { status: 204 };
    }),
  );
}

