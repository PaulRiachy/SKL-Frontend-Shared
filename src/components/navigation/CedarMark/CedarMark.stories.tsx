// Decorative cedar watermark (hero) and logo mode (sign-in brand tile).
import type { Meta, StoryObj } from '@storybook/react-native';
import { CedarMark } from './CedarMark';

const meta = { title: 'Navigation/CedarMark', component: CedarMark } satisfies Meta<typeof CedarMark>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Watermark: Story = {};
export const Logo: Story = { args: { logo: true, size: 64 } };
