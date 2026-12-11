// Blueprint C60 ViewerChrome: header, save states, Next vs Close at the end, loading / refreshing / error.
import React from 'react';
import { Text } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ViewerChrome } from './ViewerChrome';

it('title, subtitle, Save offline and Next', async () => {
  const onSave = jest.fn();
  const onNext = jest.fn();
  await renderWithProviders(
    <ViewerChrome title="Exercises" subtitle="PDF · Page 1 / 2" onClose={() => {}} onSave={onSave} onNext={onNext}>
      <Text>body</Text>
    </ViewerChrome>,
  );
  expect(screen.getByText('PDF · Page 1 / 2')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('viewer.save'));
  expect(onSave).toHaveBeenCalled();
  expect(screen.getByText('Next attachment')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('viewer.next'));
  expect(onNext).toHaveBeenCalled();
});

it('last attachment closes; saved hides the header download', async () => {
  const onClose = jest.fn();
  await renderWithProviders(
    <ViewerChrome title="Notes" subtitle="PDF" onClose={onClose} onSave={() => {}} save="saved">
      <Text>body</Text>
    </ViewerChrome>,
  );
  expect(screen.queryByTestId('viewer.download')).toBeNull();
  expect(screen.getByText('Saved offline')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('viewer.next'));
  expect(onClose).toHaveBeenCalled();
});

it('refreshing and error states', async () => {
  const onRetry = jest.fn();
  const { rerender } = await renderWithProviders(
    <ViewerChrome title="Video" subtitle="Video" onClose={() => {}} state="refreshing">
      <Text>body</Text>
    </ViewerChrome>,
  );
  expect(screen.getByText('The link expired. Getting a new one…')).toBeOnTheScreen();
  await rerender(
    <ViewerChrome title="Video" subtitle="Video" onClose={() => {}} state="error" errorMessage="Couldn’t play this video." onRetry={onRetry}>
      <Text>body</Text>
    </ViewerChrome>,
  );
  await fireEvent.press(screen.getByTestId('viewer.retry'));
  expect(onRetry).toHaveBeenCalled();
});

it('Arabic dark', async () => {
  await renderWithProviders(
    <ViewerChrome title="لوح" subtitle="صورة اللوح" onClose={() => {}}>
      <Text>body</Text>
    </ViewerChrome>,
    { language: 'ar', appearance: 'dark' },
  );
  expect(screen.getAllByLabelText('إغلاق').length).toBeGreaterThan(0);
});

it('loading: nothing covers the body for the first 300 ms', async () => {
  await renderWithProviders(
    <ViewerChrome title="Notes" subtitle="PDF" onClose={() => {}} state="loading">
      <Text>body</Text>
    </ViewerChrome>,
  );
  expect(screen.queryByTestId('viewer.loading')).toBeNull();
  expect(await screen.findByTestId('viewer.loading', {}, { timeout: 1500 })).toBeOnTheScreen();
});

it('files: footer says Download; video hides the header download', async () => {
  const { rerender } = await renderWithProviders(
    <ViewerChrome title="Notes" subtitle="PDF" onClose={() => {}} onSave={() => {}} saveLabel="Download">
      <Text>body</Text>
    </ViewerChrome>,
  );
  expect(screen.getByText('Download')).toBeOnTheScreen();
  await rerender(
    <ViewerChrome title="Video" subtitle="Video" onClose={() => {}} onSave={() => {}} headerSave={false}>
      <Text>body</Text>
    </ViewerChrome>,
  );
  expect(screen.queryByTestId('viewer.download')).toBeNull();
  expect(screen.getByText('Save offline')).toBeOnTheScreen();
});
