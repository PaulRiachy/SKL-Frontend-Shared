// Blueprint C64 InvoiceRow. Fees (#30), prototype `.list-item` S:1999 / P:3136: a category icon (green once
// paid), the title, "2026–2027 · Due 15 Dec", and at the end the amount (tabular) over Paid / Unpaid.
// Variants: unpaid · paid (pressable: opens the receipt) · with a selection box (parent, #30: pay a selection).
// Title and detail are server labels. Read as one element.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { FeeCategory, FeeItem } from '../../../api/types/fees';
import { useLargeText } from '../../../hooks/useLargeText';
import { isoRanges } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatUSD } from '../../../utils/format';
import { haptics } from '../../../utils/haptics';
import { Icon, type IconName } from '../../primitives/Icon';
import { StatusBadge, statusTone } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

const CATEGORY_ICON: Record<FeeCategory, IconName> = {
  tuition: 'graduation-cap',
  bus: 'bus',
  books: 'book-open',
  activities: 'palette',
  other: 'wallet',
};

export interface InvoiceRowProps {
  fee: FeeItem;
  /** With `onToggle`: the selection box (parent checkout). */
  selected?: boolean;
  onToggle?: (next: boolean) => void;
  /** Paid rows: open the receipt. Ignored when `onToggle` is given. */
  onPress?: () => void;
  divider?: boolean;
  testID?: string;
}

export function InvoiceRow({ fee, selected = false, onToggle, onPress, divider = false, testID = 'invoiceRow' }: InvoiceRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const paid = fee.status === 'paid';
  const when =
    paid && fee.paidOn
      ? t('fees.paidOn', { date: formatDay(fee.paidOn, language, 'short') })
      : t('fees.dueOn', { date: formatDay(fee.dueDate, language, 'short') });
  const meta = [fee.detail && language === 'ar' ? isoRanges(fee.detail) : fee.detail, when].filter(Boolean).join(' · ');
  const amount = formatUSD(fee.amount, language);
  const status = t(paid ? 'fees.paid' : 'fees.unpaid');
  const label = [fee.title, meta, amount, status].join(', ');
  const box = theme.layout.checkbox;

  const price = (
    <View style={[large ? styles.under : styles.end, { gap: large ? theme.space[2] : theme.space[1] }]}>
      <Text variant="body" weight={800} tabular testID={`${testID}.amount`}>
        {amount}
      </Text>
      <StatusBadge label={status} tone={statusTone(fee.status)} size="S" testID={`${testID}.status`} />
    </View>
  );

  const body = (
    <>
      {onToggle ? (
        <View
          style={[
            styles.center,
            {
              width: box,
              height: box,
              borderRadius: theme.radius.badge,
              borderWidth: theme.layout.focusBorder,
              borderColor: selected ? theme.colors.accent : theme.colors.textMuted,
              backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
            },
          ]}
        >
          {selected ? <Icon name="check" size={theme.layout.iconButtonIcon} color="onAccent" /> : null}
        </View>
      ) : null}
      <View
        style={[
          styles.center,
          {
            width: theme.layout.listIcon,
            height: theme.layout.listIcon,
            borderRadius: theme.radius.input,
            backgroundColor: paid ? theme.colors.successSoft : theme.colors.accentSoft,
          },
        ]}
      >
        <Icon
          name={CATEGORY_ICON[fee.category] ?? CATEGORY_ICON.other}
          size={theme.layout.iconButtonIcon}
          color={paid ? 'successOn' : 'accent'}
        />
      </View>
      <View style={[styles.main, { gap: theme.space[1] }]}>
        <Text variant="body" weight={700}>
          {fee.title}
        </Text>
        <Text variant="bodySmall" color="textMuted">
          {meta}
        </Text>
        {large ? price : null}
      </View>
      {large ? null : price}
      {onPress && !onToggle ? <Icon name="chevron-right" size={theme.layout.iconButtonIcon} color="textMuted" /> : null}
    </>
  );
  const frame = [
    styles.row,
    {
      gap: theme.space[3],
      paddingVertical: theme.space[3],
      minHeight: theme.layout.listRowMinHeight,
    },
    divider ? { borderBottomWidth: theme.layout.hairline, borderBottomColor: theme.colors.border } : null,
  ];

  if (!onToggle && !onPress) {
    return (
      <View testID={testID} accessible accessibilityLabel={label} style={frame}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole={onToggle ? 'checkbox' : 'button'}
      accessibilityState={onToggle ? { checked: selected } : undefined}
      accessibilityLabel={label}
      accessibilityHint={onToggle ? undefined : t('fees.openReceipt')}
      onPress={() => {
        if (onToggle) {
          haptics.light();
          onToggle(!selected);
          return;
        }
        onPress?.();
      }}
      style={({ pressed }) => [frame, pressFeedback(pressed)]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1 },
  end: { alignItems: 'flex-end' },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
