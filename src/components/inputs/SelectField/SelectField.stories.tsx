// SelectField: empty, chosen, error, two side by side, disabled.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native';
import { SelectField, type SelectFieldProps } from './SelectField';

const options = [
  { key: 'excellent', label: 'Excellent' },
  { key: 'veryGood', label: 'Very good' },
  { key: 'good', label: 'Good' },
];

function Live(props: SelectFieldProps) {
  const [value, setValue] = useState(props.value);
  return <SelectField {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Inputs/SelectField',
  component: SelectField,
  args: { label: 'Conduct', options, value: null, onChange: () => {} },
  render: args => <Live {...args} />,
} satisfies Meta<typeof SelectField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Chosen: Story = { args: { value: 'good' } };
export const WithError: Story = { args: { error: 'Required' } };
export const Disabled: Story = { args: { value: 'good', disabled: true } };
export const SideBySide: Story = {
  render: args => (
    <View style={styles.row}>
      <View style={styles.half}>
        <Live {...args} label="Conduct" />
      </View>
      <View style={styles.half}>
        <Live {...args} label="Effort" />
      </View>
    </View>
  ),
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
