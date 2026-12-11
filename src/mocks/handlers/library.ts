// §6n Library handler (spec-materials-library.md #86, spec-screens #29). Students only: their own shelf.
// Digital books only in v1 (no loans or renewals). Everyone in the school has the same shelf in the mock.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { Library } from '../../api/types/library';
import { withCaller } from '../auth';
import { db } from '../db';
import { listOrEmpty } from '../scenarios';
import { accessStudent } from './access';

export function registerLibraryHandlers(): void {
  registerMockHandler(endpoints.library.forStudent, req =>
    withCaller<Library>(req, user => {
      if (!user.roles.includes('student')) {
        return problem(403, 'FORBIDDEN', 'The library is for students');
      }
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      return {
        body: {
          digital: listOrEmpty(req, db.libraryBooks).map(b => ({ bookId: b.bookId, title: b.title, author: b.author, fileId: b.fileId })),
        },
      };
    }),
  );
}
