// Blueprint C17 Checkbox: unchecked, checked, disabled, long label (FR), Arabic.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { Checkbox } from './Checkbox';

function Controlled({ label, initial = false, disabled }: { label: string; initial?: boolean; disabled?: boolean }) {
  const [checked, setChecked] = useState(initial);
  return <Checkbox label={label} checked={checked} onChange={setChecked} disabled={disabled} />;
}

const meta = {
  title: 'Primitives/Checkbox',
  component: Checkbox,
  args: { label: "I have read today's agenda", checked: false, onChange: () => {} },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <Stack gap={2}>
      <Controlled label="I have read today's agenda" />
      <Controlled label="I agree to the museum trip" initial />
      <Controlled label="Acknowledged (disabled)" initial disabled />
      <Controlled label="J'ai lu et j'accepte les conditions de la sortie scolaire du vendredi" />
      <Controlled label="قرأت أجندة اليوم" initial />
    </Stack>
  ),
};
