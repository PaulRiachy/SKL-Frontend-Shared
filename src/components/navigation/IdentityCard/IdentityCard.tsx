// Blueprint C04 IdentityCard. Home hero (student: Profile, parent: Switch child, teacher: Profile), Settings header.
// Prototype `.switcher`: translucent card on the accent, 48 avatar (white, accent initials), name 16/800,
// line 2 12 px, and a white pill on the end side. The whole card is one button when there is an action.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { Icon, type IconName } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';
import { InitialsAvatar } from '../InitialsAvatar';

export interface IdentityCardProps {
  initials?: string;
  photo?: string;
  name: string;
  line2?: string;
  /** "Profile" / "Switch". No label → no pill and the card is not pressable. */
  actionLabel?: string;
  /** Parent Switch: 'arrow-left-right'. */
  actionIcon?: IconName;
  onAction?: () => void;
  /** Server colour behind the initials (parent: the child's `avatarColor`). */
  avatarColor?: string;
  testID?: string;
}

export function IdentityCard({
  initials,
  photo,
  name,
  line2,
  actionLabel,
  actionIcon,
  onAction,
  avatarColor,
  testID = 'identityCard',
}: IdentityCardProps) {
  const theme = useTheme();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const frame = [
    styles.row,
    {
      gap: theme.space[3],
      padding: theme.space[3],
      borderRadius: theme.radius.button,
      backgroundColor: theme.colors.translucentOnAccent,
    },
  ];

  const pill =
    actionLabel && onAction ? (
      <View
        style={[
          styles.row,
          large ? styles.under : styles.pill,
          {
            gap: theme.space[1],
            paddingVertical: theme.space[2],
            paddingHorizontal: theme.space[3],
            borderRadius: theme.radius.input,
            backgroundColor: theme.colors.onAccentFill,
          },
        ]}
      >
        {actionIcon ? <Icon name={actionIcon} size={theme.layout.iconButtonIcon} color="accentFill" /> : null}
        <Text variant="bodySmall" weight={800} color="accentFill" style={styles.shrink}>
          {actionLabel}
        </Text>
      </View>
    ) : null;

  const content = (
    <>
      <InitialsAvatar initials={initials} photo={photo} fgColor={avatarColor} />
      <View style={styles.grow}>
        <Text variant="body" weight={800} color="onAccentFill">
          {name}
        </Text>
        {line2 ? (
          <Text variant="caption" color="onAccentFill">
            {line2}
          </Text>
        ) : null}
        {large && pill ? <View style={{ marginTop: theme.space[2] }}>{pill}</View> : null}
      </View>
      {large ? null : pill}
    </>
  );

  const a11yLabel = line2 ? `${name}, ${line2}` : name;
  if (actionLabel && onAction) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        accessibilityHint={actionLabel}
        onPress={onAction}
        style={({ pressed }) => [frame, pressFeedback(pressed)]}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View testID={testID} accessible accessibilityLabel={a11yLabel} style={frame}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  pill: { flexShrink: 1, maxWidth: '45%' },
  under: { alignSelf: 'flex-start' },
  shrink: { flexShrink: 1 },
});
