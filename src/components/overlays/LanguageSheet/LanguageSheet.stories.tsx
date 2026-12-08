// LanguageSheet (sign-in chip, Home hero): open by default.
import type { Meta, StoryObj } from '@storybook/react-native';
import { LanguageSheet } from './LanguageSheet';

const meta = {
  title: 'Overlays/LanguageSheet',
  component: LanguageSheet,
  args: { visible: true, onClose: () => {} },
} satisfies Meta<typeof LanguageSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};
