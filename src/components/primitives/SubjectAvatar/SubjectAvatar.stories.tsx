// Blueprint C30 SubjectAvatar: every known subject at 32 / 40 / 48, plus a CMS colour and an unknown code.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { subjectColors } from '../../../theme';
import { SubjectAvatar, type SubjectAvatarSize } from './SubjectAvatar';

const meta = {
  title: 'Primitives/SubjectAvatar',
  component: SubjectAvatar,
  args: { code: 'M', size: 40 },
} satisfies Meta<typeof SubjectAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <Stack gap={3}>
      {([32, 40, 48] as SubjectAvatarSize[]).map(size => (
        <Stack key={size} row gap={2}>
          {Object.keys(subjectColors).map(code => (
            <SubjectAvatar key={code} code={code} size={size} />
          ))}
          <SubjectAvatar code="Ch" size={size} />
          <SubjectAvatar code="Ec" color={subjectColors.Bi} size={size} />
        </Stack>
      ))}
    </Stack>
  ),
};
