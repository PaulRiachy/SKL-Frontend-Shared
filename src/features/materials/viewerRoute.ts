// The Material viewer (#28) is a detail route in each drawer key's stack that opens files: `materials.viewer`,
// `library.viewer`, `homework.viewer`, `reportCards.viewer` (StudentDrawer). Params carry the attachment list
// so "Next attachment" moves through the lesson (or tab) the user came from (prototype `matCtx`).
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import type { MaterialItem, MaterialKind } from '../../api/types/materials';

/** One file the viewer can show. Links never reach the viewer (they open the link sheet). */
export interface ViewerItem {
  fileId: string;
  title: string;
  kind: Exclude<MaterialKind, 'link'>;
  /** Materials only: recorded as viewed (students and parents). Absent for books, hand-ins, report cards. */
  materialId?: string;
  pages?: number;
  durationSec?: number;
  sizeBytes?: number;
  /** Teacher preview (C35): the subtitle reads "Preview · PDF · Page 1 / 2". */
  preview?: boolean;
  /** Board photo caption: "Ms. Khoury · Mathematics · Mon 16 Nov". */
  caption?: string;
}

export interface ViewerParams {
  items: ViewerItem[];
  index: number;
}

export const viewerRouteFor = (drawerKey: string) => `${drawerKey}.viewer`;

/** A material as a viewer item (undefined for links and file-less rows). */
export function toViewerItem(m: MaterialItem, caption?: string): ViewerItem | undefined {
  if (m.kind === 'link' || !m.fileId) {
    return undefined;
  }
  return {
    fileId: m.fileId,
    title: m.title,
    kind: m.kind,
    materialId: m.materialId,
    pages: m.pages ?? undefined,
    durationSec: m.durationSec ?? undefined,
    sizeBytes: m.sizeBytes ?? undefined,
    caption,
  };
}

/** The viewer kind for a content type (hand-ins, report cards, books). */
export function kindForContentType(contentType: string): ViewerItem['kind'] {
  if (contentType.startsWith('image/')) {
    return 'boardPhoto';
  }
  if (contentType.startsWith('video/')) {
    return 'video';
  }
  return 'pdf';
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|heic)$/i;
const VIDEO_EXT = /\.(mp4|mov|m4v|webm)$/i;

/** The viewer kind for an attachment (announcements, C19): its content type when sent, else the file extension (ADR-025). */
export function kindForAttachment(file: { name: string; contentType?: string | null }): ViewerItem['kind'] {
  if (file.contentType) {
    return kindForContentType(file.contentType);
  }
  return IMAGE_EXT.test(file.name) ? 'boardPhoto' : VIDEO_EXT.test(file.name) ? 'video' : 'pdf';
}

export function openViewer(navigation: NavigationProp<ParamListBase>, drawerKey: string, items: ViewerItem[], index: number): void {
  if (items.length === 0) {
    return;
  }
  navigation.navigate(viewerRouteFor(drawerKey), { items, index: Math.max(0, Math.min(index, items.length - 1)) } satisfies ViewerParams);
}
