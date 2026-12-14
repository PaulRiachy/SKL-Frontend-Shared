// The drawn signature (C16 SignaturePad) as a PNG file for `uploadFile(file, 'signature')` (C25, ADR-033).
// react-native-svg renders the <Svg> itself (`toDataURL`, at the screen's density); the pad draws a white sheet behind
// the ink, so the picture also reads in dark mode. The base64 goes to a file in the cache folder, because the
// multipart upload sends a file uri. Every export has its own name: the uri identifies the drawing.
import ReactNativeBlobUtil from 'react-native-blob-util';
import type { LocalFile } from '../api/files';

export interface SvgExporter {
  toDataURL: (callback: (base64: string) => void, options?: object) => void;
}

/** react-native-svg never answers when the native view is gone: don't leave the button spinning. */
export const EXPORT_TIMEOUT_MS = 5000;

/** The drawing could not be turned into a file (as opposed to a failed upload). */
export class SignatureExportError extends Error {
  constructor() {
    super('SIGNATURE_EXPORT_FAILED');
    this.name = 'SignatureExportError';
  }
}

let seq = 0;

export async function exportSignature(svg: SvgExporter | null): Promise<LocalFile> {
  if (!svg) {
    throw new SignatureExportError();
  }
  const base64 = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new SignatureExportError()), EXPORT_TIMEOUT_MS);
    svg.toDataURL(data => {
      clearTimeout(timer);
      // iOS wraps the base64 in lines.
      const clean = (data ?? '').replace(/\s/g, '');
      if (clean) {
        resolve(clean);
      } else {
        reject(new SignatureExportError());
      }
    });
  });
  seq += 1;
  const name = `signature-${Date.now()}-${seq}.png`;
  const path = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/${name}`;
  try {
    await ReactNativeBlobUtil.fs.writeFile(path, base64, 'base64');
  } catch {
    throw new SignatureExportError();
  }
  return { uri: `file://${path}`, name, type: 'image/png', sizeBytes: Math.floor((base64.length * 3) / 4) };
}
