// Screen wrapper (C11): the four states from the query, skeleton after 300 ms, retry, cached data kept.
import React from 'react';
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { AppError } from '../../../api/errors';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Text } from '../../primitives/Text';
import { Screen, screenState, type ScreenQuery } from './Screen';

type Data = { items: string[] };

function q(over: Partial<ScreenQuery<Data>> = {}): ScreenQuery<Data> {
  return { data: undefined, error: null, isError: false, isFetching: false, dataUpdatedAt: 0, refetch: jest.fn(async () => undefined), ...over };
}

const isEmpty = (d: Data) => d.items.length === 0;

function renderScreen(query: ScreenQuery<Data>) {
  return renderWithProviders(
    <Screen<Data>
      testID="hw"
      header={{ title: 'Homework', onLeading: () => {} }}
      query={query}
      isEmpty={isEmpty}
      empty={{ title: 'No homework due', message: 'Enjoy your evening' }}
      skeleton={{ variant: 'list' }}
    >
      {data => data.items.map(i => <Text key={i}>{i}</Text>)}
    </Screen>,
  );
}

describe('screenState', () => {
  it('maps the query to a state', () => {
    expect(screenState(undefined)).toBe('content');
    expect(screenState(q())).toBe('loading');
    expect(screenState(q({ isError: true }))).toBe('error');
    expect(screenState(q({ data: { items: [] } }), isEmpty)).toBe('empty');
    expect(screenState(q({ data: { items: ['a'] } }), isEmpty)).toBe('content');
    expect(screenState(q({ data: { items: ['a'] }, isError: true }), isEmpty)).toBe('staleError');
  });
});

describe('Screen', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows the header, and the skeleton only after 300 ms', async () => {
    await renderScreen(q());
    expect(screen.getByRole('header', { name: 'Homework' })).toBeOnTheScreen();
    expect(screen.queryByTestId('hw.skeleton')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('hw.skeleton')).toBeOnTheScreen();
  });

  it('renders the content from data', async () => {
    await renderScreen(q({ data: { items: ['Math p.12', 'Physics lab'] } }));
    expect(screen.getByText('Math p.12')).toBeOnTheScreen();
    expect(screen.getByTestId('hw.content')).toBeOnTheScreen();
  });

  it('shows its own empty state', async () => {
    await renderScreen(q({ data: { items: [] } }));
    expect(screen.getByTestId('hw.empty')).toBeOnTheScreen();
    expect(screen.getByText('No homework due')).toBeOnTheScreen();
  });

  it('full error without data; Try again refetches', async () => {
    const query = q({ isError: true, error: new AppError({ kind: 'offline' }) });
    await renderScreen(query);
    expect(screen.getByText('Check your connection')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('hw.error.retry'));
    expect(query.refetch).toHaveBeenCalled();
  });

  it('keeps the `top` controls in the full error and empty states (C38)', async () => {
    await renderWithProviders(
      <Screen<Data>
        testID="hw"
        header={{ title: 'Homework', onLeading: () => {} }}
        top={<Text>Class filter</Text>}
        query={q({ isError: true, error: new AppError({ kind: 'http', status: 500 }) })}
        skeleton={{ variant: 'list' }}
      >
        {data => data.items.map(i => <Text key={i}>{i}</Text>)}
      </Screen>,
    );
    expect(screen.getByTestId('hw.error')).toBeOnTheScreen();
    expect(screen.getByText('Class filter')).toBeOnTheScreen();
  });

  it('keeps cached data with a compact error on top', async () => {
    await renderScreen(q({ data: { items: ['Math p.12'] }, isError: true, error: new AppError({ kind: 'http', status: 500 }) }));
    expect(screen.getByText('Math p.12')).toBeOnTheScreen();
    expect(screen.getByTestId('hw.staleError')).toBeOnTheScreen();
  });

  it('offline with cached data: no compact error (the banner says it)', async () => {
    await renderScreen(q({ data: { items: ['Math p.12'] }, isError: true, error: new AppError({ kind: 'offline' }) }));
    expect(screen.getByText('Math p.12')).toBeOnTheScreen();
    expect(screen.queryByTestId('hw.staleError')).toBeNull();
  });

  it('without a query it is just the shell', async () => {
    await renderWithProviders(
      <Screen testID="about" header={false}>
        <Text>About the school</Text>
      </Screen>,
    );
    expect(screen.getByText('About the school')).toBeOnTheScreen();
    expect(screen.queryByTestId('about.header')).toBeNull();
  });
});

describe('hero + collapsedHeader (C13 home)', () => {
  it('pins a compact header once the hero is half scrolled away', async () => {
    await renderWithProviders(
      <Screen
        testID="home"
        header={false}
        hero={<Text>Hero</Text>}
        collapsedHeader={{ title: 'Omar', subtitle: 'Monday 16 November' }}
      >
        <Text>Body</Text>
      </Screen>,
    );
    expect(screen.queryByTestId('home.mini.header')).toBeNull();
    await fireEvent(screen.getByTestId('home.hero.box'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 300 } } });
    await fireEvent.scroll(screen.getByTestId('home.scroll'), { nativeEvent: { contentOffset: { y: 200, x: 0 } } });
    expect(screen.getByTestId('home.mini.title')).toHaveTextContent('Omar');
    await fireEvent.scroll(screen.getByTestId('home.scroll'), { nativeEvent: { contentOffset: { y: 20, x: 0 } } });
    expect(screen.queryByTestId('home.mini.header')).toBeNull();
  });
});
