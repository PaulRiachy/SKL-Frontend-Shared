import { configureApi, resetApiConfig } from '../client';
import {
  clearFileUrlCache,
  fileUrlQueryOptions,
  getFileUrl,
  isLinkFresh,
  normalizeMimeType,
  uploadFile,
  validateUpload,
  VIDEO_MATERIAL_LIMIT_BYTES,
  UPLOAD_LIMIT_BYTES,
  UPLOAD_TIMEOUT_MS,
} from '../files';
import { resetSessionForTests } from '../session';
import { mockClock } from '../../mocks/clock';
import { deferred, fakeTransport, flush, json } from '../__testutils__/fakeTransport';
import type { LocalFile } from '../files';
import type { TransportRequest } from '../transport/types';

const photo: LocalFile = { uri: 'file:///p.jpg', name: 'p.jpg', type: 'image/jpeg', sizeBytes: 800_000 };

afterEach(() => {
  resetApiConfig();
  resetSessionForTests();
  clearFileUrlCache();
  mockClock.reset();
});

describe('validateUpload', () => {
  it('accepts jpg, png and pdf under 10 MB', () => {
    expect(validateUpload(photo, 'submission')).toBeNull();
    expect(validateUpload({ ...photo, type: 'image/png' }, 'signature')).toBeNull();
    expect(validateUpload({ ...photo, type: 'application/pdf', sizeBytes: UPLOAD_LIMIT_BYTES }, 'examPaper')).toBeNull();
  });

  it('refuses other types (no PowerPoint)', () => {
    const pptx = { ...photo, type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
    expect(validateUpload(pptx, 'material')).toMatchObject({ kind: 'validation', status: 415, code: 'FILE_TYPE_NOT_ALLOWED' });
  });

  it('refuses files over 10 MB', () => {
    expect(validateUpload({ ...photo, sizeBytes: UPLOAD_LIMIT_BYTES + 1 }, 'submission')).toMatchObject({
      status: 413,
      code: 'FILE_TOO_LARGE',
    });
  });

  it('allows video up to 200 MB, for materials only', () => {
    const video = { ...photo, type: 'video/mp4', sizeBytes: 150 * 1024 * 1024 };
    expect(validateUpload(video, 'material')).toBeNull();
    expect(validateUpload({ ...video, sizeBytes: VIDEO_MATERIAL_LIMIT_BYTES + 1 }, 'material')).toMatchObject({ status: 413 });
    expect(validateUpload(video, 'submission')).toMatchObject({ status: 415 });
  });

  it('normalises picker MIME types (image/jpg, missing, octet-stream)', () => {
    expect(normalizeMimeType({ name: 'a.jpg', type: 'image/jpg' })).toBe('image/jpeg');
    expect(normalizeMimeType({ name: 'scan.PDF', type: '' })).toBe('application/pdf');
    expect(normalizeMimeType({ name: 'clip.mp4', type: 'application/octet-stream' })).toBe('video/mp4');
    expect(normalizeMimeType({ name: 'notes.txt', type: 'text/plain' })).toBe('text/plain');
    expect(validateUpload({ ...photo, type: 'image/jpg' }, 'submission')).toBeNull();
  });

  it('lets the server judge when the size is unknown', () => {
    expect(validateUpload({ ...photo, sizeBytes: undefined }, 'submission')).toBeNull();
  });
});

describe('uploadFile', () => {
  it('sends multipart with file + purpose and a long timeout', async () => {
    const t = fakeTransport(() => json(201, { fileId: 'fil-p1', contentType: 'image/jpeg', sizeKb: 812 }));
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    const append = jest.spyOn(FormData.prototype, 'append');

    await expect(uploadFile(photo, 'submission')).resolves.toEqual({ fileId: 'fil-p1', contentType: 'image/jpeg', sizeKb: 812 });

    expect(t.calls[0]).toMatchObject({ method: 'POST', url: '/files' });
    expect(t.calls[0].body).toBeInstanceOf(FormData);
    expect(append).toHaveBeenCalledWith('file', { uri: photo.uri, name: photo.name, type: photo.type });
    expect(append).toHaveBeenCalledWith('purpose', 'submission');
    append.mockRestore();
    expect(UPLOAD_TIMEOUT_MS).toBeGreaterThan(60_000);
  });

  it('does not send an invalid file', async () => {
    const t = fakeTransport(() => json(201, {}));
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    await expect(uploadFile({ ...photo, type: 'text/plain' }, 'submission')).rejects.toMatchObject({
      code: 'FILE_TYPE_NOT_ALLOWED',
    });
    expect(t.calls).toHaveLength(0);
  });
});

describe('signed links', () => {
  // Mock clock: 2026-11-16T07:41:00Z.
  const link = (n: number, expiresAt: string) => ({
    url: `https://files.example/f?sig=${n}`,
    expiresAt,
    contentType: 'image/jpeg',
    name: 'f.jpg',
    sizeBytes: 1,
    captionsUrl: null,
  });

  function serve(expiries: string[]) {
    let n = 0;
    const t = fakeTransport(() => {
      const l = link(n, expiries[Math.min(n, expiries.length - 1)]);
      n += 1;
      return json(200, l);
    });
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    return t;
  }

  it('caches a fresh link', async () => {
    const t = serve(['2026-11-16T07:51:00Z']);
    const a = await getFileUrl('f1');
    const b = await getFileUrl('f1');
    expect(b).toBe(a);
    expect(t.calls).toHaveLength(1);
    expect(t.calls[0].url).toBe('/files/f1');
  });

  it('asks again when less than a minute is left', async () => {
    const t = serve(['2026-11-16T07:51:00Z', '2026-11-16T08:01:00Z']);
    await getFileUrl('f1');
    mockClock.set('2026-11-16T07:50:30Z'); // 30 s left
    const fresh = await getFileUrl('f1');
    expect(fresh.url).toContain('sig=1');
    expect(t.calls).toHaveLength(2);
  });

  it('asks again with force (e.g. the storage URL answered 403)', async () => {
    const t = serve(['2026-11-16T07:51:00Z']);
    await getFileUrl('f1');
    await getFileUrl('f1', { force: true });
    expect(t.calls).toHaveLength(2);
  });

  it('shares one request between concurrent callers, and one cancelling does not fail the other', async () => {
    const gate = deferred();
    const t = fakeTransport(async (_req: TransportRequest) => {
      await gate.promise;
      return json(200, link(0, '2026-11-16T07:51:00Z'));
    });
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    const ctrl = new AbortController();
    const a = getFileUrl('f1', { signal: ctrl.signal });
    const b = getFileUrl('f1');
    await flush();
    ctrl.abort();
    gate.resolve();
    await expect(a).rejects.toMatchObject({ name: 'AbortError' });
    await expect(b).resolves.toMatchObject({ url: expect.stringContaining('sig=0') });
    expect(t.calls).toHaveLength(1);
  });

  it('isLinkFresh and the query staleTime follow the expiry', () => {
    const l = link(0, '2026-11-16T07:51:00Z'); // 10 min from the mock now
    expect(isLinkFresh(l)).toBe(true);
    const opts = fileUrlQueryOptions('f1');
    expect(opts.queryKey).toEqual(['files', 'url', 'f1']);
    expect(opts.staleTime({ state: { data: l } })).toBe(9 * 60_000);
    expect(opts.staleTime({ state: {} })).toBe(0);
    mockClock.set('2026-11-16T07:52:00Z');
    expect(isLinkFresh(l)).toBe(false);
    expect(opts.staleTime({ state: { data: l } })).toBe(0);
  });
});
