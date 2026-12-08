// Blueprint C50 OfflineBanner. It follows the real connection: turn on airplane mode (or start the app
// with the mock `offline` scenario) to see it; it says "Back online" for 2 s when the network returns.
import type { Meta, StoryObj } from '@storybook/react-native';
import { OfflineBanner } from './OfflineBanner';

const meta = {
  title: 'Feedback/OfflineBanner',
  component: OfflineBanner,
  args: { lastSyncedAt: '2026-11-16T07:41:00Z' },
} satisfies Meta<typeof OfflineBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Live: Story = {};
