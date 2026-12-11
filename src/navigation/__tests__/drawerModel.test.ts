// The drawer as data: CMS groups/order/visibility + app routes + /badges counters.
import type { SidebarGroup } from '../../api/types/config';
import { buildDrawerModel, labelForKey } from '../drawerModel';

const item = (key: string, sortOrder: number, extra: Partial<SidebarGroup['items'][number]> = {}): SidebarGroup['items'][number] => ({
  key,
  icon: 'house',
  label: key.toUpperCase(),
  sortOrder,
  isEnabled: true,
  badgeKey: null,
  ...extra,
});

const sidebar: SidebarGroup[] = [
  { key: 'main', label: null, items: [item('home', 1)] },
  {
    key: 'academics',
    label: 'Academics',
    items: [item('grades', 3), item('agenda', 1, { badgeKey: 'agenda' }), item('homework', 2, { isEnabled: false })],
  },
  { key: 'future', label: 'Future', items: [item('virtualLab', 1)] },
];

describe('buildDrawerModel', () => {
  const known = new Set(['home', 'agenda', 'grades', 'homework']);

  it('keeps known, enabled items in CMS order and drops groups left empty', () => {
    const model = buildDrawerModel(sidebar, known);
    expect(model.map(g => g.key)).toEqual(['main', 'academics']);
    expect(model[1]).toMatchObject({ label: 'Academics' });
    expect(model[1].items.map(i => i.key)).toEqual(['agenda', 'grades']);
  });

  it('hides keys the app does not map (unknown CMS keys)', () => {
    const model = buildDrawerModel(sidebar, known);
    expect(model.flatMap(g => g.items).some(i => i.key === 'virtualLab')).toBe(false);
  });

  it('shows the /badges counter named by badgeKey, and nothing for 0', () => {
    expect(buildDrawerModel(sidebar, known, { agenda: 2, notifications: 0, messages: 1 })[1].items[0].badge).toBe(2);
    expect(buildDrawerModel(sidebar, known, { agenda: 0, notifications: 0, messages: 1 })[1].items[0].badge).toBeUndefined();
    expect(buildDrawerModel(sidebar, known)[1].items[0].badge).toBeUndefined();
  });

  it('is empty without a config', () => {
    expect(buildDrawerModel(undefined, known)).toEqual([]);
  });
});

describe('labelForKey', () => {
  it('finds the CMS label of a route key', () => {
    expect(labelForKey({ sidebar }, 'grades')).toBe('GRADES');
    expect(labelForKey({ sidebar }, 'nope')).toBeUndefined();
    expect(labelForKey(undefined, 'grades')).toBeUndefined();
  });
});
