// The sheet is a portal in the same window, not a native modal, so TalkBack could swipe out of it into the
// screen behind (C22). AppRoot wraps the navigator in `SheetBackground`, which is hidden from screen readers
// while any BottomSheet is open. Without the wrapper (stories, tests) nothing happens.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

const SheetPresenceContext = createContext<(delta: 1 | -1) => void>(() => undefined);

export function SheetBackground({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(0);
  const change = useMemo(() => (delta: 1 | -1) => setOpen(n => n + delta), []);
  return (
    <SheetPresenceContext.Provider value={change}>
      <View
        testID="sheetBackground"
        style={styles.root}
        importantForAccessibility={open > 0 ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={open > 0}
      >
        {children}
      </View>
    </SheetPresenceContext.Provider>
  );
}

/** BottomSheet: counts itself while visible. */
export function useSheetPresence(visible: boolean): void {
  const change = useContext(SheetPresenceContext);
  useEffect(() => {
    if (!visible) {
      return;
    }
    change(1);
    return () => change(-1);
  }, [visible, change]);
}

const styles = StyleSheet.create({ root: { flex: 1 } });
