// Blueprint C09 DrawerHeader. Top of the drawer, all roles: accent fill with the cedar watermark (like
// the Home hero), 48 avatar (white, accent initials), name 16/800, line 2 (student "class · school",
// parent "Parent · n children · school", teacher "subject · school"). Stays fixed while the list scrolls.
// Optional `onPress` (parent: opens Profile, prototype P:502). The drawer panel starts below the status bar
// (createRoleDrawer, ADR-018), so no top inset here.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';
import { CedarMark } from '../CedarMark';
import { InitialsAvatar } from '../InitialsAvatar';

export interface DrawerHeaderProps {
  initials?: string;
  photo?: string;
  name: string;
  line2?: string;
  onPress?: () => void;
  testID?: string;
}

export function DrawerHeader({ initials, photo, name, line2, onPress, testID = 'drawer.header' }: DrawerHeaderProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const frame = [
    styles.row,
    {
      backgroundColor: theme.colors.accentFill,
      paddingTop: theme.space[5],
      paddingBottom: theme.space[4],
      paddingHorizontal: theme.space[5],
      gap: theme.space[3],
    },
  ];
  const content = (
    <>
      <CedarMark size={theme.layout.watermark.drawerSize} testID={`${testID}.cedar`} />
      <InitialsAvatar initials={initials} photo={photo} />
      <View style={styles.grow}>
        <Text testID={`${testID}.name`} variant="body" weight={800} color="onAccentFill" numberOfLines={2}>
          {name}
        </Text>
        {line2 ? (
          <Text variant="caption" color="onAccentFill" numberOfLines={2}>
            {line2}
          </Text>
        ) : null}
      </View>
    </>
  );
  const a11yLabel = line2 ? `${name}, ${line2}` : name;
  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        accessibilityHint={t('drawer.profile')}
        onPress={onPress}
        style={({ pressed }) => [frame, pressFeedback(pressed)]}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View testID={testID} accessible accessibilityRole="header" accessibilityLabel={a11yLabel} style={frame}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  grow: { flex: 1 },
});
