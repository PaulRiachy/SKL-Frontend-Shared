// Blueprint C03 IconButton. Headers: menu, language, bell, search, add, calendar, mark all read.
// Hit area at least 44 × 44 even when the icon is smaller. Badge shows 1–99, then '99+'.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme, type ColorToken } from '../../../theme';
import { Icon, type IconName } from '../Icon';
import { Text } from '../Text';
import { usePressFeedback } from '../usePressFeedback';

/** translucent: on an accent header · outline: on a white surface · plain: no chrome (inside fields). */
export type IconButtonVariant = 'translucent' | 'outline' | 'plain' | 'soft';
/** A status colour for the icon (and the fill of `soft`): call = success, remove = danger (prototype P `child`). */
export type IconButtonTone = 'success' | 'danger';

export interface IconButtonProps {
  icon: IconName;
  /** Turns the button into a pill with a label (language 'EN'). */
  label?: string;
  badge?: number;
  variant?: IconButtonVariant;
  /** With `plain` or `soft`. */
  tone?: IconButtonTone;
  disabled?: boolean;
  /** On/off buttons (captions): read as selected or not. */
  selected?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  testID?: string;
}

export const MAX_BADGE = 99;
/** The count badge sits on a 44 pt button: let it grow to 1.5×, not 2×, so it doesn't cover the icon. */
const BADGE_MAX_FONT_SCALE = 1.5;

export function formatBadge(count: number): string {
  return count > MAX_BADGE ? `${MAX_BADGE}+` : String(count);
}

export function IconButton({
  icon,
  label,
  badge,
  variant = 'outline',
  tone,
  disabled = false,
  selected,
  onPress,
  accessibilityLabel,
  testID,
}: IconButtonProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const size = theme.layout.iconButton;
  const fg: ColorToken = variant === 'translucent' ? 'onAccentFill' : tone === 'success' ? 'successOn' : tone === 'danger' ? 'dangerOn' : 'text';
  const showBadge = typeof badge === 'number' && badge > 0;
  const a11yLabel = showBadge ? t('common.badgeCount', { label: accessibilityLabel, count: badge }) : accessibilityLabel;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={selected === undefined ? { disabled } : { disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minWidth: size,
          minHeight: size,
          borderRadius: theme.radius.input,
          gap: theme.space[1],
          paddingHorizontal: label ? theme.space[3] : 0,
          opacity: disabled ? theme.layout.disabledOpacity : 1,
        },
        variant === 'outline' && {
          backgroundColor: theme.colors.surface,
          borderWidth: theme.layout.hairline,
          borderColor: theme.colors.border,
        },
        variant === 'translucent' && { backgroundColor: theme.colors.translucentOnAccent },
        variant === 'soft' && { backgroundColor: tone === 'success' ? theme.colors.successSoft : tone === 'danger' ? theme.colors.dangerSoft : theme.colors.accentSoft },
        pressFeedback(pressed),
      ]}
    >
      <Icon name={icon} size={theme.layout.iconButtonIcon} color={fg} />
      {label ? (
        <Text variant="bodySmall" weight={800} color={fg}>
          {label}
        </Text>
      ) : null}
      {showBadge ? (
        <View
          testID={testID ? `${testID}.badge` : undefined}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[
            styles.badge,
            {
              top: -theme.space[1],
              end: -theme.space[1],
              minWidth: theme.layout.countBadge,
              minHeight: theme.layout.countBadge,
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.space[1],
              backgroundColor: variant === 'translucent' ? theme.colors.onAccentFill : theme.colors.danger,
            },
          ]}
        >
          <Text
            variant="caption"
            weight={800}
            tabular
            maxFontSizeMultiplier={BADGE_MAX_FONT_SCALE}
            color={variant === 'translucent' ? 'accentFill' : 'onAccent'}
          >
            {formatBadge(badge)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
