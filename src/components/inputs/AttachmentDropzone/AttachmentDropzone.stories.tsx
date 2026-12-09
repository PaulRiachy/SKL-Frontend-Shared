// Blueprint C19 AttachmentDropzone: empty, with a photo, with a PDF, uploading, error.
import type { Meta, StoryObj } from '@storybook/react-native';
import { AttachmentDropzone } from './AttachmentDropzone';

const pdf = { uri: 'file:///work.pdf', name: 'omar_haddad_factorisation.pdf', type: 'application/pdf', sizeBytes: 1_450_000 };

const meta = {
  title: 'Inputs/AttachmentDropzone',
  component: AttachmentDropzone,
  args: { files: [], onPick: () => {}, onRemove: () => {} },
} satisfies Meta<typeof AttachmentDropzone>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithPdf: Story = { args: { files: [pdf] } };
export const Uploading: Story = { args: { files: [pdf], uploading: { uploaded: 0, total: 1 } } };
export const TooLarge: Story = { args: { error: 'This file is too big. The limit is 10 MB (200 MB for videos).' } };
export const PdfOnly: Story = { args: { accept: ['pdf'] } };
