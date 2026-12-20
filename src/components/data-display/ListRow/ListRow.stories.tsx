// Blueprint C31 ListRow: title/subtitle, icon tile, value, badge, chevron, trailing node, disabled.
import type { Meta, StoryObj } from '@storybook/react-native';
import { ListRow } from './ListRow';

const meta = {
  title: 'DataDisplay/ListRow',
  component: ListRow,
  args: { title: 'Term 1 tuition', subtitle: 'Due 30 Nov', icon: 'wallet', value: '$450', chevron: true, onPress: () => {} },
} satisfies Meta<typeof ListRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithBadge: Story = {
  args: { value: undefined, badge: { label: 'Paid', tone: 'success' } },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const ReadOnly: Story = {
  args: { onPress: undefined, chevron: false },
};
