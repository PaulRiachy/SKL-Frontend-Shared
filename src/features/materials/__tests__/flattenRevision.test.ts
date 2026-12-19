// The backend answers view=revision with `groups` by subject and `items: null`.
import { flattenRevision } from '../api';
import type { MaterialItem, MaterialsResponse } from '../../../api/types/materials';

const item = (id: string): MaterialItem => ({ materialId: id, title: id, kind: 'link', isNew: false });
const page: MaterialsResponse = {
  groups: [
    { date: '2026-12-18', subject: 'Mathematics', absent: false, items: [item('a'), item('b')] },
    { date: '2026-12-10', subject: 'Physics', absent: false, items: [item('c')] },
  ],
  items: null,
};

it('flattens revision groups into items', () => {
  const out = flattenRevision(page, 'revision');
  expect(out.items?.map(i => i.materialId)).toEqual(['a', 'b', 'c']);
  expect(out.groups).toEqual([]);
});

it('leaves a page that already has items, and the other views, alone', () => {
  const flat = { items: [item('x')] };
  expect(flattenRevision(flat, 'revision')).toBe(flat);
  expect(flattenRevision(page, 'lessons')).toBe(page);
});
