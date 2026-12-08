// Blueprint C48 ErrorState: offline, no access, server (with reference), compact row.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { AppError } from '../../../api/errors';
import { Stack } from '../../../dev/StoryLayout';
import { ErrorState } from './ErrorState';

const meta = {
  title: 'Feedback/ErrorState',
  component: ErrorState,
  args: { error: new AppError({ kind: 'offline' }), onRetry: () => {}, onHelp: () => {} },
} satisfies Meta<typeof ErrorState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Offline: Story = {};

export const Server: Story = {
  args: { error: new AppError({ kind: 'http', status: 500, traceId: '00-4bf92f3577b34da6-01' }) },
};

export const NoAccess: Story = {
  args: { error: new AppError({ kind: 'http', status: 403, code: 'NOT_LINKED' }), onHelp: undefined },
};

export const Retrying: Story = { args: { retrying: true } };

export const Compact: Story = {
  render: () => (
    <Stack gap={3}>
      <ErrorState compact error={new AppError({ kind: 'offline' })} onRetry={() => {}} />
      <ErrorState compact error={new AppError({ kind: 'http', status: 500 })} onRetry={() => {}} retrying />
    </Stack>
  ),
};
