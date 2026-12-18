// §6h Help handler (spec-help.md #111). Localised by Accept-Language; supportCategories for teachers only.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import { SUPPORT_SUBJECT_MAX, SUPPORT_TEXT_MAX } from '../../api/types/help';
import { withCaller } from '../auth';
import { db, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import { helpContent } from '../seed/help';
import { localeOf } from './access';

export function registerHelpHandlers(): void {
  registerMockHandler(endpoints.help.get, req =>
    withCaller(req, user => {
      const content = helpContent(localeOf(req.headers));
      return {
        body: {
          ...content,
          faqs: listOrEmpty(req, content.faqs),
          supportCategories: user.roles.includes('teacher') ? ['account', 'technical', 'other'] : null,
        },
      };
    }),
  );

  // #112: teachers only. 422 field errors; 429 after 3 requests in an hour (our code RATE_LIMITED, ADR-045).
  registerMockHandler(endpoints.help.contactSupport, req =>
    withCaller(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const b = req.body;
      const errors: Record<string, string[]> = {};
      if (!['account', 'technical', 'other'].includes(b.category)) {
        errors.category = ['Pick a category'];
      }
      const subject = typeof b.subject === 'string' ? b.subject.trim() : '';
      const text = typeof b.text === 'string' ? b.text.trim() : '';
      if (!subject || subject.length > SUPPORT_SUBJECT_MAX) {
        errors.subject = [`Subject is required (max ${SUPPORT_SUBJECT_MAX})`];
      }
      if (!text || text.length > SUPPORT_TEXT_MAX) {
        errors.text = [`Describe the issue (max ${SUPPORT_TEXT_MAX})`];
      }
      if (Object.keys(errors).length > 0) {
        return problem(422, 'INVALID_FIELDS', 'Check the form', errors);
      }
      const now = Date.now();
      const recent = (db.supportLog[user.id] ?? []).filter(t => now - t < 3_600_000);
      if (recent.length >= 3) {
        return problem(429, 'RATE_LIMITED', 'Too many requests, try again later');
      }
      db.supportLog[user.id] = [...recent, now];
      return { status: 201, body: { id: nextId('support'), status: 'open' as const } };
    }),
  );
}
