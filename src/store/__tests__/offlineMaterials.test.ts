// C18: the "Saved offline" index, the offline-views queue, and Save offline (blob-util mock, data URIs).
import { setupMockBackend, signInAs } from '../../mocks/__testutils__/mockApi';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { deleteAllOffline, offlineFileState, offlineUri, removeOffline, resetOfflineFilesForTests, saveOffline } from '../../services/offlineFiles';
import { userStorage } from '../mmkv';
import { offlineIndex } from '../offlineIndex';
import { pendingViews } from '../pendingViews';

setupMockBackend();

beforeEach(() => {
  userStorage.clearAll();
  resetOfflineFilesForTests();
});

const entry = { path: '/data/x.pdf', name: 'x.pdf', contentType: 'application/pdf', sizeBytes: 10, savedAt: '2026-11-16T07:41:00Z' };

describe('offlineIndex', () => {
  it('set, get, list, remove and notify', () => {
    const listener = jest.fn();
    const off = offlineIndex.subscribe(listener);
    offlineIndex.set('fil-1', entry);
    expect(offlineIndex.get('fil-1')).toEqual(entry);
    expect(Object.keys(offlineIndex.list())).toEqual(['fil-1']);
    offlineIndex.remove('fil-1');
    expect(offlineIndex.get('fil-1')).toBeUndefined();
    expect(listener).toHaveBeenCalledTimes(2);
    off();
  });

  it('survives a corrupt value', () => {
    userStorage.set('offline.index', '{oops');
    expect(offlineIndex.list()).toEqual({});
  });
});

describe('pendingViews', () => {
  it('keeps each id once, in order', () => {
    pendingViews.add('a');
    pendingViews.add('b');
    pendingViews.add('a');
    expect(pendingViews.list()).toEqual(['a', 'b']);
    pendingViews.remove('a');
    expect(pendingViews.list()).toEqual(['b']);
  });
});

describe('saveOffline', () => {
  it('writes a data-URI file, indexes it, and removes it', async () => {
    await signInAs(DEMO_LOGINS.student);
    const saved = await saveOffline('fil-502');
    expect(saved).toMatchObject({ path: '/data/skl/files/materials/fil-502.pdf', contentType: 'application/pdf' });
    expect(offlineFileState('fil-502').status).toBe('saved');
    expect(offlineUri('fil-502')).toBe('file:///data/skl/files/materials/fil-502.pdf');
    await removeOffline('fil-502');
    expect(offlineFileState('fil-502').status).toBe('idle');
  });

  it('a failure marks the file and can be retried; logout deletes everything', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(saveOffline('fil-601')).rejects.toMatchObject({ status: 403 });
    expect(offlineFileState('fil-601').status).toBe('error');
    await saveOffline('fil-501');
    await deleteAllOffline();
    expect(offlineIndex.list()).toEqual({});
  });
});
