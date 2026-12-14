// Keeps the focused field of a sheet above the keyboard (C27: "Number of copies" on #47 was covered).
// gorhom only reacts to its own BottomSheetTextInput; ours is the shared TextField. And with edge-to-edge (Android 15)
// `adjustResize` no longer shrinks the window, so the keyboard simply lies over the sheet.
// While it is open the content gets extra space below (as much as the keyboard covers, 0 where the window did shrink),
// and the focused field is scrolled above the keyboard, also when the focus moves to another field.
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, TextInput, type View } from 'react-native';
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet';
import { useTheme } from '../../../theme';

interface Measurable {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
}
/** React Native's ScrollView has it; gorhom's type leaves it out. */
type ScrollRef = BottomSheetScrollViewMethods & { getNativeScrollRef?: () => Measurable | null };

interface Box {
  top: number;
  bottom: number;
}

function measure(node: Measurable | null | undefined): Promise<Box | null> {
  return new Promise(resolve => {
    if (!node?.measureInWindow) {
      resolve(null);
      return;
    }
    node.measureInWindow((_x, y, _w, height) => resolve({ top: y, bottom: y + height }));
  });
}

/** Where to scroll so that `field` ends `margin` above the keyboard. null = it already does. */
export function offsetAboveKeyboard(field: Box, content: Box, scroll: Box, keyboardTop: number, margin: number): number | null {
  const hidden = field.bottom + margin - Math.min(keyboardTop, scroll.bottom);
  return hidden > 0 ? scroll.top - content.top + hidden : null;
}

export function useSheetKeyboard(visible: boolean) {
  const theme = useTheme();
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
  const keyboardTop = useRef<number | null>(null);
  const [covered, setCovered] = useState(0);
  // Room for the error line under the field too.
  const margin = theme.space[7];
  const delay = theme.motion.sheet;

  const scrollNode = () => (scrollRef.current as ScrollRef | null)?.getNativeScrollRef?.();

  const reveal = useCallback(async () => {
    const field = TextInput.State.currentlyFocusedInput() as Measurable | null;
    const [f, c, s] = await Promise.all([measure(field), measure(contentRef.current), measure(scrollNode())]);
    if (f && c && s && keyboardTop.current !== null) {
      const y = offsetAboveKeyboard(f, c, s, keyboardTop.current, margin);
      if (y !== null) {
        scrollRef.current?.scrollTo({ y, animated: true });
      }
    }
  }, [margin]);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    const show = Keyboard.addListener('keyboardDidShow', async e => {
      keyboardTop.current = e.endCoordinates.screenY;
      const s = await measure(scrollNode());
      if (s && keyboardTop.current !== null) {
        setCovered(Math.max(0, s.bottom - keyboardTop.current));
      }
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = null;
      setCovered(0);
    });
    return () => {
      show.remove();
      hide.remove();
      keyboardTop.current = null;
      setCovered(0);
    };
  }, [visible]);

  // Once the extra space is laid out: an auto-height sheet first grows by it.
  useEffect(() => {
    if (!covered) {
      return undefined;
    }
    const timer = setTimeout(reveal, delay);
    return () => clearTimeout(timer);
  }, [covered, delay, reveal]);

  /** A field inside the sheet got the focus. Before the keyboard is up there is nothing to do yet. */
  const onFieldFocus = useCallback(() => {
    if (keyboardTop.current !== null) {
      reveal();
    }
  }, [reveal]);

  return { scrollRef, contentRef, covered, onFieldFocus };
}
