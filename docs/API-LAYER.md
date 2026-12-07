# API layer: endpoint registry, mocks, and going live

**Goal:** the frontend is built entirely against mocks. When the backend ships an endpoint, we flip **one flag** and no
feature code changes. Built in C06 (core) and C07 (mock foundation). Each module card adds its own endpoints.

Source of truth for every endpoint: **Combined Specification v2.0 §6a–6t** (112 endpoints), extracted to
`docs/reference/spec-<module>.md` in C02. Base URL: `https://api.alarz.edu.lb/api/v1`. Paths in the registry are relative to `/api/v1`.

## 1. The registry: `src/api/endpoints.ts`
This file is the one place endpoints live. All 112 are registered (C06), all `live: false`.
```ts
export const endpoints = defineRegistry({
  auth: {
    login:   def<LoginRequest, LoginResponse>()({ method: 'POST', path: '/auth/login', live: false, auth: false }),
  },
  homework: {
    // #30 SP · TODO types: C16
    forStudent: def()({ method: 'GET',  path: '/students/{studentId}/homework?termId=', live: false }),
    // #34 S · TODO types: C16
    handIn:     def()({ method: 'POST', path: '/homework/{homeworkId}/submissions', live: false, idempotent: true }),
  },
  notifications: {
    markAllRead: def<NoBody, void>()({ method: 'POST', path: '/notifications/read-all', live: false }),
  },
  // … every endpoint of §6a–6t, grouped by spec module (ADR-006 keys)
});
```
- **Paths are the spec string verbatim, query hint included** (ADR-011). `{param}` placeholders become a **required typed `path` object**, and the hint (`?termId=`) becomes the optional `query` keys, both through template-literal types. A fixed hint value (`?format=csv`) is always sent.
- `def<Req, Res, Q>()` (curried) carries the types from `types/<module>.ts`. Defaults:
  - GET and DELETE take no body.
  - POST, PUT and PATCH require `body`, unless `Req = NoBody`.
  - Untyped modules use `Req = Todo` and `Res = unknown` and carry `// TODO types: C<nn>`. **When writing a module's types, replace `def()` with `def<Req, Res>()` and delete the TODO.**
- `defineRegistry` stamps `id` (`'homework.forStudent'`), `module` and `name` on each entry.
- Flags:

| Flag | Meaning |
|---|---|
| `live` | the backend has implemented it (used in `hybrid` mode) |
| `auth` | defaults to `true` (adds the Bearer token, refreshes on 401) |
| `idempotent` | adds an `Idempotency-Key: <uuid v4>` header, reused on retry. Set on handIn, pay, agenda.sign, messaging.send |
| `multipart` | for `POST /files` (body is FormData) |
| `etag` | for `/cms/config`, sends `If-None-Match` and handles 304 |

## 2. Calling it (only inside `features/<x>/api.ts`)
```ts
export function useStudentHomework(studentId: string, termId?: string) {
  return useQuery({
    queryKey: keyFor(endpoints.homework.forStudent, { path: { studentId }, query: { termId } }),
    queryFn: ({ signal }) =>
      api.call(endpoints.homework.forStudent, { path: { studentId }, query: { termId }, signal }),
  });
}

// Idempotent mutation: the key lives as long as the user action, so re-taps reuse it.
const { key, rotate } = useIdempotencyKey();
useMutation({
  mutationFn: (fileIds: string[]) =>
    api.call(endpoints.homework.handIn, { path: { homeworkId }, body: { fileIds }, idempotencyKey: key }),
  onSuccess: rotate,
});
```
Call options: `path`, `query`, `body` (only where they apply), `signal`, `timeoutMs` (default 20 s), `idempotencyKey`.
Query keys: `keyFor(entry, args)` → `[module, name, path, query]`; `qk.<module>.all` invalidates a module. Module cards may add named factories to `queryKeys.ts`.
Files: `uploadFile(file, purpose)` (checks type and size first) and `getFileUrl(fileId)` / `fileUrlQueryOptions(fileId)` (signed link cached until 1 min before expiry).
Screens use the hooks. **Screens never import `api`, transports or fetch.**

## 3. Transports and modes
`api.call` chooses a transport per call based on `API_MODE` (react-native-config, `.env.*`):

| `API_MODE` | Behaviour |
|---|---|
| `mock` | every call → `transport/mock.ts` (in-process, no network) |
| `live` | every call → `transport/http.ts` → `API_BASE_URL` |
| `hybrid` | entries with `live: true` → http, the rest → mock |

`API_BASE_URL` values:
- Emulator: `http://10.0.2.2:5000/api/v1`.
- Phone: `http://localhost:5000/api/v1` together with `adb reverse tcp:5000 tcp:5000`, or the PC's LAN IP.
- Later: the deployed URL.

**Pipeline** (`client.ts`, ADR-011): `api.call → withAuth (session.ts) → transport (mock | http) → parse → AppError`.
Auth and error mapping sit above the transport switch, so mock and HTTP behave the same.
- `Authorization: Bearer` from the in-memory access token. On a 401: a **single-flight** refresh (one shared `POST /auth/refresh`), then one retry. See ARCHITECTURE §6 and ADR-011 for the races it handles.
- Non-2xx responses are parsed as RFC 7807 ProblemDetails and thrown as `AppError {kind: 'http', status, code, title, errors, traceId}`.
- A network failure (fetch `TypeError`) throws `AppError {kind: 'offline'}`. A timeout throws `kind: 'timeout'`. A caller's abort is re-thrown as an `AbortError` (a cancel).
- `errorMessageKey(error)` gives the `errors.*` i18n key.
- `transport/http.ts` only sends and reads (fetch against `API_BASE_URL`).
- C08 plugs Keychain in with `configureSession({ getRefreshToken, saveTokens, clearTokens, onSessionExpired })`, and calls `setSession(pair)` after login and `endSession()` on logout.

**Error UI mapping** (blueprint C48):

| Condition | Message |
|---|---|
| offline | "Check your connection" |
| `403 NOT_LINKED` | "You don't have access to this" |
| 5xx | "Something went wrong on our side", with `traceId` shown as the reference |

Other known codes:
- `CLASS_NOT_ASSIGNED`, `TERM_LOCKED`, `REPORT_CARD_LOCKED`, `ALREADY_SUBMITTED`
- `SLOT_TAKEN_OR_CLASH`, `EXCUSE_ALREADY_REVIEWED`, `FIELD_MANAGED_BY_SCHOOL`

Each has a translated message in `i18n/*.json` under `errors.<CODE>`. Raw codes are never shown as a title.

## 4. Mock backend: `src/mocks/`
```
mocks/
  clock.ts      now() pinned to 2026-11-16T09:41 Asia/Beirut in mock mode (matches the designs)
  db.ts         typed, mutable in-memory store built from seed/; reset() between Detox tests
  seed/         Al-Arz demo world: school, terms, classes, subjects, teachers, students
                (Omar Haddad EB9 B, Maya Haddad EB6 A), parent Fadi Haddad, teacher Dana Khoury, homework,
                grades, agenda, materials, messages, fees, slips, meetings…
                Sources: inline data in al-arz-school/*.html (see SCREEN-MAP) + example JSON in the spec.
  handlers/     <module>.ts: handler per registry entry, e.g.
                registerMockHandler(endpoints.homework.handIn, ({ path, body, headers }) => ({ status: 201, body: {...} }))
                (dispatch: api/transport/mock.ts, C06. No handler → 501 NOT_MOCKED; `problem(409, 'ALREADY_SUBMITTED')` for errors)
  scenarios.ts  default | empty | errors | slow | offline
  index.ts      mockTransport(entry, req): latency 200–600 ms, scenario, auth check, dispatch
```
**Rules for handlers:**
- Return **exactly the spec shape for the caller's role.** For example, students never receive `rank`/`classSize` when `rankVisibleToStudents` is off, and fields the caller may not see are **omitted, not null**.
- Enforce the spec's business rules and errors:
  - 409 `ALREADY_SUBMITTED` on a second hand-in
  - 403 `NOT_LINKED` for another family's student
  - 403 `REPORT_CARD_LOCKED` before the release date
  - 422 when weights add up to more than 100%
- **Mutate `db`**, so the UI reflects actions within a session: signing the agenda clears the badge, a hand-in moves the homework to `submitted`, a payment marks the fee `paid`.
- Use the demo logins for each role, defined in `seed/users.ts`. Any password of 6 or more characters works in mock mode.
- `POST /files` in mock mode stores a fake `fileId` that points at the local URI. `GET /files/{id}` returns that URI.

**Scenarios** (choose with the `MOCK_SCENARIO` env or a Detox launch arg `mockScenario`, or the dev menu):
- `empty`: lists come back empty, so every EmptyState is visible.
- `errors`: GETs return 500 with a traceId, and specific mutations return their documented 4xx.
- `slow`: 2–4 s latency, so Skeletons are visible.
- `offline`: the transport throws an offline error, so OfflineBanner and cached data are visible.

**SignalR mock:** in mock mode `signalr.ts` uses an emitter. Sending a message triggers a fake reply after about 2 s and emits `BadgesChanged`.

## 5. Adding an endpoint (checklist; every module card follows it)
1. Add the types to `src/api/types/<module>.ts`. Copy field names exactly from `docs/reference/spec-<module>.md`. Optional fields use `?`.
2. Add the registry entry to `endpoints.ts` with `live: false`.
3. Add the query key to `queryKeys.ts`.
4. Write the mock handler, plus seed data if needed.
5. Write the hook in `features/<module>/api.ts`, with invalidations for mutations.
6. Write a Jest test for the hook against the mock transport.
7. Re-run the Postman export.
8. Ask the **contract-checker** subagent to verify the module.

## 6. Going live (Phase 7, one module at a time)
1. The backend reports which endpoints are done.
2. Set `live: true` on those entries.
3. Run the app with `.env.hybrid`. The Detox module flow must pass.
4. Run the Newman contract tests (§7) against the backend.
5. Once the backend publishes Swagger, generate `api/generated/` and re-export those types from `types/<module>.ts`, keeping the same names. Fix any compile errors (these are real contract drift).
6. Record the change in PROGRESS.md. When every entry is live, switch the default env to `live`.

## 7. Postman
`scripts/postman-export.ts` (run as `npm run postman:export` from any app) reads the registry and the mock handlers' default fixtures, and writes `postman/SKL.postman_collection.json` and `postman/SKL.{mock,local,live}.postman_environment.json`.
- Requests are grouped by spec module. Path params become `{{studentId}}` and similar variables.
- A pre-request script logs in and stores `{{accessToken}}`.
- Each request has a **saved example** generated from the fixture, so the collection can back a **Postman Mock Server**.
- Each request has **tests** (status code plus required keys), which run under Newman against the real backend in Phase 7.
- The collection is the contract handed to the backend team (C41).
