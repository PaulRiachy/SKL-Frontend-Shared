import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { I18nManager } from 'react-native';
import { ThemeProvider } from '../../../theme';
import { Icon } from './Icon';
import { iconMap } from './iconMap';

function iconStyle(el: React.ReactElement<{ name: string }>) {
  let r: ReactTestRenderer.ReactTestRenderer | undefined;
  ReactTestRenderer.act(() => {
    r = ReactTestRenderer.create(
      <ThemeProvider role="student" initialAppearance="light" script="latin">
        {el}
      </ThemeProvider>,
    );
  });
  return r!.root.findByType(iconMap[el.props.name as keyof typeof iconMap]).props.style;
}

const setRTL = (v: boolean) => Object.defineProperty(I18nManager, 'isRTL', { value: v, configurable: true });

afterEach(() => setRTL(false));

it('never mirrors in LTR', () => {
  setRTL(false);
  expect(iconStyle(<Icon name="chevron-right" testID="icon" />)).toBeUndefined();
});

it('mirrors direction icons in RTL only', () => {
  setRTL(true);
  expect(iconStyle(<Icon name="chevron-right" testID="icon" />)).toEqual({ transform: [{ scaleX: -1 }] });
  expect(iconStyle(<Icon name="clock" testID="icon" />)).toBeUndefined();
  expect(iconStyle(<Icon name="check" testID="icon" />)).toBeUndefined();
  expect(iconStyle(<Icon name="send-horizontal" mirror={false} testID="icon" />)).toBeUndefined();
});
