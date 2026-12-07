// Android back rules (ARCHITECTURE §7): an open sheet closes first, then the drawer, then the stack goes
// back. React Native calls the most recently added BackHandler listener first, so a sheet that registers
// this while open (C11 BottomSheet) runs before the drawer's own listener. Return true = handled.
import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

export function useBackHandler(enabled: boolean, onBack: () => boolean): void {
  const handler = useRef(onBack);
  handler.current = onBack;
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => handler.current());
    return () => sub.remove();
  }, [enabled]);
}
