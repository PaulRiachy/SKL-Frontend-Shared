// Blueprint C64 InvoiceRow: unpaid, part paid, overdue, paid (no receipt button), selectable (parent checkout).
import type { Meta, StoryObj } from '@storybook/react-native';
import type { FeeItem } from '../../../api/types/fees';
import { InvoiceRow } from './InvoiceRow';

const unpaid: FeeItem = {
  feeId: 'fee-1',
  category: 'books',
  title: 'Books & uniform',
  academicYearCode: '2026-2027',
  amountUsd: 320,
  paidAmountUsd: 0,
  remainingAmountUsd: 320,
  dueDate: '2026-11-30',
  status: 'unpaid',
  isOverdue: false,
};
const paid: FeeItem = {
  ...unpaid,
  feeId: 'fee-2',
  category: 'tuition',
  title: 'Tuition — 1st instalment',
  amountUsd: 1450,
  paidAmountUsd: 1450,
  remainingAmountUsd: 0,
  status: 'paid',
};
const partial: FeeItem = { ...unpaid, feeId: 'fee-3', amountUsd: 440, paidAmountUsd: 120, status: 'partial' };
const overdue: FeeItem = { ...unpaid, feeId: 'fee-4', dueDate: '2026-11-01', status: 'overdue', isOverdue: true };

const meta = {
  title: 'Domain/InvoiceRow',
  component: InvoiceRow,
  args: { fee: unpaid },
} satisfies Meta<typeof InvoiceRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unpaid: Story = {};
export const Paid: Story = { args: { fee: paid } };
export const PartPaid: Story = { args: { fee: partial } };
export const Overdue: Story = { args: { fee: overdue } };
export const Selected: Story = { args: { selected: true, onToggle: () => {} } };
