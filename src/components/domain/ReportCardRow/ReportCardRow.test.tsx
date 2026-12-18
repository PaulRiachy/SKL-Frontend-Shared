// Blueprint C54 ReportCardRow: title, conduct, average/20, mention; rank and acknowledged only when given.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ReportCardRow } from './ReportCardRow';

it('student: no rank, opens', async () => {
  const onPress = jest.fn();
  await renderWithProviders(
    <ReportCardRow term="3rd term" year="2025–2026" average={14.7} mention="veryGood" conduct="Very good" onPress={onPress} />,
  );
  expect(screen.getByText('14.7/20')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('3rd term · 2025–2026, Conduct Very good, 14.7 out of 20, Very good'));
  expect(onPress).toHaveBeenCalled();
});

it('parent: rank and acknowledged', async () => {
  await renderWithProviders(
    <ReportCardRow term="2nd term" year="2025–2026" average={14.2} mention="veryGood" conduct="Good" rank={7} classSize={27} acknowledged />,
  );
  expect(screen.getByText('Rank 7 of 27 · Conduct Good')).toBeOnTheScreen();
  expect(screen.getByTestId('reportCardRow.acknowledged')).toBeOnTheScreen();
});
