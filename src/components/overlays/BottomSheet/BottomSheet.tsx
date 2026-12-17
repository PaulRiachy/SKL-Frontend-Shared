// Blueprint C43 BottomSheet (@gorhom/bottom-sheet modal). Homework, subject marks, sign, excuse,
// checkout, slot, edit profile, child switcher.
// Variants: auto height (content-sized) · full height (forms with the keyboard) · sticky footer buttons.
// Grab handle, dimmed backdrop (tap closes), swipe down closes, a close button for screen readers.
// Radius 28, 280 ms spring (none with reduce motion), sheet elevation, footer above the bottom inset.
// Android back closes the sheet first (useBackHandler, ARCHITECTURE §7). Focus moves to the title.
// Controlled: `visible` opens it; every close path (swipe, backdrop, back, ×) calls `onClose`.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetHandle,
  BottomSheetModal,
  BottomSheetScrollView,
  useBottomSheetSpringConfigs,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
  type BottomSheetFooterProps,
  type BottomSheetHandleProps,
} from '@gorhom/bottom-sheet';
import { useBackHandler } from '../../../navigation/useBackHandler';
import { useTheme } from '../../../theme';
import { IconButton } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';
import { useSheetPresence } from './sheetPresence';
import { useSheetKeyboard } from './useSheetKeyboard';

export type BottomSheetVariant = 'auto' | 'full';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Sticky footer (usually one or two Buttons). */
  footer?: React.ReactNode;
  /** Default 'auto'. Use 'full' for forms that open the keyboard. */
  variant?: BottomSheetVariant;
  /** testID prefix: `<id>`, `<id>.title`, `<id>.close`, `<id>.footer`. */
  testID?: string;
  children: React.ReactNode;
}

const FULL_SNAP = ['100%'];

/**
 * gorhom labels the sheet, its handle and its backdrop in English and makes the sheet one accessible element.
 * TalkBack gets the content itself, and × to close (C22). null removes a default.
 */
const NOT_A11Y = { accessible: false, accessibilityLabel: null, accessibilityRole: null, accessibilityHint: null } as const;

/** The library's own background is a TalkBack stop called "Bottom Sheet", in English (C22). */
function PlainBackground({ style, pointerEvents }: BottomSheetBackgroundProps) {
  return <View pointerEvents={pointerEvents} style={style} />;
}

/** Holds the footer's current content; the sheet pushes updates into it through `slot`. */
function FooterHost({ slot, initial }: { slot: React.MutableRefObject<((node: React.ReactNode) => void) | null>; initial: React.ReactNode }) {
  const [node, setNode] = useState<React.ReactNode>(initial);
  useEffect(() => {
    slot.current = setNode;
    return () => {
      slot.current = null;
    };
  }, [slot]);
  return <>{node}</>;
}

export function BottomSheet({ visible, onClose, title, footer, variant = 'auto', testID, children }: BottomSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const ref = useRef<BottomSheetModal>(null);
  const titleRef = useRef<React.ComponentRef<typeof View>>(null);
  // `visible` → false makes us call dismiss(), whose onDismiss must not call onClose a second time.
  const presented = useRef(false);
  const closingByProp = useRef(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const id = (part: string) => (testID ? `${testID}.${part}` : undefined);
  const footerID = id('footer');

  const animationConfigs = useBottomSheetSpringConfigs({
    duration: theme.motion.sheet,
    dampingRatio: 1,
    reduceMotion: ReduceMotion.System,
  });

  useEffect(() => {
    if (visible) {
      presented.current = true;
      ref.current?.present();
    } else if (presented.current) {
      closingByProp.current = true;
      ref.current?.dismiss();
    }
  }, [visible]);

  useSheetPresence(visible);
  const keyboard = useSheetKeyboard(visible);

  useBackHandler(visible, () => {
    onClose();
    return true;
  });

  const onChange = useCallback((index: number) => {
    if (index >= 0 && titleRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
    }
  }, []);

  // A sheet with steps (checkout, C26): the new step's title gets the focus, as on opening.
  const lastTitle = useRef(title);
  useEffect(() => {
    const changed = lastTitle.current !== title;
    lastTitle.current = title;
    if (changed && visible && presented.current && titleRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
    }
  }, [title, visible]);

  const onDismiss = useCallback(() => {
    presented.current = false;
    if (closingByProp.current) {
      closingByProp.current = false;
      return;
    }
    onClose();
  }, [onClose]);

  const scrim = theme.layout.scrimOpacity;
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} {...NOT_A11Y} appearsOnIndex={0} disappearsOnIndex={-1} opacity={scrim} pressBehavior="close" />
    ),
    [scrim],
  );

  const handleIndicator = useMemo(
    () => ({
      backgroundColor: theme.colors.border,
      width: theme.layout.sheetHandle.width,
      height: theme.layout.sheetHandle.height,
      borderRadius: theme.radius.pill,
    }),
    [theme],
  );
  const renderHandle = useCallback(
    (props: BottomSheetHandleProps) => <BottomSheetHandle {...props} {...NOT_A11Y} indicatorStyle={handleIndicator} />,
    [handleIndicator],
  );

  // The footer is rendered through a stable component and updated through a slot. Passing `footer` straight into
  // `renderFooter` gave gorhom a new `footerComponent` on every render of the form (every keystroke), so the footer
  // remounted and re-laid out while the user typed, and fast typing lost characters (C33).
  const footerSlot = useRef<((node: React.ReactNode) => void) | null>(null);
  const latestFooter = useRef(footer);
  latestFooter.current = footer;
  useEffect(() => {
    footerSlot.current?.(footer);
  }, [footer]);

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props}>
        <View
          testID={footerID}
          onLayout={e => setFooterHeight(e.nativeEvent.layout.height)}
          style={{
            gap: theme.space[2],
            paddingHorizontal: theme.space.screenPadding,
            paddingTop: theme.space[3],
            paddingBottom: insets.bottom + theme.space[3],
            backgroundColor: theme.colors.surface,
            borderTopWidth: theme.layout.hairline,
            borderTopColor: theme.colors.border,
          }}
        >
          <FooterHost slot={footerSlot} initial={latestFooter.current} />
        </View>
      </BottomSheetFooter>
    ),
    [footerID, insets.bottom, theme],
  );

  return (
    <BottomSheetModal
      ref={ref}
      onDismiss={onDismiss}
      onChange={onChange}
      // A dropdown (SelectField) opens its own sheet from inside a form sheet: push it over the form. The default
      // 'switch' minimised the form, whose onDismiss then closed it and left the dropdown stuck open (C35, Detox).
      stackBehavior="push"
      enableDynamicSizing={variant === 'auto'}
      snapPoints={variant === 'full' ? FULL_SNAP : undefined}
      topInset={insets.top}
      keyboardBehavior={variant === 'full' ? 'extend' : 'interactive'}
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      animationConfigs={animationConfigs}
      backdropComponent={renderBackdrop}
      footerComponent={footer ? renderFooter : undefined}
      // Light: a shadow on the container. Dark: the elevation is a border, so it goes on the rounded background.
      backgroundStyle={[
        { backgroundColor: theme.colors.surface, borderRadius: theme.radius.sheet },
        theme.isDark ? theme.elevation.sheet : null,
      ]}
      backgroundComponent={PlainBackground}
      {...NOT_A11Y}
      handleComponent={renderHandle}
      style={theme.isDark ? undefined : theme.elevation.sheet}
    >
      <BottomSheetScrollView
        ref={keyboard.scrollRef}
        testID={testID}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: theme.space.screenPadding,
          paddingBottom: (footer ? footerHeight : insets.bottom) + theme.space[4] + keyboard.covered,
        }}
      >
        <View ref={keyboard.contentRef} collapsable={false} onFocus={keyboard.onFieldFocus} style={{ gap: theme.space[4] }}>
        <View style={[styles.titleRow, { gap: theme.space[2] }]}>
          <View ref={titleRef} accessible={!!title} accessibilityRole={title ? 'header' : undefined} style={styles.flex}>
            {title ? (
              <Text testID={id('title')} variant="title2">
                {title}
              </Text>
            ) : null}
          </View>
          <IconButton variant="plain" icon="x" accessibilityLabel={t('common.close')} onPress={onClose} testID={id('close')} />
        </View>
        {children}
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
