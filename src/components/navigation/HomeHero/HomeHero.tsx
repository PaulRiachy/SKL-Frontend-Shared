// Blueprint C02 HomeHero. Home of every role (the Home screen uses `Screen header={false}`).
// Prototype `.hero`: accent card below the status bar, full width, square top / rounded bottom corners (ADR-020,
// revising ADR-018), cedar watermark at the
// bottom-end corner (≤ 10 % opacity). Top row: menu + date / greeting / subtitle; language pill + bell.
// Then the IdentityCard and the KPI tiles in a 2-column grid (student 2, teacher 4 = 2 × 2).
// Parent KPIs sit under the hero on white (KpiTile tone="surface"), so `kpis` is optional.
import React, { useContext } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DrawerActions, NavigationContext } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HUGE_TEXT_SCALE, useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { KpiTile, type KpiTileProps } from '../../data-display/KpiTile';
import { IconButton } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';
import { CedarMark } from '../CedarMark';
import { IdentityCard, type IdentityCardProps } from '../IdentityCard';

export interface HomeHeroProps {
  /** Already formatted for the language ("Monday, 16 November"). */
  date: string;
  greeting: string;
  /** Third line ("EB9 B · Brevet class"). */
  subtitle?: string;
  identity: IdentityCardProps;
  kpis?: KpiTileProps[];
  /** Default: opens the drawer of the surrounding navigator. */
  onMenu?: () => void;
  onLanguage: () => void;
  /** Current language code shown in the pill ("EN"). */
  languageLabel: string;
  /** The language's name for screen readers. Default: the pill's code. */
  languageName?: string;
  onBell: () => void;
  /** Unread notifications, from GET /badges. */
  badge?: number;
  /** Skeleton KPI tiles (after 300 ms). */
  /** Default true. False inside `Screen hero`, which keeps the status-bar strip itself (opaque, fixed). */
  insetTop?: boolean;
  loading?: boolean;
  /** KPI tiles shown while loading when `kpis` is empty. Default 2. */
  loadingKpiCount?: number;
  testID?: string;
}

const KPI_COLUMNS = 2;

function inRows<T>(items: T[], columns: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += columns) {
    rows.push(items.slice(i, i + columns));
  }
  return rows;
}

export function HomeHero({
  date,
  greeting,
  subtitle,
  identity,
  kpis = [],
  onMenu,
  onLanguage,
  languageLabel,
  languageName,
  onBell,
  badge,
  insetTop = true,
  loading = false,
  loadingKpiCount = KPI_COLUMNS,
  testID = 'home.hero',
}: HomeHeroProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const large = useLargeText();
  // "15.6/20" doesn't fit half the width at 200%: a grade must never break across lines.
  const kpiColumns = useLargeText(HUGE_TEXT_SCALE) ? 1 : KPI_COLUMNS;
  // Read the context directly: stories and tests render the hero without a navigator.
  const navigation = useContext(NavigationContext);
  const handleMenu = onMenu ?? (() => navigation?.dispatch(DrawerActions.openDrawer()));

  const tiles: KpiTileProps[] =
    loading && kpis.length === 0
      ? Array.from({ length: loadingKpiCount }, (_, i) => ({ label: '', loading: true, testID: `${testID}.kpi.${i}` }))
      : kpis.map((k, i) => ({ testID: `${testID}.kpi.${i}`, ...k, loading: loading || k.loading, tone: 'onAccent' as const }));

  // Large text: the greeting gets the full width, under the three buttons.
  const welcome = (
    <View style={large ? null : styles.grow}>
      <Text variant="bodySmall" color="onAccentFill">
        {date}
      </Text>
      {/* At most two lines: long names shrink a little instead of wrapping to a third (C29). */}
      <Text
        testID={`${testID}.greeting`}
        variant="title1"
        color="onAccentFill"
        accessibilityRole="header"
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {greeting}
      </Text>
      {subtitle ? (
        <Text variant="caption" color="onAccentFill">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={{ paddingTop: insetTop ? insets.top : theme.space[0] }}>
      {/* The hero sits below the status bar (ADR-018), so the status bar icons follow the mode. */}
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View
        testID={testID}
        style={[
          styles.root,
          {
            backgroundColor: theme.colors.accentFill,
            paddingTop: theme.space[4],
            paddingHorizontal: theme.space[5],
            paddingBottom: theme.space[6],
            gap: theme.space[4],
            borderBottomStartRadius: theme.radius.sheet,
            borderBottomEndRadius: theme.radius.sheet,
          },
        ]}
      >
      <CedarMark testID={`${testID}.cedar`} />
      <View style={[styles.row, { gap: theme.space[3] }]}>
        {/* Top-aligned like the language + bell group, so all three buttons sit on one line (LTR and RTL). */}
        <View style={styles.top}>
          <IconButton
            variant="translucent"
            icon="menu"
            accessibilityLabel={t('drawer.open')}
            onPress={handleMenu}
            testID={`${testID}.menu`}
          />
        </View>
        {large ? <View style={styles.grow} /> : welcome}
        <View style={[styles.row, styles.top, { gap: theme.space[2] }]}>
          <IconButton
            variant="translucent"
            icon="globe"
            label={languageLabel}
            accessibilityLabel={t('home.hero.language', { language: languageName ?? languageLabel })}
            onPress={onLanguage}
            testID={`${testID}.language`}
          />
          <IconButton
            variant="translucent"
            icon="bell"
            badge={badge}
            accessibilityLabel={t('home.hero.notifications')}
            onPress={onBell}
            testID={`${testID}.bell`}
          />
        </View>
      </View>
      {large ? welcome : null}
      <IdentityCard testID={`${testID}.identity`} {...identity} />
      {tiles.length > 0 ? (
        <View style={{ gap: theme.space[3] }}>
          {inRows(tiles, kpiColumns).map((row, r) => (
            <View key={r} style={[styles.row, { gap: theme.space[3] }]}>
              {row.map((kpi, i) => (
                <KpiTile key={kpi.testID ?? i} {...kpi} />
              ))}
              {row.length < kpiColumns ? <View style={styles.grow} /> : null}
            </View>
          ))}
        </View>
      ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignSelf: 'flex-start' },
  grow: { flex: 1 },
});
