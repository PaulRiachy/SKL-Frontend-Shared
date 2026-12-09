// C16 attachment picker: sources → LocalFile, ~2 MB photo options, cancel → [], errors, Detox stub.
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { pick } from '@react-native-documents/picker';
import { LaunchArguments } from 'react-native-launch-arguments';
import { applyLaunchArgs, resetLaunchArgsForTests } from '../../dev/launchArgs';
import { PHOTO_OPTIONS, PickerError, STUB_FILE, pickAttachment, resetStubPickerForTests } from '../attachmentPicker';

const camera = launchCamera as jest.Mock;
const library = launchImageLibrary as jest.Mock;
const docs = pick as jest.Mock;

afterEach(() => {
  resetLaunchArgsForTests();
  resetStubPickerForTests();
  jest.clearAllMocks();
});

it('camera: one JPEG with the ~2 MB compression options; photos: multi-select up to max', async () => {
  await expect(pickAttachment('camera', ['image', 'pdf'], 5)).resolves.toEqual([
    { uri: 'file:///photo.jpg', name: 'photo.jpg', type: 'image/jpeg', sizeBytes: 1_200_000 },
  ]);
  expect(camera).toHaveBeenCalledWith(expect.objectContaining({ maxWidth: 2048, maxHeight: 2048, quality: 0.7, saveToPhotos: false }));
  library.mockResolvedValueOnce({
    assets: [
      { uri: 'file:///p1.jpg', type: 'image/jpeg' },
      { uri: 'file:///p2.jpg', type: 'image/jpeg' },
      { uri: 'file:///p3.jpg', type: 'image/jpeg' },
    ],
  });
  const photos = await pickAttachment('photos', ['image'], 2);
  expect(library).toHaveBeenCalledWith(expect.objectContaining({ ...PHOTO_OPTIONS, selectionLimit: 2 }));
  expect(photos.map(p => p.uri)).toEqual(['file:///p1.jpg', 'file:///p2.jpg']);
});

it('cancel → []; camera unavailable → PickerError', async () => {
  camera.mockResolvedValueOnce({ didCancel: true });
  await expect(pickAttachment('camera')).resolves.toEqual([]);
  camera.mockResolvedValueOnce({ errorCode: 'camera_unavailable' });
  await expect(pickAttachment('camera')).rejects.toMatchObject({ reason: 'cameraUnavailable' });
});

it('files: PDF (+ images when allowed), cancel → [], other failures → PickerError', async () => {
  await expect(pickAttachment('files', ['pdf'])).resolves.toEqual([
    { uri: 'content://doc/work.pdf', name: 'work.pdf', type: 'application/pdf', sizeBytes: 1_572_864 },
  ]);
  expect(docs).toHaveBeenCalledWith(expect.objectContaining({ type: ['application/pdf'], mode: 'import', allowMultiSelection: false }));
  await pickAttachment('files', ['pdf', 'image'], 3);
  expect(docs).toHaveBeenLastCalledWith(expect.objectContaining({ allowMultiSelection: true }));
  docs.mockRejectedValueOnce({ code: 'OPERATION_CANCELED' });
  await expect(pickAttachment('files')).resolves.toEqual([]);
  docs.mockRejectedValueOnce(new Error('boom'));
  await expect(pickAttachment('files')).rejects.toBeInstanceOf(PickerError);
});

it('Detox stubPicker launch arg: a fixed PDF, no system UI', async () => {
  jest.spyOn(LaunchArguments, 'value').mockReturnValue({ stubPicker: 'true' });
  applyLaunchArgs('student');
  const [first] = await pickAttachment('files');
  const [second] = await pickAttachment('files');
  expect(first).toMatchObject({ type: STUB_FILE.type, name: STUB_FILE.name });
  expect(second.uri).not.toBe(first.uri); // a second pick adds a second page
  expect(docs).not.toHaveBeenCalled();
});
