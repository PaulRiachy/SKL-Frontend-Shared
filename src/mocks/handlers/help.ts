// §6h Help handler (spec-help.md #111). Localised by Accept-Language; supportCategories for teachers only.
import { endpoints } from '../../api/endpoints';
import { registerMockHandler } from '../../api/transport/mockRegistry';
import { withCaller } from '../auth';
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
          supportCategories: user.roles.includes('teacher') ? ['account', 'technical', 'other'] : undefined,
        },
      };
    }),
  );
}
