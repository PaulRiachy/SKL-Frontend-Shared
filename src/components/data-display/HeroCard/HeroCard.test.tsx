// Blueprint C34 HeroCard: summary read as one, big value, inverse action, chips, loading.
import React from 'react';
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { HeroCard } from './HeroCard';

it('reads the summary and runs the action', async () => {
  const onPress = jest.fn();
  await renderWithProviders(
    <HeroCard
      eyebrow="Next exam"
      title="Mathematics"
      caption="Tue 24 Nov · 08:00"
      value={6}
      valueCaption="days away"
      action={{ label: 'Add all exams to calendar', onPress }}
    />,
  );
  expect(screen.getByLabelText('Next exam, Mathematics, Tue 24 Nov · 08:00, 6 days away')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Add all exams to calendar' }));
  expect(onPress).toHaveBeenCalled();
});

it('shows stat chips under the card', async () => {
  await renderWithProviders(
    <HeroCard
      eyebrow="Attendance rate"
      value="97%"
      chips={[
        { key: 'present', label: 'Present 58', tone: 'success' },
        { key: 'late', label: 'Late 2', tone: 'warning' },
      ]}
    />,
    { language: 'fr' },
  );
  expect(screen.getByTestId('heroCard.chip.late')).toBeOnTheScreen();
  expect(screen.getByTestId('heroCard.value')).toHaveTextContent('97%');
});

describe('loading', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('is busy', async () => {
    await renderWithProviders(<HeroCard eyebrow="Next exam" loading />);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('heroCard.loading')).toBeBusy();
  });
});
