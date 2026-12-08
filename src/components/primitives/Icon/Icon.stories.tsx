// Icon primitive (Blueprint §2.5): Lucide outline; direction icons mirror in RTL (switch to AR above).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native';
import { useTheme } from '../../../theme';
import { Text } from '../Text';
import { Icon } from './Icon';
import { directionalIcons, iconMap, type IconName } from './iconMap';

const meta = {
  title: 'Primitives/Icon',
  component: Icon,
  args: { name: 'chevron-right', color: 'text' },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Grid({ names }: { names: IconName[] }) {
  const theme = useTheme();
  return (
    <View style={[styles.grid, { gap: theme.space[3] }]}>
      {names.map(name => (
        <View key={name} style={[styles.cell, { width: theme.layout.minTouch * 2, gap: theme.space[1] }]}>
          <Icon name={name} />
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {name}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const DirectionIcons: Story = {
  render: () => <Grid names={[...directionalIcons]} />,
};

export const All: Story = {
  render: () => <Grid names={Object.keys(iconMap) as IconName[]} />,
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { alignItems: 'center' },
});
