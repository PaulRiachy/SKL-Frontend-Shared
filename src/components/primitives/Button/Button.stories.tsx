// Blueprint C13 Button: variants, icon, loading, disabled, auto width. Light/Dark and EN/FR/AR from the bar.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { AccentPanel, Stack } from '../../../dev/StoryLayout';
import { Button } from './Button';

const meta = {
  title: 'Primitives/Button',
  component: Button,
  args: { label: 'Submit homework', variant: 'primary', onPress: () => {} },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={3}>
      <Button label="Submit" onPress={() => {}} />
      <Button label="Cancel" variant="secondary" onPress={() => {}} />
      <Button label="Log out" variant="destructive" icon="log-out" onPress={() => {}} />
      <AccentPanel>
        <Button label="Pay now" variant="inverse" icon="wallet" onPress={() => {}} />
      </AccentPanel>
    </Stack>
  ),
};

export const States: Story = {
  render: () => (
    <Stack gap={3}>
      <Button label="Saving changes" loading onPress={() => {}} />
      <Button label="Sign the agenda" disabled onPress={() => {}} />
      <Button label="Small" fullWidth={false} onPress={() => {}} />
      <Button label="Acknowledge" size="S" icon="check" onPress={() => {}} />
      <Button label="Reply" size="S" variant="outline" icon="message-square-text" onPress={() => {}} />
      <Button label="Enregistrer les modifications du profil" icon="check" onPress={() => {}} />
    </Stack>
  ),
};
