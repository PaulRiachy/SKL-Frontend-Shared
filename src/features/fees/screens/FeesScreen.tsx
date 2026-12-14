// #30 Fees, student side, read only (spec-screens #30 #32, prototype S `fees` @1990). The balance hero (the
// server's totals), a callout instead of the prototype's Pay button ("managed by a parent", spec rule), then
// Invoices (unpaid) and Payment history (paid: a tap opens the receipt sheet). The list arrives ordered.
// Parents see the active child's without the callout (C24) and get the checkout on top of this in C26.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { FeeItem, StudentFees } from '../../../api/types/fees';
import { HeroCard } from '../../../components/data-display/HeroCard';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { InvoiceRow } from '../../../components/domain/InvoiceRow';
import { Callout } from '../../../components/feedback/Callout';
import { Screen } from '../../../components/layout/Screen';
import { Card } from '../../../components/primitives/Card';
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
import { useStudentFees } from '../api';

export function FeesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const scope = useStudentScope();
  const fees = useStudentFees(scope.studentId, language);
  // "Omar Haddad · EB9 B · 2026–2027": the class comes with the (cached) home response.
  const home = useStudentHome(role === 'student' ? scope.studentId : undefined);
  const className = scope.className ?? home.data?.student.class;
  const year = useCmsConfig(role, language).data?.academicConfig.academicYear.replace('-', '–');
  const ltr = (s: string | undefined) => (s && language === 'ar' ? isoLTR(s) : s);
  const [receipt, setReceipt] = useState<FeeItem | null>(null);

  const list = (items: FeeItem[], emptyText: string, testID: string) =>
    items.length > 0 ? (
      <Card style={{ paddingVertical: theme.space[1] }} testID={testID}>
        {items.map((fee, i) => (
          <InvoiceRow
            key={fee.feeId}
            fee={fee}
            divider={i < items.length - 1}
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
      >
        {(d: StudentFees) => (
          <View style={{ gap: theme.space[4] }}>
            <HeroCard
              testID="fees.hero"
              eyebrow={t('fees.outstanding')}
              title={d.outstandingCount > 0 ? t('fees.itemsDue', { count: d.outstandingCount }) : t('fees.allPaid')}
              caption={d.nextDue ? t('fees.nextDue', { date: formatDay(d.nextDue, language, 'short') }) : undefined}
              value={formatUSD(d.outstanding, language)}
            />
            {role === 'student' ? (
              <Callout tone="info" title={t('fees.managedTitle')} text={t('fees.managedBody')} testID="fees.managed" />
            ) : null}
            <View>
              <SectionHeader title={t('fees.invoices')} testID="fees.invoicesHeader" />
              {list(d.items.filter(f => f.status === 'unpaid'), t('fees.noInvoices'), 'fees.invoices')}
            </View>
            <View>
              <SectionHeader title={t('fees.history')} testID="fees.historyHeader" />
              {list(d.items.filter(f => f.status === 'paid'), t('fees.noHistory'), 'fees.history')}
            </View>
            <Text variant="caption" color="textMuted" align="center" testID="fees.footer">
              {t('fees.footer')}
            </Text>
          </View>
        )}
      </Screen>
      <ReceiptSheet fee={receipt} onClose={() => setReceipt(null)} />
    </>
  );
}
