// Blueprint C14 TextField: text, email, phone, password, read-only, error, helper.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { TextField, type TextFieldProps } from './TextField';

function Controlled(props: Omit<TextFieldProps, 'value' | 'onChange'> & { initial?: string }) {
  const [value, setValue] = useState(props.initial ?? '');
  return <TextField {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Primitives/TextField',
  component: TextField,
  args: { label: 'Email', value: 'o.haddad@alarz.edu.lb', onChange: () => {}, type: 'email' },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={4}>
      <Controlled label="Full name" initial="Omar Haddad" readOnly />
      <Controlled label="Email" initial="o.haddad@alarz.edu.lb" type="email" readOnly />
      <Controlled label="Phone" initial="+961 3 123 456" type="phone" helper="Used for school alerts" />
      <Controlled label="Password" initial="secret1" type="password" requirement="required" />
      <Controlled label="Slip name" placeholder="e.g. Museum trip" requirement="optional" />
      <Controlled label="Email" initial="o.haddad@" type="email" error="Enter a valid email address." />
      <Controlled label="Disabled" initial="—" disabled />
    </Stack>
  ),
};
