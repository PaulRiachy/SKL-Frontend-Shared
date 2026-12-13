// Tests run at 100% text (jest.setupAfterEnv resets it). For the large-text layouts (C22): call before rendering.
import { Dimensions } from 'react-native';

export function setFontScale(fontScale: number): void {
  Dimensions.set({
    window: { ...Dimensions.get('window'), fontScale },
    screen: { ...Dimensions.get('screen'), fontScale },
  });
}
