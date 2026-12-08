// Text primitive (Blueprint §2.3 type scale): every variant, colour tokens, Arabic script switch.
// Use the bar above the story for Light/Dark and EN/FR/AR (RTL).
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { typeScale, type TypeVariant } from '../../../theme';
import { Text } from './Text';

const meta = {
  title: 'Primitives/Text',
  component: Text,
  args: { children: 'Homework due Thursday', variant: 'body', color: 'text' },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Scale: Story = {
  render: () => (
    <>
      {(Object.keys(typeScale) as TypeVariant[]).map(variant => (
        <Text key={variant} variant={variant}>
          {`${variant} · Homework due Thursday`}
        </Text>
      ))}
    </>
  ),
};

export const ArabicScript: Story = {
  args: { children: 'الواجب مطلوب يوم الخميس', variant: 'title2' },
};

export const Colours: Story = {
  render: () => (
    <>
      <Text color="text">text</Text>
      <Text color="textMuted">textMuted</Text>
      <Text color="accent">accent</Text>
      <Text color="success">success</Text>
      <Text color="warning">warning</Text>
      <Text color="danger">danger</Text>
    </>
  ),
};

export const Tabular: Story = {
  args: { children: '18.5 / 20', tabular: true, variant: 'title1' },
};
