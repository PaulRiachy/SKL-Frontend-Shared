// #37 Help & support (spec-screens #37; the student prototype only has a stub, so the layout is the parent's
// `help` @2859): the school card (cedar tile, name, location · office hours, phone, email, Call / Email), then
// "Frequently asked". Call and Email open the phone's own apps (spec #111). The prototype's "Message" button
// goes to the Administration, which is not a teacher: left out (ADR-029). Teachers also get "Contact support" (#38, C37) when #111 sends `supportCategories`.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { HelpContent } from '../../../api/types/help';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { Screen } from '../../../components/layout/Screen';
import { CedarMark } from '../../../components/navigation/CedarMark';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { useLargeText } from '../../../hooks/useLargeText';
import { isoLTR, isoRanges } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { openExternal } from '../../../services/openExternal';
import { useTheme } from '../../../theme';
import { formatPhone } from '../../../utils/phone';
import { useRole } from '../../../hooks/useRole';
import { useHelpContent } from '../api';
import { ContactSupportSheet } from '../components/ContactSupportSheet';
import { FaqRow } from '../components/FaqRow';

export function HelpScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const help = useHelpContent(useRole(), language);
  return (
    <Screen testID="help" header={{ title: t('help.title') }} query={help} skeleton={{ variant: 'card', count: 3 }}>
      {(d: HelpContent) => <Body d={d} />}
    </Screen>
  );
}

function Body({ d }: { d: HelpContent }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const large = useLargeText();
  const [contacting, setContacting] = useState(false);
  const { school } = d;
  const faqs = [...d.faqs].sort((a, b) => a.sortOrder - b.sortOrder);
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const open = (url: string) => {
    openExternal(url).catch(() => toast.show({ tone: 'error', message: t('settings.linkFailed') }));
  };
  const rows = [
    { key: 'phone', label: t('help.phone'), value: formatPhone(school.phone) },
    { key: 'email', label: t('help.email'), value: school.email },
  ].filter(r => r.value); // The CMS may leave a contact empty.
  return (
    <View style={{ gap: theme.space[4] }}>
      <Card testID="help.school">
        <View style={[styles.row, { gap: theme.space[3] }]}>
          <View
            style={[
              styles.brand,
              {
                width: theme.layout.brandTile.box,
                height: theme.layout.brandTile.box,
                borderRadius: theme.radius.input,
                backgroundColor: theme.colors.accentFill,
              },
            ]}
          >
            <CedarMark size={theme.layout.brandTile.logo} logo testID="help.logo" />
          </View>
          <View style={styles.grow}>
            <Text variant="body" weight={800}>
              {school.name}
            </Text>
            <Text variant="bodySmall" color="textMuted">
              {[school.location, ...school.officeHours.map(h => (language === 'ar' ? isoRanges(h) : h))].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>
        <View style={{ marginTop: theme.space[3] }}>
          {rows.map(r => (
            <View
              key={r.key}
              testID={`help.${r.key}`}
              accessible
              accessibilityLabel={`${r.label}, ${r.value}`}
              style={[
                large ? null : styles.row,
                large ? null : styles.between,
                {
                  gap: large ? theme.space[1] : theme.space[3],
                  paddingVertical: theme.space[3],
                  borderTopWidth: theme.layout.hairline,
                  borderTopColor: theme.colors.border,
                },
              ]}
            >
              <Text variant="bodySmall" color="textMuted">
                {r.label}
              </Text>
              <Text variant="bodySmall" weight={700} tabular style={styles.shrink}>
                {ltr(r.value)}
              </Text>
            </View>
          ))}
        </View>
        <View style={[large ? null : styles.row, { gap: theme.space[3], marginTop: theme.space[2] }]}>
          {school.phone ? (
            <View style={large ? null : styles.grow}>
              <Button
                label={t('help.call')}
                icon="phone"
                onPress={() => open(`tel:${school.phone}`)}
                accessibilityLabel={t('help.callA11y', { name: school.name })}
                testID="help.call"
              />
            </View>
          ) : null}
          {school.email ? (
            <View style={large ? null : styles.grow}>
              <Button
                label={t('help.email')}
                icon="mail"
                variant="secondary"
                onPress={() => open(`mailto:${school.email}`)}
                accessibilityLabel={t('help.emailA11y', { name: school.name })}
                testID="help.mail"
              />
            </View>
          ) : null}
        </View>
      </Card>

      {d.supportCategories && d.supportCategories.length > 0 ? (
        <>
          <Button
            label={t('helpSupport.contact')}
            icon="message-square-text"
            variant="outline"
            accessibilityHint={t('helpSupport.contactHint')}
            onPress={() => setContacting(true)}
            testID="help.contactSupport"
          />
          <ContactSupportSheet visible={contacting} categories={d.supportCategories} onClose={() => setContacting(false)} />
        </>
      ) : null}

      <View>
        <SectionHeader title={t('help.faqs')} testID="help.faqsHeader" />
        {faqs.length > 0 ? (
          <Card style={{ paddingVertical: theme.space[1] }} testID="help.faqs">
            {faqs.map((f, i) => (
              <FaqRow key={f.id} question={f.question} answer={language === 'ar' ? isoRanges(f.answer) : f.answer} divider={i < faqs.length - 1} testID={`help.faq.${f.id}`} />
            ))}
          </Card>
        ) : (
          <Card testID="help.noFaqs">
            <Text variant="body" color="textMuted" align="center">
              {t('help.noFaqs')}
            </Text>
          </Card>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  brand: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
