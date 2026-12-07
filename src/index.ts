// Public entry of @skl/shared. Apps import from '@skl/shared/<path>' (or '@skl/shared/index').
export * from './theme';
export { Text, MAX_FONT_SCALE } from './components/primitives/Text';
export type { TextProps } from './components/primitives/Text';
export { Icon } from './components/primitives/Icon';
export type { IconProps, IconName } from './components/primitives/Icon';
export { prefs } from './store/mmkv';
// Temporary (C04), removed in C08.
export { ThemeGallery } from './dev/ThemeGallery';
