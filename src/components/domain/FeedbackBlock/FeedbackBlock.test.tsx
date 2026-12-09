// Blueprint C53 FeedbackBlock: label above (card), signature under (sheet), one a11y element, start-side bar.
import React from 'react';
import { StyleSheet } from 'react-native';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { FeedbackBlock } from './FeedbackBlock';

it('card: "Feedback · Ms. Khoury" above the text, read as one element', async () => {
  await renderWithProviders(<FeedbackBlock author="Ms. Khoury" text="Very clean work." testID="fb" />);
  expect(screen.getByText('Feedback · Ms. Khoury')).toBeOnTheScreen();
  expect(screen.getByLabelText('Feedback · Ms. Khoury: Very clean work.')).toBeOnTheScreen();
  const style = StyleSheet.flatten(screen.getByTestId('fb').props.style);
  expect(style.borderStartWidth).toBeGreaterThan(0);
  expect(style.borderLeftWidth).toBeUndefined();
});

it('sheet: the signature under the text', async () => {
  await renderWithProviders(<FeedbackBlock author="Mr. Aoun" text="Good method." variant="sheet" />);
  expect(screen.getByText('— Mr. Aoun')).toBeOnTheScreen();
  expect(screen.queryByText('Feedback · Mr. Aoun')).toBeNull();
});
