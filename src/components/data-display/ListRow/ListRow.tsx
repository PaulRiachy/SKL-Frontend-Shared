// Blueprint C31 ListRow (with ListGroup). Fees, report cards, settings, attendance days, messages.
// Leading icon/avatar · title · subtitle · trailing value / badge / chevron. The divider is inset to the
// text (it sits under the text column, not under the leading tile). Chevrons mirror in RTL (Icon).
import React from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole, type AccessibilityState } from 'react-native';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { Icon, type IconName } from '../../primitives/Icon';
import { StatusBadge, type StatusTone } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Leading icon tile (accent-soft, prototype `.set-ic`). */
  icon?: IconName;
  /** Any other leading node: SubjectAvatar, initials avatar. Wins over `icon`. */
  leading?: React.ReactNode;
  /** Trailing text (amount, date, language name). Tabular figures. */
  value?: string;
  badge?: { label: string; tone: StatusTone };
  chevron?: boolean;
  /** Any other trailing node (a Toggle). Rendered after value and badge. */
  trailing?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  /** Draw the divider under the text column. ListGroup sets it on every row but the last. */
  divider?: boolean;
  /** Defaults to title, subtitle, value and badge joined. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** With `onPress`. Default 'button'; a picker's options are 'radio' with `checked`. */
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  /** The trailing control says the title and subtitle itself (a switch): don't read them twice. */
  labelledByTrailing?: boolean;
  testID?: string;
}

export function ListRow({
  title,
  subtitle,
  icon,
  leading,
  value,
  badge,
  chevron = false,
  trailing,
  onPress,
  disabled = false,
  divider = false,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  accessibilityState,
  labelledByTrailing = false,
  testID,
}: ListRowProps) {
  const theme = useTheme();
  const label = accessibilityLabel ?? [title, subtitle, value, badge?.label].filter(Boolean).join(', ');
  const lead =
    leading ??
    (icon ? (
      <View
        style={[
          styles.center,
          {
            width: theme.layout.listIcon,
            height: theme.layout.listIcon,
            borderRadius: theme.radius.input,
            backgroundColor: theme.colors.accentSoft,
          },
        ]}
      >
        <Icon name={icon} size={theme.layout.iconButtonIcon} color="accent" />
      </View>
    ) : null);

  const large = useLargeText();
  // Large text: the end side goes under the title. A pressable row keeps its trailing mark (a check) at the end.
  const trailingUnder = large && !onPress;
  const ends = (
    <>
      {value ? (
        <Text variant="bodySmall" color="textMuted" tabular>
          {value}
        </Text>
      ) : null}
      {badge ? <StatusBadge label={badge.label} tone={badge.tone} size="S" /> : null}
    </>
  );
  const hasUnder = large && !!(value || badge || (trailingUnder && trailing));

  const body = (
    <>
      {lead}
      <View
        testID={testID ? `${testID}.content` : undefined}
        style={[
          styles.content,
          {
            minHeight: theme.layout.listRowMinHeight,
            paddingVertical: theme.space[3],
            gap: theme.space[3],
          },
          divider && { borderBottomWidth: theme.layout.hairline, borderBottomColor: theme.colors.border },
        ]}
      >
        <View style={[styles.texts, { gap: hasUnder ? theme.space[2] : theme.space[1] }]}>
          <View
            style={{ gap: theme.space[1] }}
            importantForAccessibility={labelledByTrailing ? 'no-hide-descendants' : 'auto'}
            accessibilityElementsHidden={labelledByTrailing}
          >
            <Text variant="body" weight={600}>
              {title}
            </Text>
            {subtitle ? (
              <Text variant="bodySmall" color="textMuted">
                {subtitle}
              </Text>
            ) : null}
          </View>
          {hasUnder ? (
            <View style={[styles.under, { gap: theme.space[2] }]}>
              {ends}
              {trailingUnder ? trailing : null}
            </View>
          ) : null}
        </View>
        {large ? null : ends}
        {trailingUnder ? null : trailing}
        {chevron ? <Icon name="chevron-right" size={theme.layout.iconButtonIcon} color="textMuted" testID={testID ? `${testID}.chevron` : undefined} /> : null}
      </View>
    </>
  );

  const rowStyle = [styles.row, { gap: theme.space[3] }];
  if (!onPress) {
    // A trailing control (Toggle) must stay focusable on its own, so such a row is not grouped.
    const group = !trailing;
    return (
      <View
        testID={testID}
        accessible={group}
        accessibilityLabel={group ? label : undefined}
        style={rowStyle}
      >
        {body}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ ...accessibilityState, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        rowStyle,
        { opacity: disabled ? theme.layout.disabledOpacity : pressed ? theme.layout.pressedOpacity : 1 },
      ]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  texts: { flex: 1 },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
