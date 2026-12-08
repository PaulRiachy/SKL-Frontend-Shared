// Blueprint C15 TextArea: maxLength, counter, warning tone near the limit, multiline.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { isoLTR } from '../../../i18n/isoLTR';
import { palette } from '../../../theme';
import { TextArea } from './TextArea';

it('is multiline, enforces maxLength and counts characters', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<TextArea label="Note to the teacher" value="Hello" maxLength={500} onChange={onChange} testID="note" />);
  const input = screen.getByTestId('note');
  expect(input).toHaveProp('multiline', true);
  expect(input).toHaveProp('maxLength', 500);
  expect(screen.getByTestId('note.counter')).toHaveTextContent(isoLTR('5 / 500'));
  expect(screen.getByTestId('note.counter')).toHaveStyle({ color: palette.light.textMuted });
  await fireEvent.changeText(input, 'Hello!');
  expect(onChange).toHaveBeenCalledWith('Hello!');
});

it('turns the counter to the warning tone at 90 % of the limit', async () => {
  await renderWithProviders(<TextArea label="Reply" value={'a'.repeat(900)} maxLength={1000} onChange={() => {}} testID="reply" />);
  expect(screen.getByTestId('reply.counter')).toHaveStyle({ color: palette.light.warningOn });
});

it('shows the error, keeps the requirement in the spoken label and the counter LTR', async () => {
  await renderWithProviders(
    <TextArea label="Your reply" value="" maxLength={1000} requirement="required" error="Write a reply." onChange={() => {}} testID="r" />,
  );
  expect(screen.getByTestId('r.error')).toHaveTextContent('Write a reply.');
  expect(screen.getByTestId('r.box')).toHaveStyle({ borderColor: palette.light.danger });
  expect(screen.getByLabelText('Your reply, Required')).toBeOnTheScreen();
  expect(screen.getByTestId('r.counter')).toHaveTextContent(isoLTR('0 / 1000'));
});

it('can hide the counter', async () => {
  await renderWithProviders(<TextArea label="Excuse" value="" maxLength={500} showCounter={false} onChange={() => {}} testID="ex" />);
  expect(screen.queryByTestId('ex.counter')).toBeNull();
});
