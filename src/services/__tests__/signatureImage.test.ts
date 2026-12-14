// C25: the signature export. A PNG file in the cache folder, or a rejection.
import ReactNativeBlobUtil from 'react-native-blob-util';
import { EXPORT_TIMEOUT_MS, exportSignature } from '../signatureImage';

it('writes the base64 to the cache folder and returns it as a PNG; each export has its own name', async () => {
  const svg = { toDataURL: (cb: (s: string) => void) => cb('aGVs\nbG8=') };
  const a = await exportSignature(svg);
  expect(a).toEqual({ uri: expect.stringMatching(/^file:\/\/\/.*\/signature-.*\.png$/), name: expect.any(String), type: 'image/png', sizeBytes: 6 });
  expect(ReactNativeBlobUtil.fs.writeFile).toHaveBeenCalledWith(a.uri.replace('file://', ''), 'aGVsbG8=', 'base64');
  expect((await exportSignature(svg)).uri).not.toBe(a.uri);
});

it('rejects with no view, an empty picture, or no answer', async () => {
  await expect(exportSignature(null)).rejects.toThrow('SIGNATURE_EXPORT_FAILED');
  await expect(exportSignature({ toDataURL: cb => cb('') })).rejects.toThrow('SIGNATURE_EXPORT_FAILED');
  jest.useFakeTimers();
  const silent = exportSignature({ toDataURL: () => {} });
  jest.advanceTimersByTime(EXPORT_TIMEOUT_MS);
  await expect(silent).rejects.toThrow('SIGNATURE_EXPORT_FAILED');
  jest.useRealTimers();
});
