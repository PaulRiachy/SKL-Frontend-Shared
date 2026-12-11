// Blueprint C59 MaterialRow: kind meta lines, the new dot, download states, links without a download, RTL/dark.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { MaterialItem } from '../../../api/types/materials';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { MaterialRow } from './MaterialRow';

/** Matches `s` with or without LTR isolation marks around parts (isoLTR). */
const iso = (s: string, whole = true) => {
  const body = [...s].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\u2066-\u2069]*');
  return new RegExp(whole ? `^[\u2066-\u2069]*${body}[\u2066-\u2069]*$` : body);
};
const pdf: MaterialItem = { materialId: 'm1', fileId: 'f1', title: 'Class notes — radicals', kind: 'pdf', category: 'pastPaper', contentType: 'application/pdf', sizeBytes: 520000, pages: 3, isNew: true, durationSec: null, url: null };
const video: MaterialItem = { materialId: 'm2', fileId: 'f2', title: 'Thales explained', kind: 'video', category: 'lesson', contentType: 'video/mp4', sizeBytes: 18_000_000, durationSec: 290, isNew: false, pages: null, url: null };
const link: MaterialItem = { materialId: 'm3', title: 'CRDP interactive map', kind: 'link', url: 'https://www.crdp.org/maps', isNew: false, fileId: null, category: null, contentType: null, sizeBytes: null, pages: null, durationSec: null };

it('pdf: meta line, new dot, opens and downloads', async () => {
  const onOpen = jest.fn();
  const onDownload = jest.fn();
  await renderWithProviders(<MaterialRow material={pdf} onOpen={onOpen} onDownload={onDownload} />);
  expect(screen.getByTestId('materialRow.new')).toBeOnTheScreen();
  const meta = screen.getAllByText(iso('Past paper · PDF · 3 pages · 520 KB'));
  expect(meta.length).toBeGreaterThan(0);
  await fireEvent.press(screen.getByTestId('materialRow'));
  expect(onOpen).toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText('Download Class notes — radicals'));
  expect(onDownload).toHaveBeenCalled();
});

it('video: duration and the Wi-Fi hint until saved; saved shows the check', async () => {
  const { rerender } = await renderWithProviders(<MaterialRow material={video} onOpen={() => {}} onDownload={() => {}} />);
  expect(screen.getAllByText(iso('Video · 04:50')).length).toBeGreaterThan(0);
  expect(screen.getAllByText(iso('~18 MB · best on Wi-Fi')).length).toBeGreaterThan(0);
  await rerender(<MaterialRow material={video} onOpen={() => {}} onDownload={() => {}} download="saved" />);
  expect(screen.getByTestId('materialRow.saved')).toBeOnTheScreen();
  expect(screen.queryAllByText(iso('best on Wi-Fi', false))).toHaveLength(0);
});

it('downloading shows progress; links get no download', async () => {
  const { rerender } = await renderWithProviders(<MaterialRow material={pdf} onOpen={() => {}} onDownload={() => {}} download="downloading" progress={0.4} />);
  expect(screen.getByLabelText('Downloading 40%')).toBeOnTheScreen();
  await rerender(<MaterialRow material={link} onOpen={() => {}} onDownload={() => {}} />);
  expect(screen.queryByTestId('materialRow.download')).toBeNull();
  expect(screen.getAllByText(iso('Link · crdp.org')).length).toBeGreaterThan(0);
});

it('Arabic RTL and dark mode render the same row', async () => {
  await renderWithProviders(<MaterialRow material={pdf} onOpen={() => {}} onDownload={() => {}} />, { language: 'ar', appearance: 'dark' });
  expect(screen.getAllByText(iso('امتحان سابق', false)).length).toBeGreaterThan(0);
  expect(screen.getByTestId('materialRow.download')).toBeOnTheScreen();
});
