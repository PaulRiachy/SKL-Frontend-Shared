// Blueprint C09 DrawerHeader: student, parent (pressable → Profile), teacher.
import type { Meta, StoryObj } from '@storybook/react-native';
import { DrawerHeader } from './DrawerHeader';

const meta = {
  title: 'Navigation/DrawerHeader',
  component: DrawerHeader,
  args: { initials: 'OH', name: 'Omar Haddad', line2: 'EB9 B · Al-Arz School' },
} satisfies Meta<typeof DrawerHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Student: Story = {};
export const Parent: Story = {
  args: { initials: 'FH', name: 'Mr. Fadi Haddad', line2: 'Parent · 2 children · Al-Arz School', onPress: () => {} },
};
export const Teacher: Story = { args: { initials: 'DK', name: 'Ms. Dana Khoury', line2: 'Mathematics · Al-Arz School' } };
