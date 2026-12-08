// Every handler module. installMocks() (mocks/index.ts) and the Postman export call this.
import { registerAuthHandlers } from './auth';
import { registerConfigHandlers } from './config';
import { registerFilesHandlers } from './files';
import { registerHelpHandlers } from './help';
import { registerHomeHandlers } from './home';
import { registerNotificationsHandlers } from './notifications';
import { registerTimetableHandlers } from './timetable';

export function registerAllHandlers(): void {
  registerAuthHandlers();
  registerConfigHandlers();
  registerHomeHandlers();
  registerTimetableHandlers();
  registerNotificationsHandlers();
  registerHelpHandlers();
  registerFilesHandlers();
}
