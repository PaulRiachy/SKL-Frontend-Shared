// Build-time environment (react-native-config, .env.mock | .env.hybrid | .env.live).
import Config from 'react-native-config';

export type ApiMode = 'mock' | 'hybrid' | 'live';

export function apiMode(): ApiMode {
  const mode = Config.API_MODE;
  return mode === 'hybrid' || mode === 'live' ? mode : 'mock';
}

export function isMockMode(): boolean {
  return apiMode() === 'mock';
}
