// Text primitive: variant, colour token, Arabic script switch, tabular figures (RNTL pattern for C10+).
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { roleThemes } from '../../../theme';
import { MAX_FONT_SCALE, Text } from './Text';

it('applies the variant and the colour token', async () => {
  await renderWithProviders(
    <Text variant="title1" color="accent">
      Hi
    </Text>,
  );
  const text = screen.getByText('Hi');
  expect(text).toHaveStyle({ fontSize: 22, fontFamily: 'PlusJakartaSans-ExtraBold', color: roleThemes.student.light.accent });
  expect(text).toHaveProp('maxFontSizeMultiplier', MAX_FONT_SCALE);
});

it('uses the dark palette in dark mode', async () => {
  await renderWithProviders(<Text color="accent">Hi</Text>, { appearance: 'dark' });
  expect(screen.getByText('Hi')).toHaveStyle({ color: roleThemes.student.dark.accent });
});

it('switches to the Arabic font, one size up, for Arabic strings', async () => {
  await renderWithProviders(<Text>مرحبا</Text>);
  expect(screen.getByText('مرحبا')).toHaveStyle({ fontFamily: 'IBMPlexSansArabic-Medium', fontSize: 16 });
});

it('sets tabular figures when asked', async () => {
  await renderWithProviders(
    <>
      <Text tabular>18.5</Text>
      <Text>19.5</Text>
    </>,
  );
  expect(screen.getByText('18.5')).toHaveStyle({ fontVariant: ['tabular-nums'] });
  expect(screen.getByText('19.5')).not.toHaveStyle({ fontVariant: ['tabular-nums'] });
});

it('overrides the weight with the matching font file, per script', async () => {
  await renderWithProviders(
    <>
      <Text weight={700}>Bold</Text>
      <Text weight={800}>عربي</Text>
    </>,
  );
  expect(screen.getByText('Bold')).toHaveStyle({ fontFamily: 'PlusJakartaSans-Bold', fontSize: 15 });
  expect(screen.getByText('عربي')).toHaveStyle({ fontFamily: 'IBMPlexSansArabic-Bold' });
});
