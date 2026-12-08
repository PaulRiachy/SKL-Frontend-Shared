// Blueprint §2.5 motion: press feedback for buttons, icon buttons and cards. Rows and checkboxes dim
// instead (a scaled full-width row looks like a jump). A slight scale (prototype
// `:active{transform:scale(.98)}`), or an opacity dip when the system "reduce motion" setting is on.
import type { ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '../../theme';

export function usePressFeedback(): (pressed: boolean) => ViewStyle | null {
  const theme = useTheme();
  const reduced = useReducedMotion();
  return pressed =>
    pressed
      ? reduced
        ? { opacity: theme.layout.pressedOpacity }
        : { transform: [{ scale: theme.layout.pressedScale }] }
      : null;
}
