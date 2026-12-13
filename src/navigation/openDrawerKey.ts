// Opens a drawer key's root screen with params: a homework from the Agenda, a lesson, a notification's target (C22).
// Each key is its own native stack (createRoleDrawer), and `navigate('homework', { homeworkId })` gives the params to
// that stack, never to the screen inside it. They have to be addressed to the root screen by name.
import type { NavigationProp, ParamListBase } from '@react-navigation/native';

/** Route name of a key's root screen in its stack. */
export const rootRouteFor = (key: string): string => `${key}.root`;

export function openDrawerKey(
  navigation: Pick<NavigationProp<ParamListBase>, 'navigate'>,
  key: string,
  params?: Record<string, unknown>,
): void {
  if (params) {
    // `pop`: back to the root when a detail (the viewer) was left open, instead of a second root on top.
    navigation.navigate(key, { screen: rootRouteFor(key), params, pop: true });
  } else {
    navigation.navigate(key);
  }
}
