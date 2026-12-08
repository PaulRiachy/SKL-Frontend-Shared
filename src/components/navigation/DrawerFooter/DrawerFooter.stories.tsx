// Blueprint C12 DrawerFooter: Log out (press to see the confirmation).
import type { Meta, StoryObj } from '@storybook/react-native';
import { DrawerFooter } from './DrawerFooter';

const meta = {
  title: 'Navigation/DrawerFooter',
  component: DrawerFooter,
  args: { onLogout: () => {} },
} satisfies Meta<typeof DrawerFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
