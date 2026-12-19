import type { NotificationItem } from '../../../api/types/notifications';
import { filterNotifications } from '../screens/NotificationsScreen';

const n = (id: string, type: NotificationItem['type'], read: boolean) => ({ id, type, read }) as NotificationItem;
const items = [n('1', 'grade', false), n('2', 'news', true), n('3', 'chat', false), n('4', 'fee', true)];

describe('filterNotifications', () => {
  it('keeps everything for all', () => expect(filterNotifications(items, 'all')).toHaveLength(4));
  it('keeps unread only', () => expect(filterNotifications(items, 'unread').map(i => i.id)).toEqual(['1', '3']));
  it('groups by category', () => {
    expect(filterNotifications(items, 'academic').map(i => i.id)).toEqual(['1']);
    expect(filterNotifications(items, 'school').map(i => i.id)).toEqual(['2']);
    expect(filterNotifications(items, 'messages').map(i => i.id)).toEqual(['3']);
    expect(filterNotifications(items, 'admin').map(i => i.id)).toEqual(['4']);
  });
});
