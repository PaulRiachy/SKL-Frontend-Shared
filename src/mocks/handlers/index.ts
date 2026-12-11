// Every handler module. installMocks() (mocks/index.ts) and the Postman export call this.
import { registerAgendaHandlers } from './agenda';
import { registerAttendanceHandlers } from './attendance';
import { registerAuthHandlers } from './auth';
import { registerCalendarHandlers } from './calendar';
import { registerConfigHandlers } from './config';
import { registerExamsHandlers } from './exams';
import { registerFilesHandlers } from './files';
import { registerGradesHandlers } from './grades';
import { registerHelpHandlers } from './help';
import { registerHomeHandlers } from './home';
import { registerHomeworkHandlers } from './homework';
import { registerLibraryHandlers } from './library';
import { registerMaterialsHandlers } from './materials';
import { registerNotificationsHandlers } from './notifications';
import { registerReportCardsHandlers } from './reportCards';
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
  registerNotificationsHandlers();
  registerHelpHandlers();
  registerFilesHandlers();
}
