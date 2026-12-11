// Blueprint C60 ViewerChrome: ready with Next, last attachment, saved, loading, link refresh, error.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Text } from '../../primitives/Text';
import { ViewerChrome } from './ViewerChrome';

const styles = StyleSheet.create({ center: { flex: 1, alignItems: 'center', justifyContent: 'center' } });

const meta = {
  title: 'Domain/ViewerChrome',
  component: ViewerChrome,
  args: {
    title: 'Exercises 1–6 — converse of Thales',
    subtitle: 'PDF · Page 1 / 2',
    onClose: () => {},
    onSave: () => {},
    onNext: () => {},
    children: (
      <View style={styles.center}>
        <Text>Renderer</Text>
      </View>
    ),
  },
} satisfies Meta<typeof ViewerChrome>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
export const LastAttachment: Story = { args: { onNext: undefined } };
export const Saved: Story = { args: { save: 'saved' } };
export const Loading: Story = { args: { state: 'loading' } };
export const Refreshing: Story = { args: { state: 'refreshing' } };
export const Error: Story = { args: { state: 'error', onRetry: () => {} } };

