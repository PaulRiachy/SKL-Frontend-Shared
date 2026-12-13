import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useLastShown } from '../useLastShown';

function Probe({ loaded, owner }: { loaded?: string; owner: string }) {
  return <Text>{useLastShown(loaded, owner) ?? 'none'}</Text>;
}

it('keeps what was shown, for the same owner only', async () => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  const show = (node: React.ReactElement) => act(async () => (r ? r.update(node) : (r = ReactTestRenderer.create(node))) as void);
  const text = () => r.root.findByType(Text).props.children;

  await show(<Probe owner="a" />);
  expect(text()).toBe('none');
  await show(<Probe owner="a" loaded="week 1" />);
  await show(<Probe owner="a" />);
  expect(text()).toBe('week 1');
  await show(<Probe owner="b" />);
  expect(text()).toBe('none');
});
