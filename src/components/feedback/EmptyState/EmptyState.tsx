// Blueprint C49 EmptyState. Lists with no items: messages, homework, notifications, materials, slips…
// Icon in an accent-soft circle, title, message, optional action. Each list brings its own wording
// (for example "No homework due · enjoy your evening").
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../../theme';
import { Button } from '../../primitives/Button';
import { Icon, type IconName } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

export interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

export function EmptyState({ icon = 'inbox', title, message, actionLabel, onAction, testID }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View testID={testID} style={[styles.root, { gap: theme.space[3], padding: theme.space[6] }]}>
      <View
        style={[
          styles.circle,
          {
            width: theme.layout.stateCircle,
            height: theme.layout.stateCircle,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.accentSoft,
          },
        ]}
      >
        <Icon name={icon} size={theme.layout.stateGlyph} color="accent" />
      </View>
      <Text variant="title2" align="center" accessibilityRole="header">
        {title}
      </Text>
      {message ? (
        <Text variant="body" color="textMuted" align="center">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} testID={testID ? `${testID}.action` : undefined} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
});
