// What a student's profile adds to people.ts (student-app.html `profile` @1819, spec-screens #33 example).
// Contacts come from the guardian links. Health and pickups follow parent-app.html `profiles` @1788 (C28).
import type { Locale } from '../../api/types/common';
import type { AuthorizedPickup, StudentHealth } from '../../api/types/profiles';
import type { GuardianLink } from './types';

type Tr = Record<Locale, string>;

export interface SeedStudentProfile {
  /** After the class name: "Brevet class". */
  classNote: Tr | null;
  officialExam: Tr | null;
  address: Tr;
  health: StudentHealth;
  pickups: AuthorizedPickup[];
}

const ADDRESS: Tr = { en: 'Achrafieh, Beirut', fr: 'Achrafieh, Beyrouth', ar: 'الأشرفية، بيروت' };

export const STUDENT_PROFILES: Record<string, SeedStudentProfile> = {
  'stu-1041': {
    classNote: { en: 'Brevet class', fr: 'Classe du Brevet', ar: 'صف الشهادة المتوسطة' },
    officialExam: { en: 'Brevet · June 2027', fr: 'Brevet · juin 2027', ar: 'الشهادة المتوسطة (البريفيه) · حزيران 2027' },
    address: ADDRESS,
    health: {
      dateOfBirth: '2012-03-14',
      bloodType: 'O+',
      allergies: [],
      medicalNotes: "Mild asthma — inhaler kept at the nurse's office.",
    },
    pickups: [
      { pickupId: 'pk-1', fullName: 'Rania Haddad', relationship: 'Mother', phone: '+9613552781' },
      { pickupId: 'pk-2', fullName: 'Georges Haddad', relationship: 'Grandfather', phone: '+96171330912' },
    ],
  },
  'stu-3188': {
    classNote: null,
    officialExam: null,
    address: ADDRESS,
    health: {
      dateOfBirth: '2015-07-02',
      bloodType: 'A+',
      allergies: ['Peanuts'],
      medicalNotes: "EpiPen kept at the nurse's office and in her school bag.",
    },
    pickups: [
      { pickupId: 'pk-3', fullName: 'Rania Haddad', relationship: 'Mother', phone: '+9613552781' },
      { pickupId: 'pk-4', fullName: 'Georges Haddad', relationship: 'Grandfather', phone: '+96171330912' },
    ],
  },
};

export const RELATIONSHIP: Record<GuardianLink['relationship'], Tr> = {
  father: { en: 'Father', fr: 'Père', ar: 'الأب' },
  mother: { en: 'Mother', fr: 'Mère', ar: 'الأم' },
  guardian: { en: 'Guardian', fr: 'Tuteur', ar: 'وليّ الأمر' },
};
