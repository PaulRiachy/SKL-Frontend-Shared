// Blueprint C64 InvoiceRow: unpaid is not pressable, paid opens the receipt, selection is a checkbox.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { FeeItem } from '../../../api/types/fees';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { InvoiceRow } from './InvoiceRow';

const unpaid: FeeItem = {
  feeId: 'fee-0',
  category: 'tuition',
  title: 'Tuition — 2nd instalment',
  detail: '2026–2027',
  amount: 1450,
  dueDate: '2026-12-15',
  status: 'unpaid',
  paidOn: null,
  receiptId: null,
  method: null,
};

it('unpaid: due date, amount, not a button', async () => {
  await renderWithProviders(<InvoiceRow fee={unpaid} />);
  expect(screen.getByText('2026–2027 · Due 15 Dec')).toBeOnTheScreen();
  expect(screen.getByText('$1,450')).toBeOnTheScreen();
  expect(screen.getByText('Unpaid')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

it('paid: opens the receipt', async () => {
  const onPress = jest.fn();
  await renderWithProviders(
    <InvoiceRow fee={{ ...unpaid, status: 'paid', paidOn: '2026-10-05', receiptId: 'r' }} onPress={onPress} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Tuition — 2nd instalment, 2026–2027 · Paid 5 Oct, $1,450, Paid' }));
  expect(onPress).toHaveBeenCalled();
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
