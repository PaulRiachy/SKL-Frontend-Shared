import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { StyleSheet, Text as RNText } from 'react-native';
import { ThemeProvider, roleThemes } from '../../../theme';
import { Text, MAX_FONT_SCALE } from './Text';

function render(el: React.ReactElement) {
  let r: ReactTestRenderer.ReactTestRenderer | undefined;
  ReactTestRenderer.act(() => {
    r = ReactTestRenderer.create(
      <ThemeProvider role="student" initialAppearance="light" script="latin">
        {el}
      </ThemeProvider>,
    );
  });
  const node = r!.root.findByType(RNText);
  return { props: node.props, style: StyleSheet.flatten(node.props.style) };
}

it('applies the variant and the colour token', () => {
  const { style, props } = render(<Text variant="title1" color="accent">Hi</Text>);
  expect(style.fontSize).toBe(22);
  expect(style.fontFamily).toBe('PlusJakartaSans-ExtraBold');
  expect(style.color).toBe(roleThemes.student.light.accent);
  expect(props.maxFontSizeMultiplier).toBe(MAX_FONT_SCALE);
});

it('switches to the Arabic font, one size up, for Arabic strings', () => {
  const { style } = render(<Text>مرحبا</Text>);
  expect(style.fontFamily).toBe('IBMPlexSansArabic-Medium');
  expect(style.fontSize).toBe(16);
});

it('sets tabular figures when asked', () => {
  expect(render(<Text tabular>18.5</Text>).style.fontVariant).toEqual(['tabular-nums']);
  expect(render(<Text>18.5</Text>).style.fontVariant).toBeUndefined();
});
