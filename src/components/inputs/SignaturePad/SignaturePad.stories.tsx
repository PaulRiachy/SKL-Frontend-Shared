// Blueprint C16 SignaturePad: empty (draw on it, Clear empties it), disabled.
import type { Meta, StoryObj } from '@storybook/react-native';
import { SignaturePad } from './SignaturePad';

const meta = {
  title: 'Inputs/SignaturePad',
  component: SignaturePad,
} satisfies Meta<typeof SignaturePad>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Disabled: Story = { args: { disabled: true } };
