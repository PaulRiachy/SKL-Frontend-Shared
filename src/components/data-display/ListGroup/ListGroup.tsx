// Blueprint C31 ListGroup (+ ListRow). A labelled card of rows; dividers between rows, inset to the text.
// Prototype: `.set-label` overline above, card with 4–6 px vertical / 16 px horizontal padding.
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../../theme';
import { Text } from '../../primitives/Text';
import { ListRow, type ListRowProps } from '../ListRow';

export type ListGroupRow = Omit<ListRowProps, 'divider'> & { key: string };

export interface ListGroupProps {
  rows: ListGroupRow[];
  label?: string;
  testID?: string;
}

export function ListGroup({ rows, label, testID }: ListGroupProps) {
  const theme = useTheme();
  return (
    <View testID={testID} style={{ gap: theme.space[2] }}>
      {label ? (
        <Text variant="overline" color="textMuted" accessibilityRole="header" style={{ paddingHorizontal: theme.space[1] }}>
          {label}
        </Text>
      ) : null}
      <View
        style={[
          {
            backgroundColor: theme.colors.surface,
            borderRadius: theme.radius.card,
            paddingHorizontal: theme.space.cardPadding,
            paddingVertical: theme.space[1],
          },
          theme.elevation.card,
        ]}
      >
        {rows.map(({ key, ...row }, i) => (
          <ListRow key={key} {...row} divider={i < rows.length - 1} />
        ))}
      </View>
    </View>
  );
}
