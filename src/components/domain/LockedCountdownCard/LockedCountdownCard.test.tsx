// Blueprint C46 LockedCountdownCard: countdown, progress from the 60-day lead, Notify me, reminder set, released.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { LockedCountdownCard } from './LockedCountdownCard';

it('locked: days left and Notify me', async () => {
  const onNotify = jest.fn();
  await renderWithProviders(<LockedCountdownCard title="Report card · 1st term" releaseDate="2026-12-11" daysLeft={25} onNotify={onNotify} />);
  expect(screen.getByTestId('lockedCard.days')).toHaveTextContent('25');
  expect(screen.getByLabelText('Report card · 1st term, Out on Fri 11 Dec, 25 days left')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('lockedCard.notify'));
  expect(onNotify).toHaveBeenCalled();
});

it('reminder set: the button is disabled', async () => {
  await renderWithProviders(<LockedCountdownCard title="T" releaseDate="2026-12-11" daysLeft={3} onNotify={jest.fn()} notifySet />);
  expect(screen.getByText('Reminder set')).toBeOnTheScreen();
  expect(screen.getByTestId('lockedCard.notify')).toBeDisabled();
});

it('released: no countdown, no button', async () => {
  await renderWithProviders(<LockedCountdownCard title="T" releaseDate="2026-12-11" daysLeft={0} locked={false} onNotify={jest.fn()} />);
  expect(screen.queryByTestId('lockedCard.days')).toBeNull();
  expect(screen.queryByTestId('lockedCard.notify')).toBeNull();
});

it('locked without a release date (the server omits it): no countdown, no button, says so', async () => {
  await renderWithProviders(<LockedCountdownCard title="T" onNotify={jest.fn()} />);
  expect(screen.getByText('Release date not set yet')).toBeOnTheScreen();
  expect(screen.queryByTestId('lockedCard.days')).toBeNull();
  expect(screen.queryByTestId('lockedCard.notify')).toBeNull();
});
