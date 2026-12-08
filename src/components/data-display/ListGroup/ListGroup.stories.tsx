// Blueprint C31 ListGroup + ListRow: settings rows (icon, value, chevron, toggle), fee rows (badge),
// subject rows (avatar), disabled row.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Toggle } from '../../primitives/Toggle';
import { ListGroup } from './ListGroup';

const meta = {
  title: 'Data display/ListGroup',
  component: ListGroup,
  args: {
    label: 'Preferences',
    rows: [
      { key: 'lang', icon: 'book', title: 'Language', value: 'English', chevron: true, onPress: () => {} },
      { key: 'look', icon: 'settings', title: 'Appearance', value: 'System', chevron: true, onPress: () => {} },
    ],
  },
} satisfies Meta<typeof ListGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <Stack gap={6}>
      <ListGroup
        label="Notifications"
        rows={[
          { key: 'hw', icon: 'clipboard-list', title: 'Homework', trailing: <Toggle value accessibilityLabel="Homework" onChange={() => {}} /> },
          { key: 'news', icon: 'newspaper', title: 'School news', subtitle: 'Announcements and events', trailing: <Toggle value={false} accessibilityLabel="School news" onChange={() => {}} /> },
        ]}
      />
      <ListGroup
        label="Fees"
        rows={[
          { key: 't1', icon: 'wallet', title: 'Term 1 tuition', subtitle: 'Paid 12 Sep', value: '$1,200', badge: { label: 'Paid', tone: 'success' } },
          { key: 't2', icon: 'wallet', title: 'Term 2 tuition', subtitle: 'Due 1 Dec', value: '$1,200', badge: { label: 'Unpaid', tone: 'warning' }, chevron: true, onPress: () => {} },
        ]}
      />
      <ListGroup
        rows={[
          { key: 'm', leading: <SubjectAvatar code="M" size={32} />, title: 'Mathematics', value: '17.5', chevron: true, onPress: () => {} },
          { key: 'ar', leading: <SubjectAvatar code="Ar" size={32} />, title: 'اللغة العربية', value: '15', chevron: true, onPress: () => {} },
          { key: 'x', icon: 'lock', title: 'Report card T2', subtitle: 'Available 20 Dec', disabled: true, onPress: () => {} },
        ]}
      />
    </Stack>
  ),
};
