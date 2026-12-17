// Attachment picker (C16, ADR-022): camera, photos and files → `LocalFile` for api/files.ts `uploadFile`.
// - Camera and photos: react-native-image-picker. `maxWidth/maxHeight 2048` + `quality 0.7` re-encode the
//   photo as JPEG, which brings a phone photo to about 1–2 MB (spec §6g "compressed to about 2 MB").
//   Android: the camera runs through the system camera intent, so the app declares no CAMERA permission
//   (declaring it would force a runtime prompt); photos use the system Photo Picker (no permission).
// - Files: @react-native-documents/picker (PDF, and images when allowed), `import` mode.
// - Returns up to `max` files (camera: one photo; photos and files: multi-select). Cancel → [].
//   Other failures throw `PickerError` ('cameraUnavailable' | 'failed').
// - Detox: the `stubPicker` launch arg returns a fixed PDF without opening any system UI (dev/launchArgs).
import { launchCamera, launchImageLibrary, type ImagePickerResponse, type OptionsCommon } from 'react-native-image-picker';
import { errorCodes, isErrorWithCode, pick, types } from '@react-native-documents/picker';
import type { LocalFile } from '../api/files';
import { appliedLaunchArgs } from '../dev/launchArgs';

export type PickSource = 'camera' | 'photos' | 'files';
/** `video` (C35, class materials): files only, mp4 up to 200 MB (the camera and photo picker stay photo-only). */
export type PickKind = 'image' | 'pdf' | 'video';

export class PickerError extends Error {
  constructor(readonly reason: 'cameraUnavailable' | 'failed', message?: string) {
    super(message ?? reason);
    this.name = 'PickerError';
  }
}

/** ~2 MB JPEG for a typical 12 MP phone photo. */
export const PHOTO_OPTIONS: OptionsCommon = {
  mediaType: 'photo',
  maxWidth: 2048,
  maxHeight: 2048,
  quality: 0.7,
  includeBase64: false,
  includeExtra: false,
};

export const STUB_FILE: LocalFile = {
  uri: 'file:///data/local/tmp/skl-e2e-homework.pdf',
  name: 'skl-e2e-homework.pdf',
  type: 'application/pdf',
  sizeBytes: 240 * 1024,
};

let stubCount = 0;

function fromImageResponse(res: ImagePickerResponse): LocalFile[] {
  if (res.didCancel) {
    return [];
  }
  if (res.errorCode) {
    throw new PickerError(res.errorCode === 'camera_unavailable' ? 'cameraUnavailable' : 'failed', res.errorMessage);
  }
  return (res.assets ?? []).flatMap((a, i) =>
    a.uri
      ? [
          {
            uri: a.uri,
            name: a.fileName ?? `photo-${Date.now()}-${i + 1}.jpg`,
            type: a.type ?? 'image/jpeg',
            ...(a.fileSize !== undefined ? { sizeBytes: a.fileSize } : {}),
          },
        ]
      : [],
  );
}

/** Opens the chosen source and returns up to `max` files ([] when the user cancels). */
export async function pickAttachment(source: PickSource, accept: PickKind[] = ['image', 'pdf'], max = 1): Promise<LocalFile[]> {
  const limit = Math.max(1, max);
  if (appliedLaunchArgs().stubPicker) {
    // Distinct uris so a second pick adds a second file.
    stubCount += 1;
    return [{ ...STUB_FILE, uri: `${STUB_FILE.uri}?${stubCount}`, name: stubCount > 1 ? `skl-e2e-homework-${stubCount}.pdf` : STUB_FILE.name }];
  }
  if (source === 'camera') {
    return fromImageResponse(await launchCamera({ ...PHOTO_OPTIONS, saveToPhotos: false, cameraType: 'back' })).slice(0, 1);
  }
  if (source === 'photos') {
    return fromImageResponse(await launchImageLibrary({ ...PHOTO_OPTIONS, selectionLimit: limit })).slice(0, limit);
  }
  const allowed = [...(accept.includes('pdf') ? [types.pdf] : []), ...(accept.includes('image') ? [types.images] : []), ...(accept.includes('video') ? [types.video] : [])];
  try {
    const docs = await pick({ type: allowed, mode: 'import', allowMultiSelection: limit > 1 });
    return docs
      .filter(doc => !!doc?.uri)
      .slice(0, limit)
      .map(doc => ({
        uri: doc.uri,
        name: doc.name ?? 'document.pdf',
        type: doc.type ?? '',
        ...(doc.size !== null && doc.size !== undefined ? { sizeBytes: doc.size } : {}),
      }));
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
      return [];
    }
    throw new PickerError('failed', e instanceof Error ? e.message : undefined);
  }
}

/** Tests only. */
export function resetStubPickerForTests(): void {
  stubCount = 0;
}
