// Blueprint C15 TextArea: optional, required, counter, near the limit, error.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { TextArea, type TextAreaProps } from './TextArea';

function Controlled(props: Omit<TextAreaProps, 'value' | 'onChange'> & { initial?: string }) {
  const [value, setValue] = useState(props.initial ?? '');
  return <TextArea {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Primitives/TextArea',
  component: TextArea,
  args: { label: 'Note to the teacher', value: '', maxLength: 500, onChange: () => {} },
} satisfies Meta<typeof TextArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={4}>
      <Controlled label="Note to the teacher" maxLength={500} requirement="optional" placeholder="Anything the teacher should know" />
      <Controlled label="Excuse note" maxLength={500} requirement="required" initial={'Omar had a fever. '.repeat(25)} />
      <Controlled label="Your reply" maxLength={1000} error="Write a reply before sending." />
      <Controlled label="ملاحظة للمعلم" maxLength={500} initial="كان عمر مريضًا أمس." />
    </Stack>
  ),
};
