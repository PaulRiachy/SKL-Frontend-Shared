// Blueprint C59 MaterialRow: board photo, PDF (new), slides, video (Wi-Fi hint), link; downloading, saved offline, hidden.
import type { Meta, StoryObj } from '@storybook/react-native';
import { MaterialRow } from './MaterialRow';

const meta = {
  title: 'Domain/MaterialRow',
  component: MaterialRow,
  args: {
    material: { materialId: 'mat-502', fileId: 'fil-502', title: 'Exercises 1–6 — converse of Thales', kind: 'pdf', category: 'lesson', contentType: 'application/pdf', sizeBytes: 280000, pages: 2, isNew: true },
    onOpen: () => {},
    onDownload: () => {},
  },
} satisfies Meta<typeof MaterialRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PdfNew: Story = {};
export const BoardPhoto: Story = { args: { material: { materialId: 'mat-501', fileId: 'fil-501', title: 'Board — converse of Thales', kind: 'boardPhoto', isNew: false } } };
export const Slides: Story = { args: { material: { materialId: 'mat-504', fileId: 'fil-504', title: 'Thales’ theorem — key ideas', kind: 'slides', pages: 12, isNew: false } } };
export const Video: Story = { args: { material: { materialId: 'mat-505', fileId: 'fil-505', title: 'Thales’ theorem explained', kind: 'video', durationSec: 290, sizeBytes: 18_000_000, isNew: false } } };
export const Link: Story = { args: { material: { materialId: 'mat-520', title: 'CRDP interactive map', kind: 'link', url: 'https://www.crdp.org/maps', isNew: false } } };
export const Downloading: Story = { args: { download: 'downloading', progress: 0.4 } };
export const SavedOffline: Story = { args: { download: 'saved' } };
export const Hidden: Story = { args: { hidden: true } };
