// ProgressBar (C37 / C46 helper): accent, subject colour, empty and full.
import type { Meta, StoryObj } from '@storybook/react-native';
import { subjectColors } from '../../../theme';
import { ProgressBar } from './ProgressBar';

const meta = {
  title: 'Primitives/ProgressBar',
  component: ProgressBar,
  args: { value: 0.58 },
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Accent: Story = {};
export const SubjectColour: Story = { args: { value: 0.895, rawColor: subjectColors.Ar } };
export const Empty: Story = { args: { value: 0 } };
export const Full: Story = { args: { value: 1.4 } };
