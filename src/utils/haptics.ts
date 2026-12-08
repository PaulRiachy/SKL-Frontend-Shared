// Blueprint §2.5 haptics: light impact on toggle, hand-in success and signature saved; error notification
// on a failed submit. One wrapper so components never import the native library directly (ADR-015).
import HapticFeedback from 'react-native-haptic-feedback';

const options = { enableVibrateFallback: false, ignoreAndroidSystemSettings: false } as const;

export const haptics = {
  light(): void {
    HapticFeedback.trigger('impactLight', options);
  },
  error(): void {
    HapticFeedback.trigger('notificationError', options);
  },
};
