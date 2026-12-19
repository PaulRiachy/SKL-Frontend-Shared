# API layer: endpoint registry, mocks, and going live

**Goal:** the frontend is built entirely against mocks. When the backend ships an endpoint, we flip **one flag** and no
feature code changes. Built in C06 (core) and C07 (mock foundation). Each module card adds its own endpoints.

Source of truth for every endpoint: **`APIs_INFO/`**, the backend's own reference (ADR-047, 2026-12-18). `API-DRIFT.md` lists what still
differs and which card fixes it. The registry was first built from Combined Specification v2.0 §6a–6t (`docs/reference/spec-<module>.md`). Base URL: the gateway root, with no `/api` and no `/v1` (ADR-026). Registry paths are the spec paths minus `/api/v1` (`/auth/login`); the gateway adds `/api` (→ `/api/auth/login`).

## 1. The registry: `src/api/endpoints.ts`
This file is the one place endpoints live. All 112 spec endpoints are registered (C06) plus `homework.teacherDetail` (ADR-041) = 113, all `live: false`.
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
| `idempotent` | adds an `Idempotency-Key: <uuid v4>` header, reused on retry. Set on handIn, pay, agenda.sign, messaging.send, conduct.reply |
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
- Emulator: `http://10.0.2.2:5000`.
- Phone: `http://localhost:5000` together with `adb reverse tcp:5000 tcp:5000`, or the PC's LAN IP.
- Later: the deployed URL.

**Pipeline** (`client.ts`, ADR-011): `api.call → withAuth (session.ts) → transport (mock | http) → parse → AppError`.
Auth and error mapping sit above the transport switch, so mock and HTTP behave the same.
- `Authorization: Bearer` from the in-memory access token. On a 401: a **single-flight** refresh (one shared `POST /auth/refresh`), then one retry. See ARCHITECTURE §6 and ADR-011 for the races it handles.
- Non-2xx responses are parsed as RFC 7807 ProblemDetails and thrown as `AppError {kind: 'http', status, code, title, errors, traceId}`.
- A network failure (fetch `TypeError`) throws `AppError {kind: 'offline'}`. A timeout throws `kind: 'timeout'`. A caller's abort is re-thrown as an `AbortError` (a cancel).
- `errorMessageKey(error)` gives the `errors.*` i18n key.
- `transport/http.ts` only sends and reads (fetch against `API_BASE_URL`).
- C08 (`auth/AuthProvider.tsx` + `store/secureSession.ts`) plugs Keychain in with `configureSession({ getRefreshToken, saveTokens, clearTokens, onSessionExpired })`, calls `setSession(pair)` after login, and calls `endSession()` on logout AFTER `POST /auth/logout` (ADR-013).
- `api.cached(entry, args)` returns the ETag-cached body of an `etag: true` entry (used as `initialData`); `etagStore()` gives the store in use.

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
  index.ts      installMocks(opts?): registers every handler, latency 200–600 ms, scenario resolver.
                Called from each app's index.js when API_MODE ≠ live; Jest passes latencyMs [0, 0].
  clock.ts      now() pinned to 2026-11-16T09:41 Asia/Beirut in mock mode (matches the designs)
  db.ts         typed, mutable in-memory store built from seed/; resetDb() rebuilds it in place
                (Jest beforeEach, Detox between tests). Also holds sessions, devices, files.
  auth.ts       mock tokens: access `mock-at.<n>`, refresh `mock-rt.<userId>.<family>.<gen>` (rotation; reusing
                an old generation revokes the family; after an app restart an unknown family is recreated for
                the token's active seed user, ADR-012); callerOf/withCaller → 401; expireAccessTokens() for tests
  scenarios.ts  default | empty | errors | slow | offline; setMockScenario() override; listOrEmpty()
  seed/         school.ts (school, terms, subjects + colours, classes), people.ts (users, students,
                guardian links, teaching assignments, DEMO_LOGINS), cms.ts (drawer groups + quick access per
                role, EN/FR/AR labels), state.ts (home numbers, badges, preference defaults), help.ts.
                Module cards add their own seed files (homework, grades, agenda…).
                Sources: inline data in al-arz-school/*.html (see SCREEN-MAP) + example JSON in the spec.
  handlers/     <module>.ts: registerXHandlers() with one handler per registry entry, e.g.
                registerMockHandler(endpoints.homework.handIn, req => withCaller(req, user => ({ status: 201, body: {...} })),
                  { onErrorScenario: () => problem(409, 'ALREADY_SUBMITTED') })
                handlers/index.ts registers every module; access.ts has accessStudent (403 NOT_LINKED), localeOf.
  postman/      buildCollection.ts: the pure Postman builder (§7)
  __testutils__/mockApi.tsx: setupMockBackend(), signInAs(email), renderHook(), waitFor()
```
The handler registry lives in `api/transport/mockRegistry.ts` (no native imports), and the dispatch happens in `api/transport/mock.ts`.
An entry with no handler answers 501 NOT_MOCKED. **Nothing under `src/mocks/` may import a native module or an npm package**, because the Postman export runs it in plain Node.

**Demo logins** (`seed/people.ts` `DEMO_LOGINS`). Any password of 6+ characters works until it is changed or reset (from then on, only the new one works):

| Role | Email | Notes |
|---|---|---|
| student | `o.haddad@alarz.edu.lb` | Omar Haddad, EB9 B, `stu-1041` |
| parent | `haddad.family@gmail.com` | Fadi Haddad, children Omar (primary) and Maya (`stu-3188`, EB6 A) |
| teacher | `d.khoury@alarz.edu.lb` | Dana Khoury, Maths EB9 B / EB9 A / S1 B, homeroom EB9 B |
| — | `locked@alarz.edu.lb` | 423 `ACCOUNT_LOCKED` |
| — | `disabled@alarz.edu.lb` | 403 `ACCOUNT_DISABLED` |

Other mock error codes: 401 `INVALID_CREDENTIALS` and 403 `NO_ROLE` (login), 401 `REFRESH_TOKEN_REUSED` / `INVALID_REFRESH_TOKEN`, 400 `INVALID_CURRENT_PASSWORD` (change-password), 422 `PASSWORD_POLICY` (new password under 8 characters), 400 `INVALID_RESET_TOKEN` (the reset token `bad`).

**Rules for handlers:**
- Return **exactly the spec shape for the caller's role.** For example, students never receive `rank`/`classSize` when `rankVisibleToStudents` is off, and fields the caller may not see, or that have no value, are `null` or missing. Today the mocks send `null` (ADR-027); from C40 they leave the key out, like the backend (ADR-047).
- Enforce the spec's business rules and errors:
  - 409 `ALREADY_SUBMITTED` on a second hand-in
  - 403 `NOT_LINKED` for another family's student
  - 403 `REPORT_CARD_LOCKED` before the release date
  - 422 when weights add up to more than 100%
- **Mutate `db`**, so the UI reflects actions within a session: signing the agenda clears the badge, a hand-in moves the homework to `submitted`, a payment marks the fee `paid`.
- `POST /files` in mock mode stores a fake `fileId` that points at the local URI. `GET /files/{id}` returns that URI.

**Scenarios** (`setMockScenario()` wins over the `MOCK_SCENARIO` env. The Detox launch arg `mockScenario` calls it through shared `dev/launchArgs.ts` (C09, ADR-014); `resetDb: true` also gives each flow a fresh db, no stored session and default device prefs):
- `empty`: lists come back empty, so every EmptyState is visible. Handlers apply it with `listOrEmpty(req, list)`; objects keep their shape.
- `errors`: GETs return 500 with a traceId. A mutation returns its documented 4xx (its handler's `onErrorScenario`), or 500 if it has none. The modules `auth` and `files` are exempt, so sign-in still works.
- `slow`: 2–4 s latency (`slowLatencyMs`), so Skeletons are visible.
- `offline`: the transport throws an offline error, so OfflineBanner and cached data are visible.

**SignalR mock:** in mock mode `signalr.ts` uses an emitter. Sending a message triggers a fake reply after about 2 s and emits `BadgesChanged`.

## 5. Adding an endpoint (checklist; every module card follows it)
1. Add the types to `src/api/types/<module>.ts`. Copy field names exactly from the endpoint's section in `APIs_INFO/<Module>.md` and `Schemas.md`. Fields that can be empty are `field?: T | null` (ADR-047).
2. Add the registry entry to `endpoints.ts` with `live: false`.
3. Add the query key to `queryKeys.ts`.
4. Write the mock handler, plus seed data if needed.
5. Write the hook in `features/<module>/api.ts`, with invalidations for mutations.
6. Write a Jest test for the hook against the mock transport.
7. Re-run the Postman export.
8. Ask the **contract-checker** subagent to verify the module.

## 6. Going live (Phase 7, C47–C51)
1. The module's contract card (C40–C44) is done, and the endpoint is not in API-DRIFT §2 (not implemented).
2. Set `live: true` on those entries.
3. Run the app with `.env.hybrid`. The Detox module flow must pass.
4. Run the Newman contract tests (§7) against the backend.
5. Once the backend publishes Swagger, generate `api/generated/` and re-export those types from `types/<module>.ts`, keeping the same names. Fix any compile errors (these are real contract drift).
6. Record the change in PROGRESS.md. When every entry is live, switch the default env to `live`.

## 7. Postman
`scripts/postman-export.ts` reads the registry and the mock handlers' default fixtures (builder: `src/mocks/postman/buildCollection.ts`).
It writes `postman/SKL.postman_collection.json` and `postman/SKL.{mock,local,live}.postman_environment.json`.
- Run it as `npm run postman:export` from any app. The app's `scripts/postman-export.js` runs it with `tsx` (an app devDependency).
- Re-run it after every module card (§5 step 7) and commit `postman/` with it.
- Examples are recorded as the parent demo user, except `home.teacher` and `help.get`, which use the teacher.
- Mock environment: after creating a Postman Mock Server from the collection, replace `YOUR-MOCK-ID` in `baseUrl`.
- Requests are grouped by spec module. Path params become `{{studentId}}` and similar variables.
- A pre-request script logs in and stores `{{accessToken}}`.
- Each request has a **saved example** generated from the fixture, so the collection can back a **Postman Mock Server**.
- Each request has **tests** (status code plus required keys), which run under Newman against the real backend in Phase 7.
- It is now built from the backend's contract, so it serves as our test suite against the gateway (C47–C51).
