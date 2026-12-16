// Class rosters for the teacher app (C29, spec #108; ADR-037). Roster-only rows: they are NOT full students
// (no user, no grades), so the student/parent handlers are untouched. The first names per class are the
// prototype's (teacher-app.html `rosters`), padded to the class `studentsCount`. Omar keeps his real id.
// `todayAttendance` is the day's status (gate check-in or the first roll call): null = not known yet.
import type { RosterAttendance } from '../../api/types/teacherClasses';

export interface SeedRosterRow {
  studentId: string;
  fullName: string;
  todayAttendance: RosterAttendance | null;
}

export interface SeedClassStats {
  classAvg: number | null;
  attendanceRate: number;
  assignmentsCount: number;
  publishedAssessments: number;
}

type Row = [fullName: string, status?: RosterAttendance | null, studentId?: string];

const EB9B: Row[] = [
  ['Aya Hassan'],
  ['Karim Mansour'],
  ['Lina Tannous', 'late'],
  ['Nour Bishara', 'absent'],
  ['Omar Haddad', 'present', 'stu-1041'],
  ['Rana Saad'],
  ['Sami Farah'],
  ['Tala Aoun'],
  ['Adam Khoury'],
  ['Celine Haddad'],
  ['Charbel Rizk'],
  ['Christa Abboud'],
  ['Elie Gemayel'],
  ['Hadi Chahine'],
  ['Jana Moussa'],
  ['Joy Karam'],
  ['Joseph Sfeir'],
  ['Layal Haber'],
  ['Marc Daher', 'excused'],
  ['Mira Azar'],
  ['Nadim Saliba'],
  ['Perla Nakhle'],
  ['Rayan Hobeika'],
  ['Reem Osman'],
  ['Serge Bou Khalil'],
  ['Sara Atallah'],
  ['Tony Fakhoury'],
  ['Yasmina Harb'],
];

const EB9A: Row[] = [
  ['Bassam Khalil'],
  ['Dana Fares'],
  ['Elias Murr'],
  ['Farah Nassar', 'late'],
  ['Ghassan Rizk'],
  ['Hoda Sleiman'],
  ['Ziad Karam', 'absent'],
  ['Alain Bassil'],
  ['Carine Aoun'],
  ['Fadi Sarkis'],
  ['Georges Tabet'],
  ['Hiba Mrad'],
  ['Jad Kanaan'],
  ['Karen Khater'],
  ['Lea Maalouf'],
  ['Majd Hamdan'],
  ['Maria Chidiac'],
  ['Nabil Zgheib'],
  ['Nayla Ghanem'],
  ['Paul Rahme'],
  ['Rita Hayek'],
  ['Samer Issa'],
  ['Stephanie Kassab'],
  ['Tarek Yazbek'],
  ['Wael Najjar'],
  ['Zeina Halabi'],
];

const S1B: Row[] = [
  ['Amir Chami'],
  ['Carla Obeid'],
  ['Jad Habib'],
  ['Maya Zoghbi'],
  ['Rami Daou', 'late'],
  ['Yara Sabbagh'],
  ['Anthony Boutros'],
  ['Bechara Feghali'],
  ['Christelle Medawar'],
  ['Dima Akl'],
  ['Elissa Wehbe'],
  ['Fouad Nehme'],
  ['Ghadi Sakr'],
  ['Joanna Matar'],
  ['Karim Assaf'],
  ['Lara Daccache'],
  ['Michel Ayoub'],
  ['Nour Hajj'],
  ['Ralph Khalife'],
  ['Rania Jaber'],
  ['Salim Torbey'],
  ['Tania Kfoury'],
  ['Walid Zein'],
  ['Yorgo Massoud'],
];

function build(prefix: string, rows: Row[]): SeedRosterRow[] {
  return rows
    .map(([fullName, status, studentId], i) => ({
      studentId: studentId ?? `stu-${prefix}${String(i + 1).padStart(2, '0')}`,
      fullName,
      todayAttendance: status === undefined ? 'present' : status,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'en'));
}

/** classId → roster, alphabetical; the roll number is the 1-based position. */
export const ROSTERS: Record<string, SeedRosterRow[]> = {
  'cls-eb9b': build('9b', EB9B),
  'cls-eb9a': build('9a', EB9A),
  'cls-s1b': build('s1', S1B),
};

/** Per class, the subject teacher's numbers (prototype `classes` / `grades`; EB9 B = the spec example). */
export const CLASS_STATS: Record<string, SeedClassStats> = {
  'cls-eb9b': { classAvg: 13.9, attendanceRate: 96, assignmentsCount: 4, publishedAssessments: 3 },
  'cls-eb9a': { classAvg: 12.6, attendanceRate: 94, assignmentsCount: 4, publishedAssessments: 3 },
  'cls-s1b': { classAvg: 14.4, attendanceRate: 97, assignmentsCount: 3, publishedAssessments: 3 },
};
