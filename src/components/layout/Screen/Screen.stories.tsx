// C11 Screen wrapper: the four states (content, loading, empty, error) and cached data with an error.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { AppError } from '../../../api/errors';
import { ListGroup } from '../../data-display/ListGroup';
import { Screen, type ScreenQuery } from './Screen';

type Data = { items: string[] };

function q(over: Partial<ScreenQuery<Data>>): ScreenQuery<Data> {
  return { data: undefined, error: null, isError: false, isFetching: false, dataUpdatedAt: Date.now(), refetch: async () => undefined, ...over };
}

function Demo({ query }: { query: ScreenQuery<Data> }) {
  return (
    <Screen<Data>
      testID="story"
      header={{ title: 'Homework', onLeading: () => {} }}
      query={query}
      isEmpty={d => d.items.length === 0}
      empty={{ icon: 'clipboard-list', title: 'No homework due', message: 'Enjoy your evening.' }}
      skeleton={{ variant: 'list' }}
    >
      {data => <ListGroup rows={data.items.map(i => ({ key: i, title: i, onPress: () => {}, accessibilityLabel: i }))} />}
    </Screen>
  );
}

const meta = {
  title: 'Layout/Screen',
  component: Demo,
  args: { query: q({ data: { items: ['Mathematics p.12', 'Physics lab report', 'French essay'] } }) },
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Content: Story = {};
export const Loading: Story = { args: { query: q({}) } };
export const Empty: Story = { args: { query: q({ data: { items: [] } }) } };
export const Failed: Story = { args: { query: q({ isError: true, error: new AppError({ kind: 'offline' }) }) } };
export const CachedWithError: Story = {
  args: { query: q({ data: { items: ['Mathematics p.12'] }, isError: true, error: new AppError({ kind: 'http', status: 500 }) }) },
};
