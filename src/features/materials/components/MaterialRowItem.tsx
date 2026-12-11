// A MaterialRow wired to "Save offline" (services/offlineFiles): live download state per file, a toast on
// success or failure. Shared by #27 Class materials and #29 Library.
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MaterialItem } from '../../../api/types/materials';
import { MaterialRow } from '../../../components/domain/MaterialRow';
import { useToast } from '../../../components/overlays/Toast';
import { saveOffline, useOfflineFile } from '../../../services/offlineFiles';
import { haptics } from '../../../utils/haptics';

export interface MaterialRowItemProps {
  material: MaterialItem;
  onOpen: () => void;
  testID?: string;
}

/** Starts a download with the toasts of the prototype ("Saved offline ✓"). */
export function useSaveOffline() {
  const toast = useToast();
  const { t } = useTranslation();
  return (fileId: string) => {
    saveOffline(fileId)
      .then(() => {
        haptics.light();
        toast.show({ tone: 'success', message: t('materials.savedToast') });
      })
      .catch((e: unknown) => {
        if (e instanceof Error && e.message === 'ALREADY_DOWNLOADING') {
          return;
        }
        toast.show({ tone: 'error', message: t('materials.downloadFailed') });
      });
  };
}

export function MaterialRowItem({ material, onOpen, testID }: MaterialRowItemProps) {
  const offline = useOfflineFile(material.fileId ?? undefined);
  const save = useSaveOffline();
  const fileId = material.fileId;
  return (
    <MaterialRow
      material={material}
      onOpen={onOpen}
      onDownload={fileId ? () => save(fileId) : undefined}
      download={offline.status}
      progress={offline.progress}
      testID={testID}
    />
  );
}
