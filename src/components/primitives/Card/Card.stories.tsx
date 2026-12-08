// Blueprint C33 Card: plain, warning, danger, accent hero, status bar, pressable.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { Text } from '../Text';
import { Card } from './Card';

const meta = {
  title: 'Primitives/Card',
  component: Card,
  args: { tone: 'plain', children: <Text>School news · Sports day moved to Friday</Text> },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => (
    <Stack gap={4}>
      <Card onPress={() => {}} accessibilityLabel="Open news">
        <Text variant="caption" color="textMuted">Ms. Khoury · 2 h</Text>
        <Text variant="title2">Sports day moved to Friday</Text>
        <Text color="textMuted">Bring your PE kit and a water bottle.</Text>
      </Card>
      <Card tone="warning"><Text>Fee due in 3 days</Text></Card>
      <Card tone="danger" statusBar="danger"><Text>Maths worksheet · Missing</Text></Card>
      <Card statusBar="success"><Text>Conduct note · Helped a classmate</Text></Card>
      <Card tone="accent"><Text color="onAccent" variant="title2">18.5 / 20 average</Text></Card>
    </Stack>
  ),
};
