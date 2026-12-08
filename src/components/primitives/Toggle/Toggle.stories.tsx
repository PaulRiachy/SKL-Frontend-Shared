// Blueprint C18 Toggle: on, off, disabled, saving, and a save that fails (flips back).
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { Text } from '../Text';
import { Toggle } from './Toggle';

const wait = (ms: number, fail = false) =>
  new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error('save failed')) : resolve()), ms));

function Row({ label, initial, fail, disabled }: { label: string; initial: boolean; fail?: boolean; disabled?: boolean }) {
  const [value, setValue] = useState(initial);
  const [note, setNote] = useState('');
  return (
    <Stack row gap={3}>
      <Text style={styles.grow}>{`${label} ${note}`}</Text>
      <Toggle
        value={value}
        disabled={disabled}
        accessibilityLabel={label}
        onChange={next => wait(800, fail).then(() => setValue(next))}
        onError={() => setNote('(failed, reverted)')}
      />
    </Stack>
  );
}

const meta = {
  title: 'Primitives/Toggle',
  component: Toggle,
  args: { value: true, accessibilityLabel: 'Homework alerts', onChange: () => {} },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <Stack gap={4}>
      <Row label="Homework alerts" initial />
      <Row label="School news" initial={false} />
      <Row label="Face ID (disabled)" initial disabled />
      <Row label="Grades (save fails)" initial={false} fail />
    </Stack>
  ),
};

const styles = StyleSheet.create({
  grow: { flex: 1 },
});
