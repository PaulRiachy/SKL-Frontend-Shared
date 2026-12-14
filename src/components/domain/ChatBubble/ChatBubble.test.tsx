// Blueprint C63 ChatBubble: labels per side and status, failed → retry button.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ChatBubble } from './ChatBubble';

it('incoming reads the sender; outgoing reads "You" and the status', async () => {
  await renderWithProviders(
    <>
      <ChatBubble text="By Monday." time="09:12" isMine={false} senderName="Ms. Khoury" testID="a" />
      <ChatBubble text="Merci" time="09:13" isMine status="sending" testID="b" />
    </>,
  );
  expect(screen.getByLabelText('Ms. Khoury, By Monday., 09:12')).toBeOnTheScreen();
  expect(screen.getByLabelText('You, Merci, 09:13, Sending')).toBeOnTheScreen();
  expect(screen.queryByTestId('b.retry')).toBeNull();
});

it('failed: retry button calls onRetry (French)', async () => {
  const onRetry = jest.fn();
  await renderWithProviders(<ChatBubble text="Salut" time="09:13" isMine status="failed" onRetry={onRetry} testID="c" />, { language: 'fr' });
  expect(screen.getByText('Non envoyé · Toucher pour réessayer')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('c.retry'));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
