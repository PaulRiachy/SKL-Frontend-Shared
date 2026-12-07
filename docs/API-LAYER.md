# API layer: endpoint registry, mocks, and going live

**Goal:** the frontend is built entirely against mocks. When the backend ships an endpoint, we flip **one flag** and no
feature code changes. Built in C06 (core) and C07 (mock foundation). Each module card adds its own endpoints.

Source of truth for every endpoint: **Combined Specification v2.0 §6a–6t** (112 endpoints), extracted to
`docs/reference/spec-<module>.md` in C02. Base URL: `https://api.alarz.edu.lb/api/v1`. Paths in the registry are relative to `/api/v1`.

## 1. The registry: `src/api/endpoints.ts`
This file is the one place endpoints live.
```ts
export const endpoints = {
  auth: {
    login:   def({ method: 'POST', path: '/auth/login',   live: false, auth: false }),
    refresh: def({ method: 'POST', path: '/auth/refresh', live: false, auth: false }),
  },
  homework: {
    forStudent: def({ method: 'GET',  path: '/students/{studentId}/homework',      live: false }),
    handIn:     def({ method: 'POST', path: '/homework/{homeworkId}/submissions', live: false, idempotent: true }),
  },
  // … every endpoint of §6a–6t, grouped by spec module
} as const;
```
- `def<Req, Res>()` carries the request and response types (from `types/<module>.ts`). `{param}` placeholders are turned into a **required typed `path` object** through template-literal types.
- Flags:

| Flag | Meaning |
|---|---|
| `live` | the backend has implemented it (used in `hybrid` mode) |
| `auth` | defaults to `true` (adds the Bearer token) |
| `idempotent` | adds an `Idempotency-Key: <uuid v4>` header, reused on retry |
| `multipart` | for `POST /files` |
| `etag` | for `/cms/config`, sends `If-None-Match` and handles 304 |

## 2. Calling it (only inside `features/<x>/api.ts`)
```ts
export function useStudentHomework(studentId: string, termId?: string) {
  return useQuery({
    queryKey: qk.homework.forStudent(studentId, termId),
    queryFn: () => api.call(endpoints.homework.forStudent, { path: { studentId }, query: { termId } }),
  });
}
```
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

**HTTP transport** (`transport/http.ts`):
- fetch with a JSON body and `Authorization: Bearer`.
- On a 401, a single-flight refresh, then one retry.
- Non-2xx responses are parsed as RFC 7807 ProblemDetails and thrown as `AppError {status, code, title, errors, traceId}`.
- A network failure throws `AppError {kind: 'offline'}`.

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
                handle(endpoints.homework.handIn, ({ path, body, db, user }) => {...})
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
