// Server text in another script than the UI (a teacher's Arabic comment in the English app, a French one in
// the Arabic app) sits on the side of ITS script, like the prototype's dir="rtl" on comments (C17).
// Android ignores `writingDirection` and reads textAlign 'left'/'right' as start/end in an RTL layout, so the
// physical side is chosen against the current layout direction.
import { I18nManager, type TextStyle } from 'react-native';
import { hasArabic } from '../theme';

export function alignForScript(text: string, layoutRTL: boolean = I18nManager.isRTL): TextStyle['textAlign'] {
  const textRTL = hasArabic(text);
  // Same direction as the layout → its start side ('left' = start under RTL on Android); otherwise the end.
  return textRTL === layoutRTL ? 'left' : 'right';
}

export function writingDirectionFor(text: string): TextStyle['writingDirection'] {
  return hasArabic(text) ? 'rtl' : 'ltr';
}
