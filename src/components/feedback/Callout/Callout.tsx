// Blueprint C45 Callout. Agenda signature state, missed-class card, fees managed by a parent, report
// card locked. Variants: info · warning · danger · success (…Soft fill, …On text, ADR-015).
// Pressable when `onPress` is given; it is then read as one button "Title. Text".
import React, { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme, type ColorToken } from '../../../theme';
import { Icon, type IconName } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export type CalloutTone = 'info' | 'warning' | 'danger' | 'success';

export interface CalloutProps {
  tone?: CalloutTone;
  /** Default: the tone's icon. */
  icon?: IconName;
  title: string;
  text?: string;
  /** End-side content: a badge, a chevron, a small button. */
  trailing?: React.ReactNode;
  /** Under the text, inside the box: usually a Button. Not together with `onPress`. */
  action?: React.ReactNode;
  onPress?: () => void;
  accessibilityHint?: string;
  /** Appears in answer to an action: screen readers say it without moving the focus. */
  announce?: boolean;
  testID?: string;
}

const toneStyle: Record<CalloutTone, { bg: ColorToken; fg: ColorToken; border: ColorToken; icon: IconName }> = {
  info: { bg: 'infoSoft', fg: 'infoOn', border: 'info', icon: 'info' },
  warning: { bg: 'warningSoft', fg: 'warningOn', border: 'warning', icon: 'triangle-alert' },
  danger: { bg: 'dangerSoft', fg: 'dangerOn', border: 'danger', icon: 'circle-alert' },
  success: { bg: 'successSoft', fg: 'successOn', border: 'success', icon: 'circle-check' },
};

export function Callout({ tone = 'info', icon, title, text, trailing, action, onPress, accessibilityHint, announce = false, testID }: CalloutProps) {
  const theme = useTheme();
  const pressFeedback = usePressFeedback();
  const t = toneStyle[tone];
  const spoken = announce ? [title, text].filter(Boolean).join('. ') : undefined;
  useEffect(() => {
    if (spoken) {
      AccessibilityInfo.announceForAccessibility(spoken);
    }
  }, [spoken]);
  const frame: StyleProp<ViewStyle> = [
    styles.row,
    {
      gap: theme.space[3],
      padding: theme.space.cardPadding,
      borderRadius: theme.radius.card,
      backgroundColor: theme.colors[t.bg],
      borderWidth: theme.layout.hairline,
      borderColor: theme.colors[t.border],
    },
  ];
  const content = (
    <>
      <Icon name={icon ?? t.icon} color={t.fg} />
      <View style={[styles.body, { gap: theme.space[1] }]}>
        <Text variant="body" weight={700} color={t.fg}>
          {title}
        </Text>
        {text ? (
          <Text variant="bodySmall" color="text">
            {text}
          </Text>
        ) : null}
        {action ? <View style={{ marginTop: theme.space[2] }}>{action}</View> : null}
      </View>
      {trailing}
    </>
  );
  const label = text ? `${title}. ${text}` : title;
  if (!onPress) {
    return (
      // With an interactive `trailing` or `action`, don't merge: screen readers must still reach it.
      <View testID={testID} accessible={!trailing && !action} accessibilityLabel={trailing || action ? undefined : label} style={frame}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [frame, pressFeedback(pressed)]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  body: { flex: 1 },
});
