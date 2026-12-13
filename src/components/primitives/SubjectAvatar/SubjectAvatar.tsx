// Blueprint C30 SubjectAvatar. Timetable, homework, grades, materials, exams, agenda.
// Subject code on the subject colour, rounded square. The CMS colour wins (subjectColor). The code text
// is white, or dark where white is under 4.5:1 (onSubjectFor, ADR-015). Codes are never mirrored.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { onSubjectFor, subjectColor, useTheme, type TypeVariant } from '../../../theme';
import { Text } from '../Text';

export type SubjectAvatarSize = 32 | 40 | 48;

export interface SubjectAvatarProps {
  /** Subject code from the CMS subject list (`M`, `Ar`, `PE`). */
  code: string;
  /** Subject colour from the CMS; falls back to the known palette. */
  color?: string | null;
  size?: SubjectAvatarSize;
  /** Only where the subject is written nowhere else. By default the chip is decorative: the row says the subject (C22). */
  accessibilityLabel?: string;
  testID?: string;
}

const textVariant: Record<SubjectAvatarSize, TypeVariant> = { 32: 'caption', 40: 'bodySmall', 48: 'body' };

export function SubjectAvatar({ code, color, size = 40, accessibilityLabel, testID }: SubjectAvatarProps) {
  const theme = useTheme();
  const bg = subjectColor(code, color);
  const box = theme.layout.avatar[size];
  return (
    <View
      testID={testID}
      accessible={!!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!accessibilityLabel}
      style={[
        styles.base,
        {
          width: box,
          height: box,
          borderRadius: size === 32 ? theme.radius.badge : theme.radius.input,
          backgroundColor: bg,
        },
      ]}
    >
      <Text
        variant={textVariant[size]}
        weight={800}
        script="latin"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1}
        style={[styles.code, { color: onSubjectFor(bg) }]}
      >
        {code}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  code: { writingDirection: 'ltr' },
});
