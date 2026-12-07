import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { MOCK_NOW_ISO, mockClock } from '../../mocks/clock';
import { currentNow, useNow } from '../useNow';

afterEach(() => mockClock.reset());

describe('useNow (mock mode, from jest.setup)', () => {
  it('returns the pinned mock clock', () => {
    expect(currentNow().toISOString()).toBe(new Date(MOCK_NOW_ISO).toISOString());
  });

  it('follows mockClock.set', () => {
    mockClock.set('2026-11-17T06:00:00Z');
    let seen: Date | undefined;
    function Probe() {
      seen = useNow();
      return null;
    }
    ReactTestRenderer.act(() => {
      ReactTestRenderer.create(<Probe />);
    });
    expect(seen?.toISOString()).toBe('2026-11-17T06:00:00.000Z');
  });
});
