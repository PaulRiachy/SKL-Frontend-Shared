// Opens a link outside the app (C17: the report-card PDF from its pre-signed URL). Android hands the https
// link to the browser / PDF viewer; the link expires (spec #51), so it is fetched right before opening.
// Detox: the `stubExternal` launch arg records the URL instead of leaving the app (dev/launchArgs).
import { Linking } from 'react-native';
import { appliedLaunchArgs } from '../dev/launchArgs';

const opened: string[] = [];

export async function openExternal(url: string): Promise<void> {
  if (appliedLaunchArgs().stubExternal) {
    opened.push(url);
    return;
  }
  await Linking.openURL(url);
}

/** Tests and Detox stubs: the URLs opened while stubbed. */
export function openedExternally(): string[] {
  return [...opened];
}
