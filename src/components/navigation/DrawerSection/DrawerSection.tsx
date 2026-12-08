// Blueprint C11 DrawerSection. A group of drawer rows: with a caps overline label (CMS group label,
// prototype `.drawer-sec` 10.5/800 uppercase, faint) or with a divider only (`.drawer-sep`, before Settings/Help).
import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../../theme';
import { Text } from '../../primitives/Text';

export interface DrawerSectionProps {
  label?: string;
  /** Hairline above the group (used when a later group has no label). */
  divider?: boolean;
  children: React.ReactNode;
  testID?: string;
}

export function DrawerSection({ label, divider = false, children, testID }: DrawerSectionProps) {
  const theme = useTheme();
  return (
    <View testID={testID} style={{ gap: theme.space[1] }}>
      {divider ? (
        <View
          testID={testID ? `${testID}.divider` : undefined}
          style={{
            height: theme.layout.hairline,
            backgroundColor: theme.colors.border,
            marginVertical: theme.space[2],
            marginHorizontal: theme.space[3],
          }}
        />
      ) : null}
      {label ? (
        <Text
          variant="overline"
          color="textMuted"
          accessibilityRole="header"
          style={{ paddingHorizontal: theme.space[3], paddingTop: theme.space[3], paddingBottom: theme.space[1] }}
        >
          {label}
        </Text>
      ) : null}
      {children}
    </View>
  );
}
