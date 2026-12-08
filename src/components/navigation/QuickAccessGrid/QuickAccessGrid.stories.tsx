// Blueprint C05 QuickAccessGrid: two pages (student tiles), one page centred, badges, loading.
import type { Meta, StoryObj } from '@storybook/react-native';
import { QuickAccessGrid, type QuickAccessItem } from './QuickAccessGrid';

const tiles: QuickAccessItem[] = [
  { key: 'materials', icon: 'book-open', label: 'Class materials' },
  { key: 'agenda', icon: 'notebook-tabs', label: 'Agenda', badge: 3 },
  { key: 'timetable', icon: 'calendar-days', label: 'Timetable' },
  { key: 'homework', icon: 'clipboard-list', label: 'Homework' },
  { key: 'examTimetable', icon: 'file-text', label: 'Exam timetable' },
  { key: 'grades', icon: 'chart-column', label: 'Grades' },
  { key: 'reportCards', icon: 'graduation-cap', label: 'Report cards' },
  { key: 'conduct', icon: 'star', label: 'Conduct notes' },
  { key: 'attendance', icon: 'circle-check', label: 'Attendance' },
  { key: 'library', icon: 'library', label: 'Library' },
  { key: 'calendar', icon: 'calendar', label: 'Calendar' },
  { key: 'messages', icon: 'message-circle', label: 'Messages' },
  { key: 'notifications', icon: 'bell', label: 'Alerts', badge: 2 },
  { key: 'fees', icon: 'wallet', label: 'Fees' },
];

const meta = {
  title: 'Navigation/QuickAccessGrid',
  component: QuickAccessGrid,
  args: { items: tiles, onPress: () => {} },
} satisfies Meta<typeof QuickAccessGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TwoPages: Story = {};
export const OnePageCentred: Story = { args: { items: tiles.slice(0, 6), alignment: 'center' } };
export const Loading: Story = { args: { items: [], loading: true } };
