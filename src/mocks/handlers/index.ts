// Every handler module. installMocks() (mocks/index.ts) and the Postman export call this.
import { registerAgendaHandlers } from './agenda';
import { registerAnnouncementsHandlers } from './announcements';
import { registerAttendanceHandlers } from './attendance';
import { registerAuthHandlers } from './auth';
import { registerCalendarHandlers } from './calendar';
import { registerConductHandlers } from './conduct';
import { registerConfigHandlers } from './config';
import { registerExamsHandlers } from './exams';
import { registerFeesHandlers } from './fees';
import { registerFilesHandlers } from './files';
import { registerGradesHandlers } from './grades';
import { registerHelpHandlers } from './help';
import { registerHomeHandlers } from './home';
import { registerHomeworkHandlers } from './homework';
import { registerLibraryHandlers } from './library';
import { registerMaterialsHandlers } from './materials';
import { registerMessagingHandlers } from './messaging';
import { registerNotificationsHandlers } from './notifications';
import { registerProfilesHandlers } from './profiles';
import { registerReportCardsHandlers } from './reportCards';
import { registerSlipsHandlers } from './slips';
import { registerTimetableHandlers } from './timetable';

export function registerAllHandlers(): void {
  registerAuthHandlers();
  registerConfigHandlers();
  registerHomeHandlers();
  registerTimetableHandlers();
  registerCalendarHandlers();
  registerExamsHandlers();
  registerAttendanceHandlers();
  registerAgendaHandlers();
  registerHomeworkHandlers();
  registerGradesHandlers();
  registerReportCardsHandlers();
  registerMaterialsHandlers();
  registerLibraryHandlers();
  registerConductHandlers();
  registerAnnouncementsHandlers();
  registerNotificationsHandlers();
  registerMessagingHandlers();
  registerFeesHandlers();
  registerSlipsHandlers();
  registerProfilesHandlers();
  registerHelpHandlers();
  registerFilesHandlers();
}
