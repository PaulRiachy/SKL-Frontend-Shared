// #39 Child switcher states that the app flows don't reach: loading failed, nobody linked.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { ActiveChildContext, type ActiveChildValue } from '../../../hooks/useActiveChild';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ChildSwitcherSheet } from './ChildSwitcherSheet';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

const value = (query: Partial<NonNullable<ActiveChildValue['query']>>): ActiveChildValue => ({
  studentId: undefined,
  child: undefined,
  children: [],
  query: { data: undefined, isError: false, isFetching: false, error: null, ...query } as ActiveChildValue['query'],
  epoch: 0,
  setActiveChild: jest.fn(),
  openSwitcher: jest.fn(),
});

const show = (v: ActiveChildValue) =>
  renderWithProviders(
    <ActiveChildContext.Provider value={v}>
      <ChildSwitcherSheet visible onClose={() => {}} />
    </ActiveChildContext.Provider>,
    { role: 'parent' },
  );

it('offers a retry when the children did not load', async () => {
  const refetch = jest.fn();
  await show(value({ isError: true, error: new Error('x'), refetch }));
  await fireEvent.press(screen.getByText('Try again'));
  expect(refetch).toHaveBeenCalled();
});

it('says so when no child is linked', async () => {
  await show(value({ data: [] }));
  expect(screen.getByTestId('childSwitcher.empty')).toBeOnTheScreen();
});
