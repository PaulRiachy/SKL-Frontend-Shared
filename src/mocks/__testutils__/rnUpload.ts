// Node's FormData can't carry RN's { uri, name, type } descriptor: send the upload as RN would (getParts).
// Use: jest.mock('<path>/api/files', () => require('<path>/mocks/__testutils__/rnUpload').filesMock());
import type { LocalFile } from '../../api/files';

export function filesMock() {
  const actual = jest.requireActual('../../api/files');
  const { api } = jest.requireActual('../../api/client');
  const { endpoints } = jest.requireActual('../../api/endpoints');
  return {
    ...actual,
    uploadFile: jest.fn((file: LocalFile, purpose: string) =>
      api.call(endpoints.files.upload, {
        body: {
          getParts: () => [
            { fieldName: 'file', uri: file.uri, name: file.name, type: file.type },
            { fieldName: 'purpose', string: purpose },
          ],
        },
      }),
    ),
  };
}
