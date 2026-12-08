// Blueprint C48 ErrorState: copy by error, reference only for 5xx, retry + help, compact row.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { AppError } from '../../../api/errors';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ErrorState } from './ErrorState';

it('offline: "Check your connection", Try again and Help & support', async () => {
  const onRetry = jest.fn();
  const onHelp = jest.fn();
  await renderWithProviders(
    <ErrorState testID="grades.error" error={new AppError({ kind: 'offline' })} onRetry={onRetry} onHelp={onHelp} />,
  );
  expect(screen.getByRole('header', { name: 'Check your connection' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Help & support' }));
  expect(onHelp).toHaveBeenCalled();
  expect(screen.queryByTestId('grades.error.reference')).toBeNull();
});

it('5xx: server title and the trace id as the reference', async () => {
  await renderWithProviders(
    <ErrorState testID="e" error={new AppError({ kind: 'http', status: 500, code: 'BOOM', traceId: '00-trace-01' })} />,
  );
  expect(screen.getByText('Something went wrong on our side')).toBeOnTheScreen();
  expect(screen.getByTestId('e.reference')).toHaveTextContent('Reference: 00-trace-01');
  expect(screen.queryByText(/BOOM/)).toBeNull();
});

it('Arabic copy for no access', async () => {
  await renderWithProviders(<ErrorState error={new AppError({ kind: 'http', status: 403 })} />, { language: 'ar' });
  expect(screen.getByText('لا يمكنك الوصول إلى هذا')).toBeOnTheScreen();
});

it('compact: one row with Retry, busy while retrying', async () => {
  const onRetry = jest.fn();
  await renderWithProviders(
    <ErrorState compact testID="row" error={new AppError({ kind: 'timeout' })} onRetry={onRetry} retrying />,
  );
  expect(screen.getByText('Something went wrong')).toBeOnTheScreen();
  const retry = screen.getByTestId('row.retry');
  expect(retry).toBeDisabled();
  await fireEvent.press(retry);
  expect(onRetry).not.toHaveBeenCalled();
});
