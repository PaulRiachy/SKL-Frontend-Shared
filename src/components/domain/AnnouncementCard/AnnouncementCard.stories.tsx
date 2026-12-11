// School news card: class post, school post with tag, highlighted with badge, attachments and CTA.
import type { Meta, StoryObj } from '@storybook/react-native';
import type { Announcement } from '../../../api/types/announcements';
import { AnnouncementCard } from './AnnouncementCard';

const classPost: Announcement = {
  id: 'ann-31',
  by: { name: 'Ms. Khoury', detail: 'Maths EB9 B' },
  scope: 'class',
  audienceLabel: 'EB9 B',
  tag: null,
  badge: null,
  isHighlighted: false,
  title: 'Radicals quiz results are in 📊',
  body: 'Class average 14.3/20. Corrections due Monday.',
  attachments: [],
  cta: null,
  status: 'published',
  at: '2026-11-16T07:21:00Z',
};

const meta = {
  title: 'Domain/AnnouncementCard',
  component: AnnouncementCard,
  args: { announcement: classPost, now: new Date('2026-11-16T07:41:00Z'), onOpenAttachment: () => {}, onCta: () => {} },
} satisfies Meta<typeof AnnouncementCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ClassPost: Story = {};
export const SchoolWithTag: Story = {
  args: {
    announcement: {
      ...classPost,
      id: 'ann-30',
      scope: 'school',
      by: { name: 'Al-Arz Administration', detail: '' },
      tag: 'School',
      title: 'Independence Day ceremony — Friday 20 November 🇱🇧',
      body: 'Flag raising and the national anthem at 8:00 in the playground. Full school uniform please.',
      cta: { label: 'Open calendar', targetScreen: 'calendar' },
      at: '2026-11-15T09:00:00Z',
    },
  },
};
export const Highlighted: Story = {
  args: {
    announcement: {
      ...classPost,
      id: 'ann-29',
      scope: 'school',
      by: { name: 'Al-Arz Administration', detail: '' },
      badge: { label: 'Weather', tone: 'warning' },
      isHighlighted: true,
      title: 'Storm alert ⛈️',
      body: 'If the Ministry closes schools due to the storm, Thursday’s classes move online.',
      at: '2026-11-14T15:30:00Z',
    },
  },
};
export const WithAttachments: Story = {
  args: {
    announcement: {
      ...classPost,
      id: 'ann-28',
      by: { name: 'Dr. Rahal', detail: 'Life & Earth Sciences' },
      title: 'Lab safety reminder 🧪',
      body: 'Bring your lab coats for Wednesday’s practical.',
      attachments: [
        { fileId: 'fil-ann-28a', name: 'Lab safety rules.pdf', contentType: 'application/pdf' },
        { fileId: 'fil-ann-28b', name: 'Lab layout.png', contentType: 'image/png' },
      ],
      at: '2026-11-13T11:00:00Z',
    },
  },
};
