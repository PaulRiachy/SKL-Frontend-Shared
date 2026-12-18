// §6j Report-card handlers, student/parent side (spec-report-cards.md #49–#51, spec-screens #16–#17).
// - list (#49 S P): the current term (locked until TERMS.reportCardReleaseAt, Beirut date) + released cards.
// - detail (#50) and pdf (#51): released snapshots only; before release 403 REPORT_CARD_LOCKED (no preview).
// - Students lose rank/classSize when `rankVisibleToStudents` is off and get the `norank` PDF.
// - `acknowledged*` are parents only. SLOW_PDF_CARDS answer 503 on their first PDF request (retry path).
// - acknowledge (#52, parents): 409 REPORT_CARD_ALREADY_ACKNOWLEDGED (our code, ADR-033), 422 REPORT_CARD_LOCKED before release.
// The teacher side (#53–#55, teacher detail/pdf) is C32: see teacherReportCards.ts (ADR-040).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { AcknowledgeReportCardResponse, ReportCard, ReportCardList, ReportCardPdf, ReportCardSummary } from '../../api/types/reportCards';
import { mentionWire, type Mention } from '../../utils/format';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find } from '../db';
import { listOrEmpty } from '../scenarios';
import { SLOW_PDF_CARDS, type SeedReportCard } from '../seed/reportCards';
import type { SeedUser } from '../seed/types';
import { accessStudent, localeOf, rankHiddenFor } from './access';
import { teacherCardDetail, teacherCardPdf } from './teacherReportCards';
import { REPORT_TERM_LABEL } from './termLabels';

const PDF_LINK_TTL_MS = 10 * 60 * 1000;

const isParent = (user: SeedUser) => user.roles.includes('parent');
const hideRank = rankHiddenFor;

/** Finds a card the caller may open: 404 unknown, 403 NOT_LINKED, 403 REPORT_CARD_LOCKED before release. */
function openCard(user: SeedUser, reportCardId: string): { ok: true; card: SeedReportCard } | { ok: false; error: ReturnType<typeof problem> } {
  const card = db.reportCards.find(c => c.id === reportCardId);
  const locked = db.lockedReportCards.find(c => c.id === reportCardId);
  const studentId = card?.studentId ?? locked?.studentId;
  if (!studentId) {
    return { ok: false, error: problem(404, 'NOT_FOUND', 'Unknown report card') };
  }
  const access = accessStudent(user, studentId);
  if (!access.ok) {
    return { ok: false, error: access.error };
  }
  if (!card) {
    return { ok: false, error: problem(403, 'REPORT_CARD_LOCKED', 'This report card is not released yet') };
  }
  return { ok: true, card };
}

export function registerReportCardsHandlers(): void {
  registerMockHandler(endpoints.reportCards.forStudent, req =>
    withCaller<ReportCardList>(req, user => {
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const locale = localeOf(req.headers);
      const term = db.terms.find(t => t.termId === db.school.activeTermId);
      const items: ReportCardSummary[] = db.reportCards.filter(c => c.studentId === access.student.id).map(c => {
        const row: ReportCardSummary = {
          reportCardId: c.id,
          term: c.term[locale],
          year: c.year,
          class: c.className,
          average: c.generalAverage,
          mention: mentionWire(c.mention) as Mention,
          conduct: mentionWire(c.conduct),
          rank: null,
          classSize: null,
          acknowledged: null,
          acknowledgedBy: null,
          acknowledgedAt: null,
        };
        if (!hideRank(user)) {
          row.rank = c.rank;
          row.classSize = c.classSize;
        }
        if (isParent(user)) {
          row.acknowledged = !!c.acknowledgedBy;
          row.acknowledgedBy = c.acknowledgedBy;
          row.acknowledgedAt = c.acknowledgedAt;
        }
        return row;
      });
      const year = db.school.academicYear.replace('-', '–');
      const current = term
        ? {
            termId: term.termId,
            term: `${REPORT_TERM_LABEL[locale][term.number - 1]} ${year}`,
            // One source with detail/pdf: locked while the card has no released snapshot (the mock clock
            // never reaches the release date; the release job would move it to `reportCards`).
            locked: db.lockedReportCards.some(c => c.studentId === access.student.id && c.termId === term.termId),
            releaseOn: term.reportCardReleaseAt,
          }
        : null;
      return { body: { current: listOrEmpty(req, [current])[0] ?? null, items: listOrEmpty(req, items) } };
    }),
  );

  registerMockHandler(endpoints.reportCards.detail, req =>
    withCaller<ReportCard>(req, user => {
      if (user.roles.includes('teacher')) {
        return teacherCardDetail(user, String(req.path.reportCardId ?? ''), localeOf(req.headers));
      }
      const found = openCard(user, String(req.path.reportCardId ?? ''));
      if (!found.ok) {
        return found.error;
      }
      const c = found.card;
      const locale = localeOf(req.headers);
      const student = find.student(c.studentId);
      const body: ReportCard = {
        id: c.id,
        school: { name: db.school.name, nameAr: db.school.nameAr },
        student: { fullName: student?.fullName ?? '', studentNo: student?.studentNumber ?? '' },
        term: c.term[locale],
        year: c.year,
        class: c.className,
        version: c.version,
        subjects: c.subjects.map(s => ({
          name: find.subject(s.code)?.name ?? s.code,
          subjectId: `sub-${s.code.toLowerCase()}`,
          teacher: s.teacher,
          mark: s.mark,
          classAverage: s.classAverage,
          comment: s.comment,
        })),
        generalAverage: c.generalAverage,
        mention: mentionWire(c.mention) as Mention,
        attendance: c.attendance[locale],
        conduct: mentionWire(c.conduct),
        effort: mentionWire(c.effort),
        homeroom: c.homeroom,
        coordinator: c.coordinator,
        coordinatorApproved: c.coordinatorApproved,
        rank: null,
        classSize: null,
        acknowledged: null,
      };
      if (!hideRank(user)) {
        body.rank = c.rank;
        body.classSize = c.classSize;
      }
      if (isParent(user)) {
        body.acknowledged = !!c.acknowledgedBy;
      }
      return { body };
    }),
  );

  registerMockHandler(endpoints.reportCards.pdf, req =>
    withCaller<ReportCardPdf>(req, user => {
      if (user.roles.includes('teacher')) {
        return teacherCardPdf(user, String(req.path.reportCardId ?? ''));
      }
      const found = openCard(user, String(req.path.reportCardId ?? ''));
      if (!found.ok) {
        return found.error;
      }
      const c = found.card;
      const attempts = (db.reportCardPdfAttempts[c.id] ?? 0) + 1;
      db.reportCardPdfAttempts[c.id] = attempts;
      if (SLOW_PDF_CARDS.includes(c.id) && attempts === 1) {
        return problem(503, 'RENDER_TIMEOUT', 'Rendering the PDF timed out, try again');
      }
      const variant = hideRank(user) ? 'norank' : 'rank';
      const studentNo = find.student(c.studentId)?.studentNumber ?? c.studentId;
      const expiresAt = new Date(mockClock.now().getTime() + PDF_LINK_TTL_MS).toISOString();
      return {
        body: {
          url: `https://files.alarz.edu.lb/report-cards/${c.id}_v${c.version}_${variant}.pdf?sig=mock&exp=600`,
          expiresAt,
          name: `${studentNo.replace('-S-', 'S-')} ${c.className.split(' ')[0]} T${c.term.en[0]}.pdf`,
          contentType: 'application/pdf',
          sizeBytes: 184000,
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.reportCards.acknowledge,
    req =>
      withCaller<AcknowledgeReportCardResponse>(req, user => {
        if (!isParent(user)) {
          return problem(403, 'FORBIDDEN', 'Parents only');
        }
        const found = openCard(user, String(req.path.reportCardId ?? ''));
        if (!found.ok) {
          // Reading a locked card is a 403; signing it is a 422 (spec #52).
          const locked = (found.error.body as { code?: string } | undefined)?.code === 'REPORT_CARD_LOCKED';
          return locked ? problem(422, 'REPORT_CARD_LOCKED', 'This report card is not released yet') : found.error;
        }
        const signer = typeof req.body?.signerName === 'string' ? req.body.signerName.trim() : '';
        if (!signer || req.body?.confirmedRead !== true) {
          return problem(400, 'INVALID_FIELDS', 'signerName and confirmedRead are required');
        }
        const { card } = found;
        if (card.acknowledgedBy) {
          return problem(409, 'REPORT_CARD_ALREADY_ACKNOWLEDGED', 'This report card is already acknowledged');
        }
        const acknowledgedAt = mockClock.now().toISOString();
        card.acknowledgedBy = signer;
        card.acknowledgedAt = acknowledgedAt;
        return { body: { acknowledged: true, acknowledgedBy: signer, acknowledgedAt } };
      }),
    { onErrorScenario: () => problem(409, 'REPORT_CARD_ALREADY_ACKNOWLEDGED', 'This report card is already acknowledged') },
  );
}
