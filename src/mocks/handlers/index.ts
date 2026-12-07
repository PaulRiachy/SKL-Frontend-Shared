// Every handler module. installMocks() (mocks/index.ts) and the Postman export call this.
import { registerAuthHandlers } from './auth';
import { registerConfigHandlers } from './config';
import { registerFilesHandlers } from './files';
import { registerHelpHandlers } from './help';
import { registerHomeHandlers } from './home';

export function registerAllHandlers(): void {
  registerAuthHandlers();
  registerConfigHandlers();
  registerHomeHandlers();
  registerHelpHandlers();
  registerFilesHandlers();
}
