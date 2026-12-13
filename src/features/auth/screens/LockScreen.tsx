// Biometric lock (C21, ADR-029): a cold start with a saved session and "Fingerprint or face login" on.
// Nothing has been requested or shown yet: the session is refreshed only after a successful scan.
// The system prompt opens by itself once; "Unlock" asks again; "Log out" is the way out (also when the
// phone no longer has biometrics). No prototype: the sign-in brand tile and greeting.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../../auth/AuthProvider';
import { Callout } from '../../../components/feedback/Callout';
import { CedarMark } from '../../../components/navigation/CedarMark';
import { Button } from '../../../components/primitives/Button';
import { Text } from '../../../components/primitives/Text';
import type { BiometricResult } from '../../../services/biometrics';
import { useTheme } from '../../../theme';
import { confirmLogout } from '../../../utils/confirmLogout';

export function LockScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { state, unlock, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [result, setResult] = useState<BiometricResult | null>(null);
  const name = state.status === 'locked' ? state.user.fullName.split(/\s+/)[0] : '';

  const ask = useCallback(async () => {
    setBusy(true);
    // A second failed scan shows (and announces) its message again.
    setResult(null);
    const r = await unlock({ title: t('lock.prompt'), cancel: t('common.cancel') });
    // On 'ok' the root navigator has already left this screen.
    if (r !== 'ok') {
      setResult(r);
      setBusy(false);
    }
  }, [unlock, t]);

  const asked = useRef(false);
  useEffect(() => {
    if (!asked.current) {
      asked.current = true;
      ask();
    }
  }, [ask]);

  const unavailable = result === 'unavailable';
  return (
    <SafeAreaView testID="lock" style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      {/* Scrolls: at 200% font scale Log out, the only way out without biometrics, must stay reachable. */}
      <ScrollView
        testID="lock.scroll"
        contentContainerStyle={[
          styles.content,
          { padding: theme.space.screenPadding, gap: theme.space[5], maxWidth: theme.layout.maxContentWidth },
        ]}
      >
        <View style={[styles.center, { gap: theme.space[3] }]}>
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
            <CedarMark size={theme.layout.brandTile.logo} logo testID="lock.logo" />
          </View>
          <Text variant="title1" align="center" accessibilityRole="header">
            {t('home.greeting', { name })}
          </Text>
          <Text variant="body" color="textMuted" align="center">
            {t('lock.body')}
          </Text>
        </View>
        {result ? (
          <View>
            <Callout
              announce
              tone={unavailable ? 'warning' : 'info'}
              title={t(unavailable ? 'lock.unavailable' : 'lock.failed')}
              testID="lock.message"
            />
          </View>
        ) : null}
        <View style={{ gap: theme.space[3] }}>
          {unavailable ? null : (
            <Button label={t('lock.unlock')} icon="scan-face" loading={busy} disabled={leaving} onPress={ask} testID="lock.unlock" />
          )}
          <Button
            variant="secondary"
            label={t('drawer.logout')}
            loading={leaving}
            onPress={() =>
              confirmLogout(t, () => {
                setLeaving(true);
                signOut();
              })
            }
            testID="lock.logout"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, width: '100%', alignSelf: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  brand: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
