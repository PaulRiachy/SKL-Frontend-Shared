// C22: above ~115% text, rows put their end side under the text and nothing is lost or nested.
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { setFontScale } from '../../test-utils/fontScale';
import { ExamRow } from '../../components/domain/ExamRow';
import { TimelineRow } from '../../components/domain/TimelineRow';
import { ProgressRow } from '../../components/data-display/ProgressRow';
import { QuickAccessGrid } from '../../components/navigation/QuickAccessGrid';
import { SegmentedControl } from '../../components/primitives/SegmentedControl';

const tabs = ['a', 'b', 'c'].map(key => ({ key, label: key }));

describe.each([1, 2])('text at %d00%%', scale => {
  beforeEach(() => setFontScale(scale));

  it('exam row: the row and the calendar button are two separate buttons', async () => {
    const onPress = jest.fn();
    const onAdd = jest.fn();
    await renderWithProviders(
      <ExamRow date="2026-11-26" subject="French" start="08:00" end="10:00" room="Hall A" countdown={10} state="next" onPress={onPress} onAddToCalendar={onAdd} testID="r" />,
    );
    expect(screen.getByText('in 10 d', { includeHiddenElements: true })).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('r.addToCalendar'));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('r.card'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('online lesson: the text carries the label, Join is its own stop', async () => {
    const onJoin = jest.fn();
    await renderWithProviders(
      <TimelineRow start="08:00" end="08:50" period={1} subject="Physics" code="Ph" joinUrl="https://meet.example/x" onJoin={onJoin} testID="l" />,
    );
    expect(screen.getByLabelText(/Physics.*08:00|08:00.*Physics/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('l.join'));
    expect(onJoin).toHaveBeenCalledWith('https://meet.example/x');
  });

  it('grade row keeps its value; three tabs are stacked only when huge', async () => {
    await renderWithProviders(
      <>
        <ProgressRow code="M" title="Mathematics" value={14.2} testID="g" />
        <SegmentedControl segments={tabs} value="a" onChange={() => {}} testID="s" />
      </>,
    );
    expect(screen.getByTestId('g.value', { includeHiddenElements: true })).toHaveTextContent('14.2');
    const inRow = StyleSheet.flatten(screen.getByTestId('s').props.style).flexDirection === 'row';
    expect(inRow).toBe(scale === 1);
  });

  it('quick access shows every tile', async () => {
    const items = ['a', 'b', 'c', 'd', 'e'].map(key => ({ key, icon: 'book', label: `Item ${key}` }));
    await renderWithProviders(<QuickAccessGrid items={items} onPress={() => {}} testID="q" />);
    await fireEvent(screen.getByTestId('q'), 'layout', { nativeEvent: { layout: { width: 328, height: 300, x: 0, y: 0 } } });
    items.forEach(i => expect(screen.getByTestId(`q.tile.${i.key}`)).toBeOnTheScreen());
  });
});
