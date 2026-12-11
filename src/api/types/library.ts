// §6n Library (docs/reference/spec-materials-library.md #86, spec-screens.md #29). Digital books only in v1.
import type { Uuid } from './common';

export interface LibraryBook {
  bookId: Uuid;
  title: string;
  author: string;
  fileId: Uuid;
}

/** GET /students/{studentId}/library. No loans or renewals in v1. */
export interface Library {
  digital: LibraryBook[];
}
