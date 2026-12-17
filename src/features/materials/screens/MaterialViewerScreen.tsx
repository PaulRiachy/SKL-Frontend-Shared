// #28 Material viewer (spec-screens #28, prototype `openViewer` @1499). One viewer, four renderers: board photo,
// PDF, slides (as PDF) and video. Also opens library books (#29), handed-in homework files (#13) and report-card
// PDFs (#17): any `ViewerItem` list in the route params (features/materials/viewerRoute).
// - Source: the saved offline copy when there is one, otherwise the signed link (GET /files/{id}, cached until
//   it nears expiry). A load error on a link asks for a new link once ("The link expired. Getting a new one…").
// - Opening a material records a view (spec #80), videos on first play. Books, hand-ins and report cards have
//   no materialId and record nothing.
// - Save offline / Download (header + footer), Next attachment swaps in place; the last one closes.
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAppError } from '../../../api/errors';
import { fileUrlQueryOptions, getFileUrl } from '../../../api/files';
import { qk } from '../../../api/queryKeys';
import { ViewerChrome, type ViewerState } from '../../../components/domain/ViewerChrome';
import { isoLTR } from '../../../i18n/isoLTR';
import { offlineUri, useOfflineFile } from '../../../services/offlineFiles';
import { formatDuration } from '../../../utils/format';
import { useMarkViewed } from '../api';
import { useSaveOffline } from '../components/MaterialRowItem';
import { PdfRenderer } from '../viewer/PdfRenderer';
import { PhotoRenderer } from '../viewer/PhotoRenderer';
import { VideoRenderer } from '../viewer/VideoRenderer';
import type { ViewerItem, ViewerParams } from '../viewerRoute';

type Params = { viewer: ViewerParams };

export function MaterialViewerScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<Params, 'viewer'>>();
  const { items = [], index = 0 } = route.params ?? ({} as Partial<ViewerParams>);
  const item: ViewerItem | undefined = items[index];
  const next = index + 1 < items.length ? () => navigation.setParams({ index: index + 1 }) : undefined;
  const close = () => navigation.goBack();
  if (!item) {
    return <ViewerChrome title="" subtitle="" onClose={close} state="error">{null}</ViewerChrome>;
  }
  // Keyed by file: a new attachment starts fresh (page, zoom, refresh attempt).
  return <ViewerBody key={item.fileId} item={item} onClose={close} onNext={next} t={t} />;
}

interface BodyProps {
  item: ViewerItem;
  onClose: () => void;
  onNext?: () => void;
  t: ReturnType<typeof useTranslation>['t'];
}

function ViewerBody({ item, onClose, onNext, t }: BodyProps) {
  const qc = useQueryClient();
  const markViewed = useMarkViewed();
  const save = useSaveOffline();
  const offline = useOfflineFile(item.fileId);
  const local = offline.status === 'saved' && !offline.entry?.path.startsWith('/stub/') ? offlineUri(item.fileId) : undefined;
  const link = useQuery({ ...fileUrlQueryOptions(item.fileId), enabled: !local });
  const [page, setPage] = useState({ page: 1, count: item.pages ?? 0 });
  const [state, setState] = useState<ViewerState>('loading');
  const [attempt, setAttempt] = useState(0);
  const refreshed = useRef(false);

  // Spec #80: a view on open (video: on play). Teacher previews never come here with a materialId (C35).
  useEffect(() => {
    if (item.materialId && item.kind !== 'video') {
      markViewed(item.materialId);
    }
  }, [item.materialId, item.kind, markViewed]);

  const uri = local ?? link.data?.url;
  const linkFailed = useRef(false);
  const noLink = link.isError && !link.data && !local;
  useEffect(() => {
    if (noLink) {
      linkFailed.current = true;
      setState('error');
    } else if (linkFailed.current && uri) {
      // The link came after all (back online): the file starts loading now.
      linkFailed.current = false;
      setState('loading');
    }
  }, [noLink, uri]);

  const onRenderError = () => {
    if (local || refreshed.current) {
      setState('error');
      return;
    }
    // The signed link may have expired (10 min, video 2 h): ask once for a new one.
    refreshed.current = true;
    setState('refreshing');
    getFileUrl(item.fileId, { force: true })
      .then(fresh => {
        qc.setQueryData(qk.files.url(item.fileId), fresh);
        setAttempt(a => a + 1);
        setState('loading');
      })
      .catch(() => setState('error'));
  };
  const retry = () => {
    refreshed.current = false;
    setState('loading');
    if (!local) {
      link.refetch().catch(() => undefined);
    }
    setAttempt(a => a + 1);
  };

  const kindLabel = t(`materials.kind.${item.kind}`);
  let subtitle = kindLabel;
  if (item.kind === 'pdf' && page.count > 0) {
    subtitle = t('viewer.pageOf', { kind: kindLabel, pos: isoLTR(`${page.page} / ${page.count}`) });
  } else if (item.kind === 'slides' && page.count > 0) {
    subtitle = t('viewer.slideOf', { kind: kindLabel, pos: isoLTR(`${page.page} / ${page.count}`) });
  } else if (item.kind === 'video' && item.durationSec) {
    subtitle = t('viewer.durationOf', { kind: kindLabel, duration: isoLTR(formatDuration(item.durationSec)) });
  }

  if (item.preview) {
    subtitle = t('materials.teacher.viewer.preview', { kind: subtitle });
  }

  // No saved copy and no connection: say so instead of a generic error (CONVENTIONS: offline state).
  const offlineNoCopy = !local && isAppError(link.error) && link.error.kind === 'offline';

  const ready = () => setState(s => (s === 'loading' ? 'ready' : s));
  let body: React.ReactNode = null;
  if (uri) {
    switch (item.kind) {
      case 'boardPhoto':
        body = <PhotoRenderer key={attempt} uri={uri} caption={item.caption} onError={onRenderError} onLoad={ready} />;
        break;
      case 'video':
        body = (
          <VideoRenderer
            key={attempt}
            uri={uri}
            captionsUrl={local ? null : link.data?.captionsUrl}
            durationSec={item.durationSec}
            onFirstPlay={() => item.materialId && markViewed(item.materialId)}
            onNext={onNext}
            onError={onRenderError}
            onLoad={ready}
          />
        );
        break;
      default:
        body = (
          <PdfRenderer
            key={attempt}
            uri={uri}
            slides={item.kind === 'slides'}
            pages={item.pages}
            onPage={(p, count) => setPage({ page: p, count })}
            onError={onRenderError}
            onLoad={ready}
          />
        );
    }
  }

  // Videos show their own poster: don't cover the player while it buffers.
  const shown: ViewerState = item.kind === 'video' && state === 'loading' && uri ? 'ready' : state;

  return (
    <ViewerChrome
      title={item.title}
      subtitle={subtitle}
      onClose={onClose}
      onSave={() => save(item.fileId)}
      save={offline.status}
      onNext={onNext}
      state={shown}
      errorMessage={offlineNoCopy ? t('viewer.offlineNotSaved') : item.kind === 'video' ? t('viewer.cantPlay') : t('viewer.cantOpen')}
      saveLabel={item.kind === 'video' ? t('viewer.saveOffline') : t('viewer.download')}
      headerSave={item.kind !== 'video'}
      onRetry={retry}
    >
      {body}
    </ViewerChrome>
  );
}
