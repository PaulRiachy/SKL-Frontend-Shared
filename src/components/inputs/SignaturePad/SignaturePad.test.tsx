// Blueprint C16 SignaturePad: strokes, a dot is not a signature, clear, the exported file, disabled.
import React, { createRef } from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import { exportSignature } from '../../../services/signatureImage';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { strokePath } from './path';
import { SignaturePad, type SignaturePadHandle } from './SignaturePad';

jest.mock('../../../services/signatureImage', () => ({
  exportSignature: jest.fn(async () => ({ uri: `file:///sig-${Math.random()}.png`, name: 'sig.png', type: 'image/png' })),
}));

const inRoot = (pad: React.ReactElement) => <GestureHandlerRootView>{pad}</GestureHandlerRootView>;

async function draw(points: { x: number; y: number }[], id = 'pad') {
  await act(async () => {
    fireGestureHandler(getByGestureTestId(`${id}.pan`) as never, points as never);
  });
}

const LINE = [{ x: 10, y: 10 }, { x: 40, y: 30 }, { x: 80, y: 12 }];

it('paths: curves between the points; one point is a dot', () => {
  expect(strokePath([])).toBe('');
  expect(strokePath([{ x: 5, y: 6 }])).toBe('M5 6l0.01 0');
  expect(strokePath([{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }])).toBe('M0 0Q10 10 15 5L20 0');
});

it('drawing removes the hint and reports ink once; Clear brings the hint back', async () => {
  const onChange = jest.fn();
  const onClear = jest.fn();
  await renderWithProviders(inRoot(<SignaturePad onChange={onChange} onClear={onClear} testID="pad" />));
  expect(screen.getByText('Draw your signature')).toBeOnTheScreen();
  expect(screen.getByTestId('pad')).toHaveProp('accessibilityLabel', 'Signature box, empty');
  await draw(LINE);
  await draw(LINE);
  expect(screen.queryByTestId('pad.hint')).toBeNull();
  expect(onChange.mock.calls).toEqual([[true]]);
  expect(screen.getByTestId('pad')).toHaveProp('accessibilityLabel', 'Signature box, signed');
  await fireEvent.press(screen.getByTestId('pad.clear'));
  expect(onChange).toHaveBeenLastCalledWith(false);
  expect(onClear).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('pad.hint')).toBeOnTheScreen();
});

it('toFile: the same drawing gives the same file, a new stroke a new one', async () => {
  const ref = createRef<SignaturePadHandle>();
  await renderWithProviders(inRoot(<SignaturePad ref={ref} testID="pad" />));
  await draw(LINE);
  const first = await ref.current!.toFile();
  expect(await ref.current!.toFile()).toBe(first);
  expect(exportSignature).toHaveBeenCalledTimes(1);
  await draw(LINE);
  expect(await ref.current!.toFile()).not.toBe(first);
});

it('disabled: Clear is off', async () => {
  await renderWithProviders(inRoot(<SignaturePad disabled testID="pad" />), { language: 'ar' });
  expect(screen.getByTestId('pad.clear')).toBeDisabled();
});
