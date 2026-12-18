// #30 Fees (spec-screens #30–#32, prototypes S `fees` @1990, P `fees` @2883). The balance hero (the server's totals),
// then the unpaid and the paid items (a tap on a paid one opens the receipt). The list arrives ordered.
// Students read only: a callout instead of a Pay button ("managed by a parent", spec rule), both lists under each other.
// With a `Checkout` (the Parent app, C26): "Pay all" in the hero, Outstanding / History tabs, boxes to pay a selection.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { FeeItem, SavedCard, StudentFees } from '../../../api/types/fees';
import { HeroCard } from '../../../components/data-display/HeroCard';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { InvoiceRow } from '../../../components/domain/InvoiceRow';
import { Callout } from '../../../components/feedback/Callout';
import { Screen } from '../../../components/layout/Screen';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { SegmentedControl } from '../../../components/primitives/SegmentedControl';
import { Text } from '../../../components/primitives/Text';
import { useRole } from '../../../hooks/useRole';
import { useStudentScope } from '../../../hooks/useStudentScope';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatUSD } from '../../../utils/format';
import { useCmsConfig } from '../../config/api';
import { useStudentHome } from '../../home/api';
import { ReceiptSheet } from '../components/ReceiptSheet';
import { feesTotal, useStudentFees } from '../api';

type Tab = 'due' | 'paid';

/** What the screen gives the app's checkout (#31). It stays mounted; `fees` opens it. */
export interface FeesCheckoutProps {
  fees: FeeItem[] | null;
  studentId: string;
  savedCards: SavedCard[];
  onClose: () => void;
  /** Paid, or found to be paid: the screen clears its selection. */
  onPaid: () => void;
}

export interface FeesScreenProps {
  /** Paying is parent only, so its sheet lives in the Parent app. Without it the screen is read only. */
  Checkout?: React.ComponentType<FeesCheckoutProps>;
}

export function FeesScreen({ Checkout }: FeesScreenProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const scope = useStudentScope();
  const fees = useStudentFees(scope.studentId, language);
  // "Omar Haddad · EB9 B · 2026–2027": the class comes with the (cached) home response.
  const home = useStudentHome(role === 'student' ? scope.studentId : undefined);
  const className = scope.className ?? home.data?.student.class;
  const year = useCmsConfig(role, language).data?.academicConfig.academicYear?.replace('-', '–');
  const ltr = (s: string | undefined) => (s && language === 'ar' ? isoLTR(s) : s);
  const [receipt, setReceipt] = useState<FeeItem | null>(null);
  const canPay = !!Checkout;
  const [tab, setTab] = useState<Tab>('due');
  const [selected, setSelected] = useState<string[]>([]);
  const [checkout, setCheckout] = useState<FeeItem[] | null>(null);
  const unpaid = fees.data?.items.filter(f => f.status === 'unpaid') ?? [];
  // A fee that was paid meanwhile drops out of the selection.
  const chosen = canPay ? unpaid.filter(f => selected.includes(f.feeId)) : [];
  const toggle = (feeId: string, next: boolean) =>
    setSelected(ids => (next ? [...ids, feeId] : ids.filter(id => id !== feeId)));

  const list = (items: FeeItem[], emptyText: string, testID: string) =>
    items.length > 0 ? (
      <Card style={{ paddingVertical: theme.space[1] }} testID={testID}>
        {items.map((fee, i) => (
          <InvoiceRow
            key={fee.feeId}
            fee={fee}
            divider={i < items.length - 1}
            selected={selected.includes(fee.feeId)}
            onToggle={canPay && fee.status === 'unpaid' ? next => toggle(fee.feeId, next) : undefined}
            onPress={fee.receiptId ? () => setReceipt(fee) : undefined}
            testID={`fees.row.${fee.feeId}`}
          />
        ))}
      </Card>
    ) : (
      <Card testID={`${testID}.empty`}>
        <Text variant="body" color="textMuted" align="center">
          {emptyText}
        </Text>
      </Card>
    );

  return (
    <>
      <Screen
        testID="fees"
        header={{
          title: t('fees.title'),
          subtitle: [scope.fullName, ltr(className), ltr(year)].filter(Boolean).join(' · '),
        }}
        query={fees}
        isEmpty={(d: StudentFees) => d.items.length === 0}
        empty={{ icon: 'wallet', title: t('fees.empty.title'), message: t('fees.empty.message') }}
        skeleton={{ variant: 'card', count: 3 }}
        footer={
          chosen.length > 0 && tab === 'due' ? (
            <Button
              label={t('fees.paySelected', { amount: formatUSD(feesTotal(chosen), language) })}
              onPress={() => setCheckout(chosen)}
              testID="fees.paySelected"
            />
          ) : undefined
        }
      >
        {(d: StudentFees) => (
          <View style={{ gap: theme.space[4] }}>
            <HeroCard
              testID="fees.hero"
              eyebrow={t('fees.outstanding')}
              title={d.outstandingCount > 0 ? t('fees.itemsDue', { count: d.outstandingCount }) : t('fees.allPaid')}
              caption={d.nextDue ? t('fees.nextDue', { date: formatDay(d.nextDue, language, 'short') }) : undefined}
              value={formatUSD(d.outstanding, language)}
              action={
                canPay && d.outstandingCount > 0
                  ? {
                      label: t('fees.payAll', { amount: formatUSD(d.outstanding, language) }),
                      onPress: () => setCheckout(unpaid),
                      testID: 'fees.payAll',
                    }
                  : undefined
              }
            />
            {role === 'student' ? (
              <Callout tone="info" title={t('fees.managedTitle')} text={t('fees.managedBody')} testID="fees.managed" />
            ) : null}
            {canPay ? (
              <View style={{ gap: theme.space[3] }}>
                <SegmentedControl<Tab>
                  segments={[
                    { key: 'due', label: t('fees.tab.due') },
                    { key: 'paid', label: t('fees.tab.paid') },
                  ]}
                  value={tab}
                  onChange={setTab}
                  testID="fees.tabs"
                />
                {tab === 'due' && unpaid.length > 1 ? (
                  <Text variant="bodySmall" color="textMuted" testID="fees.selectHint">
                    {t('fees.selectHint')}
                  </Text>
                ) : null}
                {tab === 'due'
                  ? list(unpaid, t('fees.noInvoices'), 'fees.invoices')
                  : list(d.items.filter(f => f.status === 'paid'), t('fees.noHistory'), 'fees.history')}
              </View>
            ) : (
              <>
                <View>
                  <SectionHeader title={t('fees.invoices')} testID="fees.invoicesHeader" />
                  {list(unpaid, t('fees.noInvoices'), 'fees.invoices')}
                </View>
                <View>
                  <SectionHeader title={t('fees.history')} testID="fees.historyHeader" />
                  {list(d.items.filter(f => f.status === 'paid'), t('fees.noHistory'), 'fees.history')}
                </View>
              </>
            )}
            <Text variant="caption" color="textMuted" align="center" testID="fees.footer">
              {t('fees.footer')}
            </Text>
          </View>
        )}
      </Screen>
      <ReceiptSheet fee={receipt} onClose={() => setReceipt(null)} />
      {Checkout ? (
        <Checkout
          fees={checkout}
          studentId={scope.studentId ?? ''}
          savedCards={fees.data?.savedCards ?? []}
          onClose={() => setCheckout(null)}
          onPaid={() => setSelected([])}
        />
      ) : null}
    </>
  );
}
