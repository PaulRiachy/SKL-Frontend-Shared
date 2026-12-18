// Users for each role, students, guardian links and teaching assignments
// (prototype-data.md "Demo identities"). Demo logins: any password of 6+ characters.
import type { GuardianLink, SeedStudent, SeedUser, TeachingAssignment } from './types';

/** The demo logins, one per role (also shown in API-LAYER §4). */
export const DEMO_LOGINS = {
  student: 'o.haddad@alarz.edu.lb',
  parent: 'haddad.family@gmail.com',
  teacher: 'd.khoury@alarz.edu.lb',
  /** 423 ACCOUNT_LOCKED. */
  locked: 'locked@alarz.edu.lb',
  /** 403 ACCOUNT_FORBIDDEN. */
  disabled: 'disabled@alarz.edu.lb',
} as const;

const teacher = (id: string, fullName: string, displayName: string, email: string, phone: string): SeedUser => ({
  id,
  email,
  status: 'active',
  roles: ['teacher'],
  fullName,
  displayName,
  phone,
});

export const USERS: SeedUser[] = [
  {
    id: 'u-1041',
    email: DEMO_LOGINS.student,
    status: 'active',
    roles: ['student'],
    fullName: 'Omar Haddad',
    displayName: 'Omar Haddad',
    phone: '+96170204041',
    studentId: 'stu-1041',
  },
  {
    id: 'u-3188',
    email: 'm.haddad@alarz.edu.lb',
    status: 'active',
    roles: ['student'],
    fullName: 'Maya Haddad',
    displayName: 'Maya Haddad',
    phone: '+96170203188',
    studentId: 'stu-3188',
  },
  {
    id: 'u-201',
    email: DEMO_LOGINS.parent,
    status: 'active',
    roles: ['parent'],
    fullName: 'Fadi Haddad',
    displayName: 'Mr. Fadi Haddad',
    phone: '+9613445908',
  },
  {
    id: 'u-202',
    email: 'rania.haddad@gmail.com',
    status: 'active',
    roles: ['parent'],
    fullName: 'Rania Haddad',
    displayName: 'Mrs. Rania Haddad',
    phone: '+9613552781',
  },
  {
    ...teacher('u-301', 'Dana Khoury', 'Ms. Dana Khoury', DEMO_LOGINS.teacher, '+96171301301'),
    homeroomClassId: 'cls-eb9b',
  },
  teacher('u-302', 'Bilal Itani', 'Mr. Bilal Itani', 'b.itani@alarz.edu.lb', '+96171301302'),
  { ...teacher('u-303', 'Sami Daccache', 'Mr. Sami Daccache', 's.daccache@alarz.edu.lb', '+96171301303'), homeroomClassId: 'cls-eb9a' },
  teacher('u-304', 'Lara Zein', 'Ms. Lara Zein', 'l.zein@alarz.edu.lb', '+96171301304'),
  teacher('u-305', 'Karim Aoun', 'Mr. Karim Aoun', 'k.aoun@alarz.edu.lb', '+96171301305'),
  teacher('u-306', 'Hana Rahal', 'Dr. Hana Rahal', 'h.rahal@alarz.edu.lb', '+96171301306'),
  { ...teacher('u-307', 'Rita Salameh', 'Ms. Rita Salameh', 'r.salameh@alarz.edu.lb', '+96171301307'), homeroomClassId: 'cls-s1b' },
  teacher('u-308', 'Georges Nehme', 'Mr. Georges Nehme', 'g.nehme@alarz.edu.lb', '+96171301308'),
  teacher('u-309', 'Joelle Nassif', 'Ms. Joelle Nassif', 'j.nassif@alarz.edu.lb', '+96171301309'),
  teacher('u-310', 'Samar Hamdan', 'Ms. Samar Hamdan', 's.hamdan@alarz.edu.lb', '+96171301310'),
  { ...teacher('u-311', 'Carole Abi Nader', 'Ms. Carole Abi Nader', 'c.abinader@alarz.edu.lb', '+96171301311'), homeroomClassId: 'cls-eb6a' },
  teacher('u-312', 'Rima Sfeir', 'Ms. Rima Sfeir', 'r.sfeir@alarz.edu.lb', '+96171301312'),
  {
    id: 'u-900',
    email: DEMO_LOGINS.locked,
    status: 'locked',
    roles: ['parent'],
    fullName: 'Locked Account',
    displayName: 'Locked Account',
    phone: '+9613000900',
  },
  {
    id: 'u-901',
    email: DEMO_LOGINS.disabled,
    status: 'disabled',
    roles: ['student'],
    fullName: 'Disabled Account',
    displayName: 'Disabled Account',
    phone: '+9613000901',
  },
];

export const STUDENTS: SeedStudent[] = [
  {
    id: 'stu-1041',
    userId: 'u-1041',
    fullName: 'Omar Haddad',
    firstName: 'Omar',
    classId: 'cls-eb9b',
    studentNumber: 'ARZ-S-1041',
    avatarColor: '#0f9d8f',
  },
  {
    id: 'stu-3188',
    userId: 'u-3188',
    fullName: 'Maya Haddad',
    firstName: 'Maya',
    classId: 'cls-eb6a',
    studentNumber: 'ARZ-S-3188',
    avatarColor: '#7c3aed',
  },
];

export const GUARDIAN_LINKS: GuardianLink[] = [
  { parentUserId: 'u-201', studentId: 'stu-1041', relationship: 'father', isPrimary: true },
  { parentUserId: 'u-201', studentId: 'stu-3188', relationship: 'father', isPrimary: false },
  { parentUserId: 'u-202', studentId: 'stu-1041', relationship: 'mother', isPrimary: true },
  { parentUserId: 'u-202', studentId: 'stu-3188', relationship: 'mother', isPrimary: false },
];

const EB9 = ['cls-eb9b', 'cls-eb9a'];
const eb9 = (teacherId: string, subjectCode: string): TeachingAssignment[] =>
  EB9.map(classId => ({ teacherId, classId, subjectCode }));

export const TEACHING_ASSIGNMENTS: TeachingAssignment[] = [
  // Ms. Khoury: Maths EB9 B, EB9 A and S1 B (prototype `classes`).
  ...eb9('u-301', 'M'),
  { teacherId: 'u-301', classId: 'cls-s1b', subjectCode: 'M' },
  // C43 (ADR-052): the demo teacher also gives Physics to S1 B, so one class has two of her courses.
  { teacherId: 'u-301', classId: 'cls-s1b', subjectCode: 'Ph' },
  ...eb9('u-302', 'Ar'),
  ...eb9('u-303', 'Fr'),
  ...eb9('u-304', 'En'),
  ...eb9('u-305', 'Ph'),
  ...eb9('u-306', 'Bi'),
  ...eb9('u-307', 'Hi'),
  ...eb9('u-308', 'PE'),
  { teacherId: 'u-309', classId: 'cls-eb6a', subjectCode: 'M6' },
  { teacherId: 'u-310', classId: 'cls-eb6a', subjectCode: 'Ar6' },
  { teacherId: 'u-311', classId: 'cls-eb6a', subjectCode: 'Fr6' },
  { teacherId: 'u-304', classId: 'cls-eb6a', subjectCode: 'En6' },
  { teacherId: 'u-306', classId: 'cls-eb6a', subjectCode: 'Sc6' },
  { teacherId: 'u-312', classId: 'cls-eb6a', subjectCode: 'Art' },
];
