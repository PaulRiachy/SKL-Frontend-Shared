// Saves a text file the server generated (the assessment CSV, #48, C43) and hands it to an app that can open it.
// The server answers with the file itself, so there is no link to open: the text goes to CacheDir/exports/ and
// Android's "view" intent offers the installed apps. Detox and Jest: the `stubExternal` launch arg records the path
// instead of leaving the app (as `openExternal`).
import ReactNativeBlobUtil from 'react-native-blob-util';
import { appliedLaunchArgs } from '../dev/launchArgs';

const saved: { path: string; mime: string }[] = [];

/** A safe file name: letters, digits, dot, dash and underscore only. */
export function safeFileName(name: string, fallback = 'export.csv'): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

/** Writes `text` to the cache folder and opens it. Resolves with the path; rejects if nothing could be written. */
export async function saveAndOpenText(name: string, text: string, mime = 'text/csv'): Promise<string> {
  const folder = `${ReactNativeBlobUtil.fs.dirs.CacheDir}/exports`;
  const path = `${folder}/${safeFileName(name)}`;
  if (appliedLaunchArgs().stubExternal) {
    saved.push({ path, mime });
    return path;
  }
  if (!(await ReactNativeBlobUtil.fs.exists(folder))) {
    await ReactNativeBlobUtil.fs.mkdir(folder);
  }
  await ReactNativeBlobUtil.fs.writeFile(path, text, 'utf8');
  saved.push({ path, mime });
  await ReactNativeBlobUtil.android?.actionViewIntent(path, mime);
  return path;
}

/** Tests and Detox stubs: the files saved so far. */
export function savedExports(): { path: string; mime: string }[] {
  return [...saved];
}
