// AppearanceSheet (Settings, Profile): open by default.
import type { Meta, StoryObj } from '@storybook/react-native';
import { AppearanceSheet } from './AppearanceSheet';

const meta = {
  title: 'Overlays/AppearanceSheet',
  component: AppearanceSheet,
  args: { visible: true, onClose: () => {} },
} satisfies Meta<typeof AppearanceSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};
