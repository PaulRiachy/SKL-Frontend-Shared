// Internal helper (not a catalogue entry): the round initials-or-photo avatar of IdentityCard (C04),
// DrawerHeader (C09) and ChildCard (C07). Decorative: the card around it carries the name.
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTheme, type ColorToken } from '../../theme';
import { Text } from '../primitives/Text';

/** Initials sit in a fixed circle: let them grow a little with the font scale, not 2×. */
const INITIALS_MAX_FONT_SCALE = 1.3;

export interface InitialsAvatarProps {
  initials?: string;
  photo?: string;
  size?: number;
  /** Background: a theme colour token, or a server colour (child `avatarColor`). */
  bg?: ColorToken;
  bgColor?: string;
  fg?: ColorToken;
  fgColor?: string;
  /** Text style of the initials. Default body; title1 for the large Profile avatar. */
  variant?: 'body' | 'title1';
}

/** Initials of a person's name without the title: "Mrs. Rania Haddad" → "RH" (prototype P drawer and child profile). */
export function personInitials(name: string): string {
  return initialsOf(name.replace(/^(mr|mrs|ms|dr|m|mme|mlle)\.?\s+/i, ''));
}

/** Up to two letters, from a full name ("Omar Haddad" → "OH"). */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export function InitialsAvatar({ initials, photo, size, bg = 'onAccentFill', bgColor, fg = 'accentFill', fgColor, variant = 'body' }: InitialsAvatarProps) {
  const theme = useTheme();
  const d = size ?? theme.layout.avatar[48];
  const frame = { width: d, height: d, borderRadius: theme.radius.pill, backgroundColor: bgColor ?? theme.colors[bg] };
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, frame]}
    >
      {photo ? (
        <Image source={{ uri: photo }} style={[styles.photo, { borderRadius: theme.radius.pill }]} />
      ) : (
        <Text variant={variant} weight={800} maxFontSizeMultiplier={INITIALS_MAX_FONT_SCALE} style={fgColor ? { color: fgColor } : undefined} color={fg}>
          {initials ?? ''}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  photo: { width: '100%', height: '100%' },
});
