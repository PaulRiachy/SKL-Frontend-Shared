// Library seed (prototype S `library` @1984 libDigital; spec #29 #86): digital books only in v1 (ADR: no
// Borrowed tab, no Renew). Ids follow the spec example (bk-3 Mathematics EB9, bk-7 Le Petit Prince).
// The books open in the Material viewer; their files are demo PDFs open to every signed-in user.
// No native imports (the Postman export loads this in Node).

export interface SeedBook {
  bookId: string;
  title: string;
  author: string;
  fileId: string;
  pages: number;
  sizeBytes: number;
}

export const LIBRARY_BOOKS: SeedBook[] = [
  { bookId: 'bk-3', title: 'Mathematics EB9', author: 'CRDP · official textbook', fileId: 'fil-bk-3', pages: 12, sizeBytes: 2_400_000 },
  { bookId: 'bk-5', title: 'الأيام', author: 'Taha Hussein', fileId: 'fil-bk-5', pages: 10, sizeBytes: 1_100_000 },
  { bookId: 'bk-7', title: 'Le Petit Prince', author: 'Antoine de Saint-Exupéry', fileId: 'fil-bk-7', pages: 8, sizeBytes: 900_000 },
];
