// Test helpers: the real mock backend behind api.call, a signed-in session per demo login, and a tiny
// renderHook on react-test-renderer (kept for the C07/C08 hook tests; new component tests use RNTL via
// test-utils/renderWithProviders, C09). Not a test file.
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api, configureApi, resetApiConfig } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { configureSession, resetSessionForTests, setSession } from '../../api/session';
import { clearMockHandlers, resetMockOptions } from '../../api/transport/mock';
import type { LoginResponse } from '../../api/types/auth';
import { mockClock } from '../clock';
import { resetMockRealtime } from '../realtime';
import { resetDb } from '../db';
import { installMocks } from '../index';
import { setMockScenario } from '../scenarios';

const mounted: { unmount: () => void; client: QueryClient }[] = [];

/** Call in a describe/file: fresh db, handlers, session and API config around every test. */
export function setupMockBackend(): void {
  beforeEach(() => {
    resetDb();
    clearMockHandlers();
    installMocks({ latencyMs: [0, 0] });
    resetApiConfig();
    configureApi({ acceptLanguage: () => 'en' });
    resetSessionForTests();
    setMockScenario(null);
  });
  afterEach(() => {
    for (const m of mounted.splice(0)) {
      m.unmount();
      m.client.clear();
    }
    resetMockOptions();
    setMockScenario(null);
    mockClock.reset();
    resetMockRealtime();
  });
}

/** Signs in through the mock login and wires an in-memory "Keychain". Returns the login response. */
export async function signInAs(email: string, password = 'secret123'): Promise<LoginResponse & { stored: () => string | null }> {
  let stored: string | null = null;
  configureSession({
    getRefreshToken: async () => stored,
    saveTokens: async pair => {
      stored = pair.refreshToken;
    },
    clearTokens: async () => {
      stored = null;
    },
  });
  const res = await api.call(endpoints.auth.login, {
    body: { email, password, device: { pushToken: '', platform: 'android', locale: 'en' } },
  });
  await setSession(res);
  return { ...res, stored: () => stored };
}

export function newTestQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

export interface HookHandle<T> {
  current: () => T;
  client: QueryClient;
  unmount: () => void;
}

export async function renderHook<T>(hook: () => T, client: QueryClient = newTestQueryClient()): Promise<HookHandle<T>> {
  let value: T | undefined;
  function Probe() {
    value = hook();
    return null;
  }
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    );
  });
  const unmount = () => act(() => renderer?.unmount());
  mounted.push({ unmount, client });
  return { current: () => value as T, client, unmount };
}

/** Polls (inside act) until the assertion passes. */
export async function waitFor(assertion: () => void, timeoutMs = 2000): Promise<void> {
  const start = Date.now();
  for (;;) {
    try {
      assertion();
      return;
    } catch (e) {
      if (Date.now() - start > timeoutMs) {
        throw e;
      }
    }
    await act(async () => {
      await new Promise<void>(r => setTimeout(r, 5));
    });
  }
}
