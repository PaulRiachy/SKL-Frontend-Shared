// Quick-access tiles from the CMS: unknown and disabled keys hidden, sorted, badges from GET /badges.
import type { Badges, CmsNavItem, QuickAccessConfig } from '../../api/types/config';
import { buildQuickAccessModel, DEFAULT_QUICK_ACCESS } from '../quickAccessModel';

const item = (key: string, sortOrder: number, extra: Partial<CmsNavItem> = {}): CmsNavItem => ({
  key,
  icon: 'book',
  label: key,
  sortOrder,
  isEnabled: true,
  badgeKey: null,
  ...extra,
});

const config: QuickAccessConfig = {
  columns: 4,
  rowsPerPage: 2,
  alignment: 'center',
  items: [
    item('homework', 2, { badgeKey: 'agenda' }),
    item('agenda', 1, { badgeKey: 'notifications' }),
    item('mystery', 0),
    item('fees', 3, { isEnabled: false }),
  ],
};

it('keeps known, enabled items in CMS order with their badges', () => {
  const badges = { agenda: 4, notifications: 0, messages: 1 } as unknown as Badges;
  const model = buildQuickAccessModel(config, new Set(['homework', 'agenda', 'fees']), badges);
  expect(model.items.map(i => i.key)).toEqual(['agenda', 'homework']);
  expect(model.items[0].badge).toBeUndefined(); // 0 = no badge
  expect(model.items[1].badge).toBe(4);
  expect(model.alignment).toBe('center');
});

it('falls back to 4 × 2 with no config', () => {
  const model = buildQuickAccessModel(undefined, new Set());
  expect(model).toEqual({ ...DEFAULT_QUICK_ACCESS, items: [] });
});

it('ignores a zero or negative grid size', () => {
  const model = buildQuickAccessModel({ ...config, columns: 0, rowsPerPage: -1 }, new Set());
  expect(model.columns).toBe(4);
  expect(model.rowsPerPage).toBe(2);
});
