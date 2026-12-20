// Feature whose backend endpoint is not shipped yet (live and hybrid builds only).
import type { Meta, StoryObj } from '@storybook/react-native';
import { NotAvailableState } from './NotAvailableState';

const meta = { title: 'Feedback/NotAvailableState', component: NotAvailableState } satisfies Meta<typeof NotAvailableState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
