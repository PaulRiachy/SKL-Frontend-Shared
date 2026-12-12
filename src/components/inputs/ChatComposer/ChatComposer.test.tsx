// Blueprint C20 ChatComposer: send disabled when empty / rate limited, typing, counter near the limit.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ChatComposer } from './ChatComposer';

it('empty: send disabled; typing enables it', async () => {
  const onSend = jest.fn();
  const onChange = jest.fn();
  const { rerender } = await renderWithProviders(<ChatComposer value="" onChange={onChange} onSend={onSend} />);
  expect(screen.getByTestId('chat.composer.send')).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Message'), 'Hi');
  expect(onChange).toHaveBeenCalledWith('Hi');
  await rerender(<ChatComposer value="Hi" onChange={onChange} onSend={onSend} />);
  await fireEvent.press(screen.getByLabelText('Send'));
  expect(onSend).toHaveBeenCalledTimes(1);
  expect(screen.queryByTestId('chat.composer.counter')).toBeNull();
});

it('rate limited: warning and send disabled; counter near 2000', async () => {
  await renderWithProviders(<ChatComposer value={'x'.repeat(1850)} onChange={() => {}} onSend={() => {}} rateLimited />);
  expect(screen.getByTestId('chat.composer.rateLimited')).toBeOnTheScreen();
  expect(screen.getByTestId('chat.composer.send')).toBeDisabled();
  expect(screen.getByTestId('chat.composer.counter')).toHaveTextContent(/1850 \/ 2000/);
});

it('Arabic placeholder', async () => {
  await renderWithProviders(<ChatComposer value="" onChange={() => {}} onSend={() => {}} />, { language: 'ar' });
  expect(screen.getByPlaceholderText('اكتب رسالة…')).toBeOnTheScreen();
});
