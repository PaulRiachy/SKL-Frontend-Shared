// Blueprint C44 KeyValueCard. Homework sheet, receipt, document request detail.
// Rows: label at the start, value (or a StatusBadge) at the end; start/end flip in RTL (§2.6).
// Each row is read as one element: "Label, value".
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { Card } from '../../primitives/Card';
import { StatusBadge, type StatusBadgeProps } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

export interface KeyValueRow {
  key: string;
  label: string;
  value?: string;
  badge?: Omit<StatusBadgeProps, 'testID'>;
  /** Figures (amounts, dates, grades) line up. */
  tabular?: boolean;
  /** Long text (medical notes): the value goes under the label, in regular weight. */
  stacked?: boolean;
}

export interface KeyValueCardProps {
  rows: KeyValueRow[];
  testID?: string;
}

export function KeyValueCard({ rows, testID }: KeyValueCardProps) {
  const theme = useTheme();
  const large = useLargeText();
  return (
    <Card testID={testID} style={{ paddingVertical: theme.space[1] }}>
      {rows.map((row, i) => (
        <View
          key={row.key}
          testID={testID ? `${testID}.${row.key}` : undefined}
          accessible
          accessibilityLabel={`${row.label}, ${row.value ?? row.badge?.label ?? ''}`}
          style={[
            large || row.stacked ? styles.stacked : styles.row,
            { gap: large || row.stacked ? theme.space[1] : theme.space[3], paddingVertical: theme.space[3] },
            i < rows.length - 1 ? { borderBottomWidth: theme.layout.hairline, borderBottomColor: theme.colors.border } : null,
          ]}
        >
          <Text variant="bodySmall" color="textMuted" style={styles.label}>
            {row.label}
          </Text>
          {row.badge ? (
            <StatusBadge {...row.badge} />
          ) : (
            <Text variant="bodySmall" weight={row.stacked ? 400 : 700} tabular={row.tabular} style={styles.value}>
              {row.value ?? ''}
            </Text>
          )}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stacked: { alignItems: 'flex-start' },
  label: { flexShrink: 1 },
  value: { flexShrink: 1 },
});
