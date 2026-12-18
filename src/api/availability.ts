// Endpoints the backend does not have (ADR-049, API-DRIFT §2). A registry entry with `available: false`
// still answers in mock mode, but a live or hybrid build never sends it and never shows mock data instead.
// Screens ask `useFeatureAvailable(entry)` before showing the feature.
import type { AnyEndpoint } from './def';
import { apiMode } from '../utils/env';

/** `AppError.code` of a call refused because the backend has no such endpoint. */
export const NOT_AVAILABLE = 'NOT_AVAILABLE';

/** False only for an `available: false` entry in a live or hybrid build. Mock builds keep every feature. */
export function isEndpointAvailable(entry: AnyEndpoint): boolean {
  return entry.available || apiMode() === 'mock';
}

/** Hook form for screens. Constant for the life of the app (the mode is fixed at build time). */
export function useFeatureAvailable(...entries: AnyEndpoint[]): boolean {
  return entries.every(isEndpointAvailable);
}
