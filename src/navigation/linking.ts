// Deep links and notification targets (ARCHITECTURE §7).
// - Deep links (C13): only the emailed reset link, `<scheme>://reset-password?email=&token=`, which opens
//   sign-in with the reset sheet (#02). A tapped push (C39) goes through features/push, not a URL.
// - `routeForTarget` maps `notification.target.screen` (a spec screen name) to a drawer key. The map is
//   our proposal (ADR-017): the spec gives only the example "Grades". Unknown screens return null and the
//   caller stays put. For a parent's notification the caller switches the active child first (C24).
import type { LinkingOptions, ParamListBase } from '@react-navigation/native';
import type { NotificationTarget } from '../api/types/notifications';
import type { Role } from '../theme/roleThemes';

export type { NotificationTarget };

export interface RouteTarget {
  /** Drawer route key (a CMS key). */
  name: string;
  params?: Record<string, unknown>;
}

/** Path of the emailed reset link (spec #02: "the emailed link opens the app on the reset form"). */
export const RESET_PASSWORD_PATH = 'reset-password';

/** `scheme` is the app's URL scheme, e.g. `skl-student`. */
export function createLinking(scheme: string): LinkingOptions<ParamListBase> {
  return {
    prefixes: [`${scheme}://`],
    // Root `auth` (AuthStack) → `signIn`; `?email=&token=` arrive as its params. The cast is needed
    // because ParamListBase does not know the nested AuthStack screens.
    config: {
      screens: {
        auth: { screens: { signIn: RESET_PASSWORD_PATH } },
      },
    } as LinkingOptions<ParamListBase>['config'],
  };
}

/** Spec screen name (case-insensitive) → drawer key. Keys missing from an app's drawer are dropped by the caller. */
const TARGET_TO_DRAWER_KEY: Record<string, string> = {
  home: 'home',
  grades: 'grades',
  homework: 'homework',
  agenda: 'agenda',
  materials: 'materials',
  classmaterials: 'materials',
  exams: 'examTimetable',
  examtimetable: 'examTimetable',
  attendance: 'attendance',
  conduct: 'conduct',
  messages: 'messages',
  chat: 'messages',
  announcements: 'news',
  news: 'news',
  timetable: 'timetable',
  calendar: 'calendar',
  reportcards: 'reportCards',
  reportcard: 'reportCards',
  fees: 'fees',
  library: 'library',
  notifications: 'notifications',
  settings: 'settings',
  help: 'help',
  slips: 'slips',
  permissionslips: 'slips',
  meetings: 'meetings',
  documents: 'documents',
  documentrequests: 'documents',
  invigilation: 'examTimetable',
  invigilations: 'examTimetable',
  swaprequests: 'examTimetable',
};

/** Teachers open other keys for some screens (their drawer has no student Homework/Grades/Exams). */
const TEACHER_OVERRIDES: Record<string, string> = {
  homework: 'homeworkReview',
  grades: 'gradebook',
  exams: 'exams',
};

export function routeForTarget(target: NotificationTarget | undefined | null, role?: Role): RouteTarget | null {
  if (!target?.screen) {
    return null;
  }
  const screen = target.screen.replace(/[\s_-]/g, '').toLowerCase();
  const name = (role === 'teacher' ? TEACHER_OVERRIDES[screen] : undefined) ?? TARGET_TO_DRAWER_KEY[screen];
  if (!name) {
    return null;
  }
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(target.params ?? {})) {
    if (typeof v === 'string' || typeof v === 'number') {
      params[k] = String(v);
    }
  }
  return Object.keys(params).length > 0 ? { name, params } : { name };
}
