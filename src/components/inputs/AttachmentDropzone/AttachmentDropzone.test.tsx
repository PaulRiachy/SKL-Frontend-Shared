// Blueprint C19 AttachmentDropzone: sources, file row + remove, max files, uploading, error.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { AttachmentDropzone } from './AttachmentDropzone';

const pdf = { uri: 'file:///w.pdf', name: 'work.pdf', type: 'application/pdf', sizeBytes: 1_572_864 };

it('empty: the prompt and the three sources', async () => {
  const onPick = jest.fn();
  await renderWithProviders(<AttachmentDropzone files={[]} onPick={onPick} onRemove={jest.fn()} testID="d" />);
  expect(screen.getByText('Attach a photo or PDF')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('d.camera'));
  await fireEvent.press(screen.getByTestId('d.photos'));
  await fireEvent.press(screen.getByTestId('d.files'));
  expect(onPick.mock.calls).toEqual([['camera'], ['photos'], ['files']]);
});

it('pdf only: no camera or photos', async () => {
  await renderWithProviders(<AttachmentDropzone accept={['pdf']} files={[]} onPick={jest.fn()} onRemove={jest.fn()} testID="d" />);
  expect(screen.queryByTestId('d.camera')).toBeNull();
  expect(screen.getByTestId('d.files')).toBeOnTheScreen();
});

it('with a file: name, size, remove; no more sources at maxFiles', async () => {
  const onRemove = jest.fn();
  await renderWithProviders(<AttachmentDropzone files={[pdf]} onPick={jest.fn()} onRemove={onRemove} testID="d" />);
  expect(screen.getByText('work.pdf')).toBeOnTheScreen();
  expect(screen.getByText('1.5 MB')).toBeOnTheScreen();
  expect(screen.queryByTestId('d.files')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Remove work.pdf'));
  expect(onRemove).toHaveBeenCalledWith(0);
});

it('uploading: progress, no remove; error line', async () => {
  await renderWithProviders(
    <AttachmentDropzone files={[pdf]} uploading={{ uploaded: 0, total: 1 }} error="Too big" onPick={jest.fn()} onRemove={jest.fn()} testID="d" />,
  );
  expect(screen.getByText('Uploading 1 of 1…')).toBeOnTheScreen();
  expect(screen.queryByTestId('d.remove.0')).toBeNull();
  expect(screen.getByTestId('d.error')).toHaveTextContent('Too big');
});

it('several files (maxFiles 3): every file, a counter, sources stay until the limit', async () => {
  const photo = { uri: 'file:///p.jpg', name: 'page1.jpg', type: 'image/jpeg', sizeBytes: 900_000 };
  const onRemove = jest.fn();
  await renderWithProviders(<AttachmentDropzone files={[photo, pdf]} maxFiles={3} onPick={jest.fn()} onRemove={onRemove} testID="d" />);
  expect(screen.getByText('page1.jpg')).toBeOnTheScreen();
  expect(screen.getByText('work.pdf')).toBeOnTheScreen();
  expect(screen.getByTestId('d.count')).toHaveTextContent('2 of 3 files');
  expect(screen.getByTestId('d.files')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Remove work.pdf'));
  expect(onRemove).toHaveBeenCalledWith(1);
});
