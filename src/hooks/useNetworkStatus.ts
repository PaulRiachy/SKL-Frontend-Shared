// Connectivity for the OfflineBanner (blueprint C50) and TanStack's onlineManager.
// - Device state comes from NetInfo. `isInternetReachable === null` (still probing) counts as online.
// - Mock mode: the `offline` scenario (API-LAYER §4) also reads as offline, so the banner shows on the
//   emulator and in Detox without turning the network off.
import { useEffect, useState } from 'react';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { mockScenarioOverride } from '../mocks/scenarios';
import { envMockScenario, isMockMode } from '../utils/env';

export function isMockOffline(): boolean {
  return isMockMode() && (mockScenarioOverride() ?? envMockScenario()) === 'offline';
}

export function isOnlineState(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

/** True while the phone is online (and the mock scenario is not `offline`). */
export function useNetworkStatus(): { isOnline: boolean } {
  const [deviceOnline, setDeviceOnline] = useState(true);
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => setDeviceOnline(isOnlineState(state)));
    return unsubscribe;
  }, []);
  return { isOnline: deviceOnline && !isMockOffline() };
}

let wired = false;

/**
 * Lets TanStack Query pause queries while offline and refetch on reconnect (ARCHITECTURE §10).
 * Called once by AppRoot. Idempotent.
 */
export function wireOnlineManager(): void {
  if (wired) {
    return;
  }
  wired = true;
  onlineManager.setEventListener(setOnline =>
    NetInfo.addEventListener(state => setOnline(isOnlineState(state))),
  );
}
