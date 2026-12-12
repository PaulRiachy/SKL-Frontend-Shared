// Blueprint C64 InvoiceRow: unpaid, paid (opens the receipt), selectable (parent checkout).
import type { Meta, StoryObj } from '@storybook/react-native';
import type { FeeItem } from '../../../api/types/fees';
import { InvoiceRow } from './InvoiceRow';

const unpaid: FeeItem = {
  feeId: 'fee-1',
  category: 'bus',
  title: 'School bus — 1st term',
  detail: 'Bus 7 · Achrafieh – Sassine – Badaro',
  amount: 320,
  dueDate: '2026-11-30',
  status: 'unpaid',
  paidOn: null,
  receiptId: null,
  method: null,
};
const paid: FeeItem = {
  ...unpaid,
  feeId: 'fee-2',
  category: 'tuition',
  title: 'Tuition — 1st instalment',
  detail: '2026–2027',
  amount: 1450,
  status: 'paid',
  paidOn: '2026-10-05',
  receiptId: 'rcpt-1074',
  method: 'card',
};

const meta = {
  title: 'Domain/InvoiceRow',
  component: InvoiceRow,
  args: { fee: unpaid },
} satisfies Meta<typeof InvoiceRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unpaid: Story = {};
export const Paid: Story = { args: { fee: paid, onPress: () => {} } };
export const Selected: Story = { args: { selected: true, onToggle: () => {} } };
