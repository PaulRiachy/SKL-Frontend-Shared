// TEMPORARY (C04 "done when"): shows every token in light/dark, Latin/Arabic, for each role.
// Removed in C08 when AppRoot and navigation replace the smoke screen.
import React, { useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, iconMap, type IconName } from '../components/primitives/Icon';
import { Text } from '../components/primitives/Text';
import {
  ThemeProvider,
  onSubject,
  subjectColors,
  typeScale,
  useTheme,
  type AppearancePref,
  type ColorToken,
  type ElevationLevel,
  type Role,
  type Script,
  type TypeVariant,
} from '../theme';

const SAMPLE: Record<Script, string> = {
  latin: 'Homework due Thursday',
  arabic: 'الواجب مطلوب يوم الخميس',
};

const colorTokens: ColorToken[] = [
  'accent', 'accentSoft', 'onAccent',
  'bg', 'surface', 'text', 'textMuted', 'border',
  'success', 'successSoft', 'warning', 'warningSoft',
  'danger', 'dangerSoft', 'info', 'infoSoft',
];

export interface ThemeGalleryProps {
  initialRole: Role;
}

export function ThemeGallery({ initialRole }: ThemeGalleryProps) {
  const [role, setRole] = useState<Role>(initialRole);
  const [script, setScript] = useState<Script>('latin');
  return (
    <ThemeProvider role={role} script={script}>
      <GalleryBody role={role} setRole={setRole} script={script} setScript={setScript} />
    </ThemeProvider>
  );
}

interface BodyProps {
  role: Role;
  setRole: (r: Role) => void;
  script: Script;
  setScript: (s: Script) => void;
}

function GalleryBody({ role, setRole, script, setScript }: BodyProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const s = styles(t);
  return (
    <View style={s.root} testID="themeGallery.root">
      <StatusBar barStyle={t.isDark ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + t.space[4], paddingBottom: insets.bottom + t.space[7] }]}>
        <Text variant="display">Theme gallery</Text>
        <Text variant="bodySmall" color="textMuted">C04 · temporary</Text>

        <Section title="Appearance">
          <ChipRow<AppearancePref>
            values={['light', 'dark', 'system']}
            current={t.appearance}
            onPick={t.setAppearance}
            id="appearance"
          />
        </Section>
        <Section title="Role">
          <ChipRow<Role> values={['student', 'parent', 'teacher']} current={role} onPick={setRole} id="role" />
        </Section>
        <Section title="Script">
          <ChipRow<Script> values={['latin', 'arabic']} current={script} onPick={setScript} id="script" />
        </Section>

        <Section title="Colours">
          <View style={s.wrap}>
            {colorTokens.map(token => (
              <View key={token} style={s.swatchCell} testID={`themeGallery.swatch.${token}`}>
                <View style={[s.swatch, { backgroundColor: t.colors[token] }]} />
                <Text variant="caption">{token}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Subjects">
          <View style={s.wrap}>
            {Object.entries(subjectColors).map(([code, color]) => (
              <View key={code} style={[s.subject, { backgroundColor: color }]}>
                <Text variant="bodySmall" style={s.onColor}>{code}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Type scale">
          {(Object.keys(typeScale) as TypeVariant[]).map(v => (
            <View key={v} style={s.typeRow}>
              <Text variant="caption" color="textMuted">{v}</Text>
              <Text variant={v}>{SAMPLE[script]}</Text>
            </View>
          ))}
          <Text variant="caption" color="textMuted">mixed (Arabic title on a Latin screen)</Text>
          <Text>{SAMPLE.arabic}</Text>
        </Section>

        <Section title="Tabular numbers">
          {['18.5 / 20', '7.25 / 20', '$1,240.00', '08:05 – 09:00'].map(n => (
            <View key={n} style={s.numRow}>
              <Text tabular>{n}</Text>
              <Text color="textMuted">{n}</Text>
            </View>
          ))}
        </Section>

        <Section title="Spacing">
          {([1, 2, 3, 4, 5, 6, 7] as const).map(k => (
            <View key={k} style={s.spaceRow}>
              <Text variant="caption" tabular style={s.spaceLabel}>{t.space[k]}</Text>
              <View style={[s.spaceBar, { width: t.space[k] * 4 }]} />
            </View>
          ))}
        </Section>

        <Section title="Radius">
          <View style={s.wrap}>
            {(Object.keys(t.radius) as (keyof typeof t.radius)[]).map(r => (
              <View key={r} style={s.swatchCell}>
                <View style={[s.radiusTile, { borderRadius: Math.min(t.radius[r], t.space[7]) }]} />
                <Text variant="caption">{`${r} ${t.radius[r]}`}</Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Elevation">
          {(['card', 'header', 'sheet'] as ElevationLevel[]).map(e => (
            <View key={e} style={[s.elevCard, t.elevation[e]]}>
              <Text variant="title2">{e}</Text>
            </View>
          ))}
        </Section>

        <Section title="Icons (direction icons mirror in RTL)">
          <View style={s.wrap}>
            {(Object.keys(iconMap) as IconName[]).map(n => (
              <View key={n} style={s.iconCell}>
                <Icon name={n} />
                <Text variant="caption" color="textMuted" numberOfLines={1}>{n}</Text>
              </View>
            ))}
          </View>
        </Section>

        <View style={s.hero}>
          <Text variant="title1" color="onAccent">Accent hero</Text>
          <Text color="onAccent">onAccent on accent</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: t.space[6], gap: t.space[2] }}>
      <Text variant="overline" color="textMuted">{title}</Text>
      {children}
    </View>
  );
}

function ChipRow<T extends string>({
  values,
  current,
  onPick,
  id,
}: {
  values: T[];
  current: T;
  onPick: (v: T) => void;
  id: string;
}) {
  const t = useTheme();
  const s = styles(t);
  return (
    <View style={s.wrap}>
      {values.map(v => {
        const on = v === current;
        return (
          <Pressable
            key={v}
            onPress={() => onPick(v)}
            style={[s.chip, on && s.chipOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${id} ${v}`}
            testID={`themeGallery.${id}.${v}`}
          >
            <Text variant="bodySmall" color={on ? 'onAccent' : 'text'}>{v}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = (t: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: t.colors.bg },
    content: { paddingHorizontal: t.space.screenPadding },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] },
    swatchCell: { width: t.space[7] * 2.5, gap: t.space[1] },
    swatch: {
      height: t.space[7] * 1.5,
      borderRadius: t.radius.input,
      borderWidth: 1,
      borderColor: t.colors.border,
    },
    subject: {
      width: t.layout.minTouch,
      height: t.layout.minTouch,
      borderRadius: t.radius.input,
      alignItems: 'center',
      justifyContent: 'center',
    },
    onColor: { color: onSubject },
    typeRow: { gap: t.space[1] },
    numRow: { flexDirection: 'row', gap: t.space[6] },
    spaceRow: { flexDirection: 'row', alignItems: 'center', gap: t.space[3] },
    spaceLabel: { width: t.space[6] },
    spaceBar: { height: t.space[3], backgroundColor: t.colors.accent, borderRadius: t.radius.badge },
    radiusTile: { height: t.space[7] * 1.5, backgroundColor: t.colors.accentSoft, borderWidth: 1, borderColor: t.colors.accent },
    elevCard: {
      backgroundColor: t.colors.surface,
      borderRadius: t.radius.card,
      padding: t.space.cardPadding,
      marginBottom: t.space[3],
    },
    iconCell: { width: t.space[7] * 2.5, alignItems: 'center', gap: t.space[1], paddingVertical: t.space[2] },
    chip: {
      minHeight: t.layout.minTouch,
      paddingHorizontal: t.space[4],
      justifyContent: 'center',
      borderRadius: t.radius.pill,
      borderWidth: 1,
      borderColor: t.colors.border,
      backgroundColor: t.colors.surface,
    },
    chipOn: { backgroundColor: t.colors.accent, borderColor: t.colors.accent },
    hero: {
      marginTop: t.space[6],
      padding: t.space[5],
      borderRadius: t.radius.card,
      backgroundColor: t.colors.accent,
      gap: t.space[1],
    },
  });
