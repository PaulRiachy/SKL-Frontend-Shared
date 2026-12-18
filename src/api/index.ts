// Public API layer (C06). Feature hooks import from here; screens import hooks only.
export { api, configureApi, etagStore, transportKind } from './client';
export type { ApiConfig } from './client';
export { endpoints } from './endpoints';
export type { Endpoints, EndpointModule } from './endpoints';
export { def, defineRegistry } from './def';
export type {
  AnyEndpoint,
  CallArgs,
  Endpoint,
  NoBody,
  NoQuery,
  PathParams,
  QueryKeys,
  QueryOf,
  ReqOf,
  ResOf,
  Todo,
} from './def';
export {
  AppError,
  isAppError,
  isAbortError,
  isOutcomeUnknown,
  errorMessageKey,
  errorStateCopy,
  KNOWN_ERROR_CODES,
  SESSION_EXPIRED,
} from './errors';
export type { AppErrorKind, ErrorStateCopy } from './errors';
export { configureSession, setSession, endSession, getAccessToken } from './session';
export type { SessionHandlers } from './session';
export { isEndpointAvailable, NOT_AVAILABLE, useFeatureAvailable } from './availability';
export { newIdempotencyKey, useIdempotencyKey } from './idempotency';
export { createMemoryEtagStore } from './etagStore';
export type { EtagStore, EtagEntry } from './etagStore';
export { qk, keyFor } from './queryKeys';
export { createQueryClient, shouldRetry } from './queryClient';
export {
  uploadFile,
  validateUpload,
  getFileUrl,
  clearFileUrlCache,
  fileUrlQueryOptions,
  isLinkFresh,
} from './files';
export type { LocalFile } from './files';
export { registerMockHandler, configureMock, problem } from './transport/mock';
export type { MockHandler, MockRequest, MockResult } from './transport/mock';
export type * from './types/common';
export type * from './types/auth';
export type * from './types/files';
export type * from './types/config';
export type * from './types/home';
export type * from './types/help';
export type * from './types/timetable';
export type * from './types/notifications';
