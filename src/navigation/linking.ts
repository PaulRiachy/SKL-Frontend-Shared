// Deep links and notification targets (ARCHITECTURE §7). Stub until push (C39) and messaging (C20):
// linking is off, and no notification target maps to a route yet.
// Later: `routeForTarget` maps `notification.target.screen` + params to a drawer key and its stack
// screen; for a parent's push the active child is switched first.
import type { LinkingOptions, ParamListBase } from '@react-navigation/native';

export interface NotificationTarget {
  screen: string;
  params?: Record<string, string>;
}

export interface RouteTarget {
  /** Drawer route key (a CMS key). */
  name: string;
  params?: Record<string, unknown>;
}

/** `scheme` is the app's URL scheme, e.g. `skl-student`. */
export function createLinking(scheme: string): LinkingOptions<ParamListBase> {
  return {
    enabled: false,
    prefixes: [`${scheme}://`],
    config: { screens: {} },
  };
}

export function routeForTarget(_target: NotificationTarget): RouteTarget | null {
  return null;
}
