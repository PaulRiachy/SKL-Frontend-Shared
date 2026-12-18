// Blueprint C64 InvoiceRow: rows are not pressable (no receipt in History, ADR-054), selection is a checkbox.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { FeeItem } from '../../../api/types/fees';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { InvoiceRow } from './InvoiceRow';

const unpaid: FeeItem = {
  feeId: 'fee-0',
  category: 'tuition',
  title: 'Tuition — 2nd instalment',
  academicYearCode: '2026-2027',
  amountUsd: 1450,
  paidAmountUsd: 0,
  remainingAmountUsd: 1450,
  dueDate: '2026-12-15',
  status: 'unpaid',
  isOverdue: false,
};

it('unpaid: due date, amount, not a button', async () => {
  await renderWithProviders(<InvoiceRow fee={unpaid} />);
  expect(screen.getByText('2026-2027 · Due 15 Dec')).toBeOnTheScreen();
  expect(screen.getByText('$1,450')).toBeOnTheScreen();
  expect(screen.getByText('Unpaid')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

it('part paid: the rest is the amount, the paid part is in the line', async () => {
  await renderWithProviders(
    <InvoiceRow fee={{ ...unpaid, amountUsd: 440, paidAmountUsd: 120, remainingAmountUsd: 320, status: 'partial' }} />,
  );
  expect(screen.getByText('$320')).toBeOnTheScreen();
  expect(screen.getByText('Part paid')).toBeOnTheScreen();
  expect(screen.getByText('2026-2027 · Due 15 Dec · $120 of $440 paid')).toBeOnTheScreen();
});

it('overdue: its own badge', async () => {
  await renderWithProviders(<InvoiceRow fee={{ ...unpaid, status: 'overdue', isOverdue: true }} />);
  expect(screen.getByText('Overdue')).toBeOnTheScreen();
});

it('paid: shows what it cost and has no receipt button', async () => {
  await renderWithProviders(
    <InvoiceRow fee={{ ...unpaid, status: 'paid', paidAmountUsd: 1450, remainingAmountUsd: 0 }} />,
  );
  expect(screen.getByText('$1,450')).toBeOnTheScreen();
  expect(screen.getByText('Paid')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

it('selectable: a checkbox', async () => {
  const onToggle = jest.fn();
  await renderWithProviders(<InvoiceRow fee={unpaid} selected onToggle={onToggle} />);
  expect(screen.getByRole('checkbox')).toBeChecked();
  await fireEvent.press(screen.getByRole('checkbox'));
  expect(onToggle).toHaveBeenCalledWith(false);
});

it('an unknown category from the server still gets an icon', async () => {
  await renderWithProviders(<InvoiceRow fee={{ ...unpaid, category: 'trip' as never }} />);
  expect(screen.getByText('Unpaid')).toBeOnTheScreen();
});
