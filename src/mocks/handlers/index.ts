// Every handler module. installMocks() (mocks/index.ts) and the Postman export call this.
import { registerAgendaHandlers } from './agenda';
import { registerAttendanceHandlers } from './attendance';
import { registerAuthHandlers } from './auth';
import { registerCalendarHandlers } from './calendar';
import { registerConfigHandlers } from './config';
import { registerExamsHandlers } from './exams';
import { registerFilesHandlers } from './files';
import { registerHelpHandlers } from './help';
import { registerHomeHandlers } from './home';
import { registerHomeworkHandlers } from './homework';
import { registerNotificationsHandlers } from './notifications';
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
  registerNotificationsHandlers();
  registerHelpHandlers();
  registerFilesHandlers();
}
