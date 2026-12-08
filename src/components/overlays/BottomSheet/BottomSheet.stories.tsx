// Blueprint C43 BottomSheet: auto height, full height with a field, sticky footer buttons.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { KeyValueCard } from '../../data-display/KeyValueCard';
import { Button } from '../../primitives/Button';
import { Text } from '../../primitives/Text';
import { TextArea } from '../../primitives/TextArea';
import { BottomSheet } from './BottomSheet';

function SheetDemo() {
  const [open, setOpen] = useState<'auto' | 'full' | 'footer' | null>(null);
  const [note, setNote] = useState('');
  const close = () => setOpen(null);
  return (
    <Stack gap={3}>
      <Button label="Auto height" onPress={() => setOpen('auto')} />
      <Button variant="secondary" label="Full height (keyboard)" onPress={() => setOpen('full')} />
      <Button variant="secondary" label="Sticky footer" onPress={() => setOpen('footer')} />

      <BottomSheet visible={open === 'auto'} onClose={close} title="Mathematics · p.12">
        <KeyValueCard
          rows={[
            { key: 'due', label: 'Due', value: 'Thu 19 Nov' },
            { key: 'status', label: 'Status', badge: { label: 'To do', tone: 'info' } },
          ]}
        />
        <Text>Exercises 3 to 7. Show your working.</Text>
      </BottomSheet>

      <BottomSheet visible={open === 'full'} variant="full" onClose={close} title="Excuse an absence">
        <TextArea label="Reason" value={note} onChange={setNote} maxLength={500} />
      </BottomSheet>

      <BottomSheet
        visible={open === 'footer'}
        onClose={close}
        title="Sign the agenda"
        footer={
          <>
            <Button label="Sign" onPress={close} />
            <Button variant="secondary" label="Cancel" onPress={close} />
          </>
        }
      >
        <Text>By signing, you confirm you have read this week's agenda.</Text>
      </BottomSheet>
    </Stack>
  );
}

const meta = {
  title: 'Overlays/BottomSheet',
  component: SheetDemo,
} satisfies Meta<typeof SheetDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Demo: Story = {};
