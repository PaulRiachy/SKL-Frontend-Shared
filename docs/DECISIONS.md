# Decision log (ADRs)

Newest last. Format: context → decision → consequences. Add an entry whenever a chat makes a choice that a future
chat would otherwise question.

---

## ADR-001: Three apps, one role each (2026-12-07)
**Context.** The Combined Spec v2.0 and the Design Blueprint v1.0 describe **one** React Native app with three role drawers and a "Switch workspace" screen (#03). The project already has three app repos (Student, Parent, Teacher).

**Decision.** Ship three separate apps. Each one sets `APP_ROLE` and accepts only users whose `roles[]` contains it. A user without that role gets "This account isn't a {role} account" and is signed out.

**Consequences.**
- Screen #03 Switch workspace is dropped.
- A multi-role user, such as a teacher who is also a parent, installs both apps.
- Shared screens still branch on `useRole()`.
- `/cms/config?role=` is always called with the app's own role.

## ADR-002: Shared code is a git submodule, with local link mode (2026-12-07)
**Context.** Three repos need about 70% of the same code. The options were a submodule, a git npm dependency, or copies. The user chose the submodule.

**Decision.**
- `SKL-Frontend-Shared` is mounted at `shared/` in each app.
- For local development the apps resolve `@skl/shared` from the sibling canonical clone `../SKL-Frontend-Shared` when it exists, so edits show up live. Otherwise they use `./shared`.
- Shared has no node_modules and uses peerDependencies. Its tests run through the host app's Jest.

**Consequences.**
- Shared edits happen only in the canonical clone.
- Apps bump the submodule pointer with `npm run shared:sync` before they commit.
- The planning docs live in shared `docs/`, so they are versioned and visible from every app.

## ADR-003: Endpoint registry and switchable mock transport (2026-12-07)
**Context.** The frontend is built before the backend. The user wants mock data, plus one place for endpoints, so that going live changes nothing in features.

**Decision.**
- Every endpoint lives in `src/api/endpoints.ts`, with a `live` flag.
- `api.call()` dispatches to an in-process mock transport or to HTTP, based on `API_MODE` (`mock | live | hybrid`).
- Mocks use a mutable in-memory db seeded with the Al-Arz demo world, with switchable scenarios.
- A Postman collection is generated from the registry.

**Consequences.**
- MSW or a separate mock server is not needed.
- Detox runs are deterministic: the clock is pinned and scenarios come from launch args.
- When the backend ships an endpoint, its `live` flag flips to `true`.

## ADR-004: Library choices (2026-12-07)
**Decision.** These are taken from the spec and blueprint where they name a library. We chose the rest; they are marked *(ours)*.
- React Navigation 7 (drawer + native-stack)
- TanStack Query 5
- react-native-mmkv
- react-native-keychain (stands in for the spec's "SecureStore", since this is RN CLI)
- i18next *(ours)*
- react-hook-form + zod *(ours)*
- @gorhom/bottom-sheet *(ours)*
- lucide-react-native (the blueprint allows Tabler or Lucide)
- react-native-config *(ours)*
- date-fns-tz
- @microsoft/signalr
- @react-native-firebase/messaging + notifee *(ours for local notifications)*
- react-native-pdf, react-native-video, react-native-blob-util, react-native-calendar-events
- Storybook RN, Jest + RNTL, Detox

**Pinned versions (C03, 2026-12-07).** These are the latest stable releases on that date. They are installed with `--save-exact`. `SKL-Frontend-Shared/package.json` `peerDependencies` carries the same list, and each app checks it with `npm run check:peers`.

| Package | Version | Note |
|---|---|---|
| react-native | 0.88.2 | template: React 19.3.0, TypeScript 6, Gradle 9.4.1, compileSdk 37, targetSdk 36, minSdk 24, NDK 27.1.12297006, Kotlin 2.2.0 |
| react | 19.3.0 | |
| @react-native-community/cli | 20.2.0 | as pinned by the 0.88.2 template (`init` itself ran with CLI 21.1.1) |
| @react-navigation/native · native-stack · drawer | 7.5.3 · 7.21.2 · 7.14.6 | |
| react-native-screens | 4.31.0 | |
| react-native-safe-area-context | 5.11.1 | |
| react-native-gesture-handler | 3.5.1 | |
| react-native-reanimated | 4.8.1 | peer: RN 0.87–0.89, worklets 0.14.x |
| react-native-worklets | 0.14.1 | its Babel plugin goes last |
| react-native-svg | 15.16.2 | |
| react-native-mmkv | 4.3.2 | v4 needs **react-native-nitro-modules** |
| react-native-nitro-modules | 0.37.2 | peer of mmkv 4 |
| react-native-keychain | 11.0.0 | |
| react-native-config | 1.7.2 | |
| @gorhom/bottom-sheet | 5.2.14 | |
| @tanstack/react-query | 5.108.6 | |
| babel-plugin-module-resolver (dev) | 5.0.3 | link-mode alias |
| semver (dev) | 7.8.6 | used by `scripts/check-peers.js` |
| lucide-react-native | 1.88.0 | added in C04; icons are deep-imported (`lucide-react-native/icons/<name>`) |
| i18next · react-i18next | 27.2.11 · 18.0.3 | added in C05 |
| date-fns · date-fns-tz | 4.4.0 · 3.2.0 | added in C05 |
| react-native-restart | 0.0.30 | added in C05; new-arch TurboModule (codegen `RNRestartSpec`) |
| @react-native-community/netinfo | 12.0.1 | added in C11 (OfflineBanner, TanStack `onlineManager`); Jest uses the library's own mock |
| react-native-pdf · react-native-blob-util · react-native-video | 7.0.5 · 1.2.0 · 6.20.0 | added in C18 (viewer, Save offline); pdf needs blob-util as a peer; blob-util needs RN ≥ 0.84. Jest: virtual mocks in each app's `jest.setup.js` |
| @microsoft/signalr | 11.0.0 | added in C20 (chat hub `/hubs/chat`, `api/signalr.ts`); plain JS, no native code, so no APK rebuild and no Jest mock (only the mock hub runs in Jest). Newer than the 8.x in the plan: the client protocol is the same, latest stable at install time |

The rest of the list is installed and pinned (and added here) by the card that first needs it:
- C04: lucide (done)
- C05: i18next, react-i18next, date-fns + date-fns-tz, react-native-restart (done)
- C09: Storybook, Detox
- C15: calendar-events, notifee
- C18: pdf, video, blob-util (done)
- C20: signalr (done)
- C39: firebase
- the first form card: react-hook-form + zod

## ADR-005: Android-first; scope is the mobile apps only (2026-12-07)
**Decision.**
- Development and Detox runs use the Android emulator and a physical Android phone. The code stays iOS-safe; there is no iOS build until a Mac or macOS CI is available.
- The CMS and admin dashboard are out of scope for this plan and will get their own plan.
- Build order: shared foundation → Student → Parent → Teacher.

## ADR-006: Registry key names come from the C02 reference files (2026-12-07)
**Context.** The spec names paths, not client-side names. C02 gave each of the 112 endpoints a key, `endpoints.<module>.<name>`, in the `#`/`Registry key` columns of `reference/spec-<module>.md`. SCREEN-MAP uses the same keys.
**Decision.**
- These keys are the canonical starting list for `src/api/endpoints.ts`, query keys and mock handlers.
- Module groups: `config` (cms, badges, me/profile, preferences, children), `gradebook` separate from `grades`, `invigilation` separate from `exams`, `lessonLog` separate from `agenda`, and `slips`/`meetings`/`documentRequests` for §6q.
- A module card may rename a key. If it does, it updates the spec file and SCREEN-MAP in the same commit.

**Why.** One naming source keeps screens, hooks, mocks and the contract-checker in step.

## ADR-007: Link mode uses a node_modules junction in the canonical shared clone (2026-12-07)
**Context.** In C03, TypeScript, ESLint, Jest and the editor could not resolve `react-native` (or any package) from files in `../SKL-Frontend-Shared/src`: no `node_modules` exists above them. tsconfig `paths` can't fix it, because react-native exposes its types only through package `exports`, which path-mapped lookups ignore, and a `"*"` mapping also breaks the app's own imports.
**Decision.**
- Each app has `scripts/link-shared.js`, run from `postinstall`, `prestart`, `prestart:reset`, `pretypecheck`, `prelint` and `pretest`. In link mode it makes `SKL-Frontend-Shared/node_modules` a **directory junction** to that app's `node_modules`.
- The junction is gitignored in shared (`node_modules`, no trailing slash). It is never a real folder, and the script refuses to replace one.
- Metro keeps blocking that folder and resolves through `nodeModulesPaths`/`extraNodeModules`, so there is one React.
- This amends ADR-002's "shared has no node_modules": shared still installs nothing. It borrows the active app's packages. `npm run check:peers` keeps the three apps' versions equal, so it doesn't matter which app the junction points at.
- In submodule mode (fresh clone or CI) nothing is linked: `./shared` already sits under the app.

**Why.** It is the only option that makes tsc, ESLint, Jest and VS Code behave the same for shared files without per-package config. Realpaths stay identical, so there is no duplicate React and there are no duplicate types.

## ADR-008: Exact version pins, mirrored as shared peerDependencies (2026-12-07)
**Decision.**
- Apps install libraries with `--save-exact`.
- `SKL-Frontend-Shared/package.json` `peerDependencies` lists the same exact versions and is the single list that `scripts/check-peers.js` (semver) verifies in each app.
- A card that adds a library updates ADR-004's table, the shared peers and every app that already exists.

**Why.** Three apps share one source tree and one junction (ADR-007). Version drift between them would show up as hard-to-trace native or type errors.

## ADR-009: Theme values the blueprint does not give (2026-12-07)
**Decision.** C04 fills the gaps in Blueprint §2 as follows. Hex values live only in `src/theme/tokens.ts` and `roleThemes.ts`.
| Gap | Value |
|---|---|
| Status `…Soft` tints | Light: the status colour at 12 % over `surface` #FFFFFF. Dark: at 18 % over dark `surface` #1A2126. |
| Dark accents | Same hue, HSL lightness +8 points: student #13C2B1, parent #EC8361, teacher #7A6DE2. |
| Dark `accentSoft` | The dark accent at 18 % over dark `surface`: #193E3F, #403331, #2B2F48. |
| `onAccent` | Light #FFFFFF (3.3–6.0:1). Dark #0F1417 (dark `bg`), because white on the lightened accents is only 2.2–4.1:1. |
| Arabic type | Size +1 (blueprint), line height +4 px (ours, for diacritics). Overline has no caps and no letter spacing in Arabic (it would break letter joining). Plex Arabic stops at Bold, so weight 800 uses Bold. |
| Subject colours | The prototypes' `SUBJ` map as the fallback; the CMS colour wins; unknown codes get a stable pick from the map. Text on them is `onSubject` #FFFFFF in both modes (the subject colours don't change in dark). |
| Fonts | Static TTFs, one family name per weight (`PlusJakartaSans-Bold`), so no `fontWeight` is set. Files are in `SKL-Frontend-Shared/assets/fonts`; each app links them with `react-native.config.js` + `npx react-native-asset`. |

**Known contrast gaps in blueprint values (not changed here).**
- Light `textMuted` on `bg` is 4.27:1, under 4.5.
- Light status colours on their Soft tints are 3.0–4.4:1, so StatusBadge text on a Soft fill is under 4.5.
- Light parent `accent` on `accentSoft` is 2.9:1.
- White on the subject colours Hi #F59E0B, PE #10B981 and Ph #0EA5E9 is only 2.1–2.8:1 (SubjectAvatar codes).
- Before building StatusBadge (Blueprint C29), ask the designers whether to darken the status text or use a darker "on-soft" tone.
- `tokens.test.ts` guards the current floors (4.2 and 3:1) so these values don't get worse.

**Why.** Every component from C10 on needs these values, and the blueprint leaves them open. Deriving them with a fixed rule keeps the change easy to redo when the designers deliver Figma Variables (Blueprint §1.6.5).

## ADR-010: Language, direction and number formats (2026-12-07)
**Decision.** C05 settles these points the spec and blueprint leave open:
| Topic | Choice |
|---|---|
| Device language | `I18nManager.getConstants().localeIdentifier`, then Hermes `Intl`. No react-native-localize. |
| Direction | `allowRTL` and `forceRTL` are both set from the app language, so an Arabic *device* does not flip the English/French app. Boot fixes a mismatch with one restart; the MMKV key `directionFixFor` stops a restart loop. |
| Theme script | Follows the i18n language (`LanguageContext`), not `I18nManager.isRTL`. |
| Arabic numbers | Latin digits and '.' decimal (`15.5/20`, `$1,770`), wrapped in LRI…PDI (`isoLTR`). Time ranges use `formatTimeRange()` so they don't reverse in RTL. |
| French numbers | Comma decimal (`15,5/20`); money `1 770 $` (NBSP). |
| USD | Built by hand, not `Intl` currency: Hermes ignores `currencyDisplay: 'narrowSymbol'` and printed `$US` on the emulator. |
| Mentions | Assumed wire enum `excellent · veryGood · good · pass · belowPass` (the spec gives the thresholds, not the values). `mentionFor()` is for mocks/seeds only; screens show the API's value. |
| Clock | `useNow()` returns the pinned mock clock (2026-11-16 09:41 Beirut) in `API_MODE=mock`, otherwise the device clock with a 60 s tick. |

**Why.** Each was found or verified on emulator-5554. Without these notes a later chat might "fix" them back (for example by switching USD to `Intl`, or the theme back to `isRTL`).

## ADR-011: API core design (2026-12-07)
**Context.** C06 builds the registry, `api.call`, both transports and the session hook point before any backend exists. A Plan subagent reviewed the registry typing and the refresh design first.
**Decision.**
| Topic | Choice |
|---|---|
| Registry paths | The spec string verbatim, query hint included (`'/grades/{subjectId}?termId='`). Types derive the required `path` object and the optional `query` keys from it; the runtime splits it for the URL, Postman and a dev warning. The contract-checker diffs it as text. |
| `def` | Curried `def<Req, Res, Q>()({...})` so explicit types don't block literal inference. GET/DELETE take no body. POST/PUT/PATCH require one unless `Req = NoBody`. Untyped entries: `Req = Todo` (an object, so the body can't be forgotten), `Res = unknown`, plus `// TODO types: C<nn>`. |
| Pipeline | `api.call → withAuth (refresh) → transport (mock \| http, API_MODE read per call) → parse → AppError`. Auth is above the transport switch, so mock 401s take the real refresh path and one mapper serves both. |
| Refresh | One shared promise. An `epoch` changes on sign-in, logout and expiry; a refresh that finishes in another epoch is dropped (no resurrected session). After a 401 a request first joins any in-flight refresh and retries with the new token if it changed (stale-token race). Expiry is single-flight per epoch. 400/401/403 from `/auth/refresh` expire the session; offline, timeout and 5xx keep it. A caller's abort never cancels the shared refresh. At app start (no access token, stored refresh token) the client refreshes before sending. Rotating refresh tokens apply to every role (spec §1.1). |
| Known gap | If the server rotates the token but the response is lost, the next refresh reuses the old token and the family is revoked. Not fixable on the phone: the user signs in again. |
| Errors | `AppError.kind`: `http \| offline \| timeout \| validation \| unknown`. A caller's abort is re-thrown as an `AbortError` (a cancel for TanStack), never an AppError. Unknown codes map by status; 413/415 map to the file messages. |
| Idempotency | The key comes from the caller (`useIdempotencyKey()` → `idempotencyKey`), so re-taps reuse it; `api.call` generates one as a fallback and reuses it on its 401 retry. uuid v4 via `crypto.randomUUID`, then `getRandomValues`, then `Math.random`: no new native dependency (keys must be unique, not secret). |
| ETag | Inside `api.call` through an injectable `EtagStore` keyed by full URL. `If-None-Match` only when a body is cached; a 304 returns it. `call` always returns `Res`. |
| Mock transport | Handlers return `{status, body, headers}`, serialised through JSON like the wire (undefined fields vanish). No handler → 501 `NOT_MOCKED`. A throwing handler → 500. Latency 0 in C06 (C07 sets 200–600 ms). |
| Retries | Queries retry offline, timeout and 5xx (not 501) at most twice; never 4xx or cancels. Mutations never retry. |
| Uploads | `video/mp4` is accepted only for `purpose: material` (reading of §6g "video 200 MB (material only)"). MIME types are normalised (`image/jpg`, missing types fall back to the extension). |

**Why.** These are the non-obvious parts. Without this note a later chat might simplify the refresh (dropping the epoch or the stale-token check), or move auth below the transport switch.

## ADR-012: Mock backend and Postman export (2026-12-07)
**Context.** C07 builds the mock backend every module card extends, and the Postman collection that becomes the backend contract. The spec leaves a few shapes open.
**Decision.**
| Topic | Choice |
|---|---|
| Node-safe mocks | The handler registry lives in `api/transport/mockRegistry.ts`. Nothing under `src/mocks/` may import a native module or an npm package, so the Postman export runs the real handlers in plain Node (`tsx`, an app devDependency, via each app's `scripts/postman-export.js`). |
| Install | `installMocks()` registers every handler; each app's `index.js` calls it when `API_MODE` ≠ `live`. Jest uses `setupMockBackend()` (fresh db and handlers, latency 0). |
| Tokens | Access tokens `mock-at.<n>` are rows in `db.accessTokens`. Refresh tokens `mock-rt.<userId>.<family>.<gen>` rotate, and reusing an old generation revokes the whole family. **App restarts (C08):** the db is in memory, so `rotate` recreates a family it has never seen for the active seed user the token names (at the token's generation); known families keep the reuse/revocation rules, and new sign-ins skip family ids in use. Consequence: in mock mode a revoke or password change does not survive a restart. Change and reset password revoke every family. Each device belongs to one sign-in (family), so logout removes only this device's push token (spec #3). |
| Scenarios | `offline`, `slow` and `errors` are applied in the transport; `empty` in the handlers (`listOrEmpty`). In `errors`, GETs return 500 and mutations return their `onErrorScenario` 4xx or 500. `auth` and `files` are exempt so sign-in works. `setMockScenario()` wins over `MOCK_SCENARIO`. |
| Shapes the spec leaves open | `sidebar` = blueprint C08 groups `{key, label?, items[{key, icon, label, sortOrder, isEnabled, badgeKey?}]}` (lucide icon names, route keys). `help.school.officeHours` is `string[]` (spec table; the example sends a string). `forChild` and `recentActivity` items: fields after `type`/`title` are assumed. forChild `type` values are camelCase as in the spec example. All need confirmation from the backend. |
| Our error codes | `INVALID_CREDENTIALS` 401, `ACCOUNT_LOCKED` 423, `ACCOUNT_DISABLED` / `NO_ROLE` 403, `REFRESH_TOKEN_REUSED` / `INVALID_REFRESH_TOKEN` 401, `WRONG_PASSWORD` 400, `PASSWORD_POLICY` 422 (new password under 8 characters), `INVALID_RESET_TOKEN` 400. The spec only gives statuses. C08 adds their `errors.*` strings. |
| Multi-role accounts | Allowed preference keys are the union of the account's roles. `/badges?studentId=` gives the parent shape to a teacher who is also a parent. |
| FileAccess (mock) | The uploader, or files with `audience: 'all'`. Module cards widen the rule (teacher sees submissions, etc.). |
| Accept-Language | `api.call` sends the app language on every request (`ApiConfig.acceptLanguage`, default `currentLanguage()`). |
| Postman | Built from the registry. Examples are recorded by calling the handlers as the parent (teacher for `home.teacher` and `help.get`). Path params become environment variables (`{{studentId}}`). A collection pre-request script logs in once per token lifetime. Unmocked entries get a generic 2xx test. Output is committed in shared `postman/`. |
| Seed colours | `src/mocks/seed/**` is exempt from the hex lint rule (server data, not styling). |

**Why.** A later chat might import a library into a handler (breaking the Postman export), make `errors` fail sign-in, or "fix" the assumed shapes without checking with the backend.

## ADR-013: Session storage, sign-out order and the drawer shell (2026-12-07)
**Context.** C08 wires the Keychain into the C06 session core and builds the navigation shell. The refresh response has no `user`, and `/me/profile` has no `studentId`, so a cold start cannot learn the roles or the student from the server alone. Several orderings could leak a session or fire a false "session ended".

**Decision.**
| Topic | Choice |
|---|---|
| Stored session | ONE Keychain entry per app (`service: skl.<role>.session`) holding `{v: 1, refreshToken, user}`. The user snapshot is written with the token on sign-in and kept across rotations. Unreadable or other-role entries are wiped at boot. |
| Keychain races | `store/secureSession.ts` runs every Keychain operation through one serial queue; `clear()` bumps a generation so an older queued `save` never writes after it. Reads are cached in memory (`withAuth` asks on every request until an access token exists). |
| Boot | Splash → read Keychain → `roleGate` → shared `refreshOnce()` with a 4 s deadline. Refused → signed out (`reason: 'expired'`). Offline, 5xx or slow → signed in from the snapshot (the refresh keeps running; queries join it). StrictMode-safe (boot generation). |
| Wrong role (ADR-001) | `roleGate` runs on the login response BEFORE anything is stored. Nothing is persisted and nothing else is called (no logout, no cms). Login's own device row stays on the server; the push token is empty until C39. |
| Sign-out order | `POST /auth/logout` with the token still set (best effort, 5 s) → `endSession()` → state `signedOut` (the drawer unmounts) → then wipe: cancel + clear the single QueryClient, file-link cache, ETag store, `skl.user` MMKV, `registerLogoutCleanup` hooks. Expiry runs the same wipe without the network call. `skl.prefs` (language, appearance) is kept. |
| MMKV split | `skl.prefs` = device preferences, kept. `skl.user` = per-user data (CMS cache now; active child, offline index later), wiped on logout. |
| CMS cache | `configureApi({ etagStore: createMmkvEtagStore() })` in AppRoot. `useCmsConfig` shows the saved body at once (`initialData`, stale) and revalidates with If-None-Match. |
| Drawer | `createRoleDrawer({ screens })`: every mapped key is always a route; the CMS decides what is listed (enabled + known keys, `sortOrder`, empty groups dropped). Badges are `/badges[item.badgeKey]`, never computed. Item labels are the CMS item labels; `cms.labels` is not applied until its keys are agreed. Each key is a one-screen native stack with a menu header. No `drawerPosition` (follows RTL). `backBehavior: firstRoute`. Unknown CMS icons render a dot. |
| Interim UI | Logout confirmation uses the native `Alert` until C11 Dialog / C12 DrawerFooter. Sign-in #01 and forgot-password #02 are working placeholders until C13. Parent badges wait for the active child (C23). |
| Back button | Sheets register `useBackHandler(open, close)`; React Native calls the newest listener first, so sheet → drawer → stack. |
| Jest | `react-native-reanimated/jest/resolver` as the Jest resolver (worklets' web build) and an in-memory Keychain mock (`__reset()`). |
| Sign-in errors | The spec gives login statuses only; our codes (ADR-012) are a proposal. `loginErrorKey()` reads a bare 401 as `INVALID_CREDENTIALS` and a bare 403 as `ACCOUNT_DISABLED` (not "session ended" / "no access"); 423 maps to `ACCOUNT_LOCKED` everywhere. |
| Logout token | If the access token expired, `withAuth` rotates before logout, so logout carries the pre-rotation refresh token; under rotation the server treats it as reuse and revokes the family, which is still a logout. |
| Deferred (contract-checker, C08) | `PUT /me/devices` on language change → C39 (push). Mock: lockout is checked after the password (ASP.NET checks it first); the CMS ETag is fixed (`cms-v42`) though `terms[].isLocked` can change; no 429 mock; `/me/children` ignores `empty`; no `roles: []` demo user. Fix when a card needs them. |

**Why.** A later chat might move the user snapshot to MMKV (unencrypted, can drift from the token), clear the cache before the drawer unmounts (false expiry), call logout after `endSession()` (no token), or hard-code badges and drawer items.

## ADR-014: Test harness, Detox launch args and Storybook mode (2026-12-08)
**Context.** C09 adds the tools every later card uses: RNTL render tests, Detox flows and Storybook stories (CONVENTIONS "Testing"). Each needed a choice the docs did not make.

**Decision.**
| Topic | Choice |
|---|---|
| Render tests | `@testing-library/react-native` 14 on `test-renderer` 1.3 (React 19.3 line). v14 is async: `await render / fireEvent / userEvent`. New tests use `renderWithProviders(ui, { role, language, appearance, rtl, navigation })` (shared `src/test-utils/`). The C07/C08 hook and shell tests stay on `react-test-renderer`; no mass migration. |
| Hidden elements | RNTL v14 queries skip elements hidden from accessibility. Decorative icons are hidden on purpose, so tests query them with `{ includeHiddenElements: true }` rather than making icons accessible. |
| RTL in Jest | `renderWithProviders` sets `I18nManager.isRTL` (default: Arabic → RTL); `jest.setupAfterEnv.js` resets it after every test. |
| Launch args *(ours)* | `react-native-launch-arguments` 4.1.1 reads Detox `launchArgs` (Android intent extras). Shared `dev/launchArgs.ts` applies them in `index.js` BEFORE `initI18n`: `mockScenario` → `setMockScenario()`, `resetDb` → fresh mock db + Keychain session wiped + `skl.user` cleared + language/appearance prefs removed, `language` → the language override. `AuthProvider` boot awaits `launchArgsReady()` before reading the Keychain. Ignored in `live` builds (hybrid applies them, for Phase 7 flows). |
| Detox | 20.51.4, Jest runner (`e2e/jest.config.js`), configs `android.emu.debug` (AVD `SKL_Pixel7_API36`, x86_64 only) and `android.att.debug` (phone, `DETOX_ADB_NAME` or `RRCWA00ENVP`, arm64-v8a only). Debug builds with `.env.mock` and Metro (`reversePorts: [8081]`). e2e files import `{ by, device, element, expect }` from `detox` (no globals), and are type-checked as their own project (`e2e/tsconfig.json`): Detox's typings clash with React Native's `fetch` types. The phone build stages its APKs in a folder without spaces (Detox's attached-device install splits paths on spaces). `launch()` relaunches once when a direction change restarts the app. |
| Storybook | `@storybook/react-native` 11 + `storybook` 11 (Controls/Actions are built in; the ondevice addon packages are deprecated and not installed). Required native peers: `@react-native-community/slider`, `@react-native-community/datetimepicker`. Stories: shared `src/**/*.stories.tsx` + app `src/**/*.stories.tsx`. |
| Storybook switch | `npm run storybook` = Metro with `STORYBOOK_ENABLED=true`. `metro.config.js` then resolves `index.js`'s `./App` to `.rnstorybook/index.ts`; otherwise `withStorybook({ enabled: false })` drops every Storybook module. Resolution is not in Metro's transform cache, so switching modes needs no `--reset-cache` (unlike an inlined env var). `storybook.requires.ts` is generated (gitignored; `pretypecheck` regenerates it). |
| Story decorator | Shared `dev/StoryDecorator.tsx`: the app providers + a pinned Light/Dark and EN/FR/AR bar. AR uses the real `setLanguage` restart, so RTL is the native direction. The choice is the device pref (MMKV), shared with the app. |

**Why.** A later chat might put Detox globals back (breaking Jest's `expect` types), inline `STORYBOOK_ENABLED` with Babel (stale-cache surprises), fake RTL in stories with `direction: 'rtl'`, or read launch args after i18n/auth have already used the stored state.

## ADR-015: Primitives: readable status colours, subject code colour, haptics (2026-12-08)
**Decision.** C10 settles the contrast gaps ADR-009 left open for StatusBadge and SubjectAvatar, and picks the haptics library. Designers had no input yet. Revisit when Figma Variables arrive.
| Topic | Choice |
|---|---|
| Badge text (C29) | New `successOn / warningOn / dangerOn / infoOn` tokens: the status hue, HSL lightness stepped down (light) or up (dark) until ≥ 4.5:1 on its `…Soft` tint. Light: #187B43 #9A5D14 #C92C2C #1C6CB4. Dark: success and warning keep their colour (already ≥ 4.9), danger #F17878, info #61A6E7. The `…Soft` fills and the status colours themselves are unchanged. |
| Neutral tone | `neutralSoft` = `textMuted` at 12 % (light) / 18 % (dark) over `surface`; `neutralOn` ≥ 4.5:1 on it. Used for `submitted`. |
| Subject code (C30) | `onSubjectFor(color)` returns white or `onSubjectDark` #0F1417, whichever contrasts more. Hi, PE, Ph, M and Bi get dark text; all reach ≥ 4.5:1 except **En #6366F1 (4.47:1 with white)**, accepted. |
| Header icon fill | `translucentOnAccent` = `onAccent` at 18 % (prototype `rgba(255,255,255,.18)`). |
| Sizes | Blueprint wins over the prototype: button 56 / radius 16, badge radius 8, icon button 44 (prototype 42). Other sizes come from the prototype CSS and live in `layout` (tokens.ts). |
| Haptics | `react-native-haptic-feedback` 3.0.0 (native; shared peer, each app installs it), only through `utils/haptics.ts` (`light()`, `error()`). Jest mocks it in `jest.setup.js`. |
| Text weight | `Text` takes `weight` (400–800) to pick the font file, so bold body/caption needs no raw font names. |

**Why.** A badge or subject code under 4.5:1 fails the component definition of done (Blueprint §1.7), and every Phase 3 screen uses these two components. Fixing the text tone, not the fills, keeps the blueprint's look.

## ADR-016: Screen shell, error copy, offline detection, toasts and sheets (2026-12-08)
**Decision.** C11 builds the shell every screen uses. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Screen wrapper | `components/layout/Screen` takes the TanStack query (`ScreenQuery<T>`) and picks the state with `screenState()`: data → content; data + error → content with a compact ErrorState (none if offline, since the banner says it); `isEmpty(data)` → EmptyState; no data loading → nothing for 300 ms then Skeleton; no data error → full ErrorState (Try again = refetch). Screens with their own FlatList pass `scroll={false}`. |
| Headers | The native stack header is off on drawer roots; screens draw `ScreenHeader` through `Screen`. testIDs `<screen>.header/.menu/.back/.title`. Title `title1`. Scrolled shadow in light only (dark elevation is a full border). |
| Error copy | `errorStateCopy(e)` next to `errorMessageKey`: offline → `states.error.offlineTitle`; 403 or NOT_LINKED → `forbiddenTitle` (body = the code's message or `forbiddenBody`); ≥ 500 → `serverTitle` + traceId reference (LTR-isolated in Arabic); else `errors.titleGeneric` + `errorMessageKey`. |
| Offline | `@react-native-community/netinfo` 12.0.1. `isInternetReachable === null` counts as online. TanStack `onlineManager` follows NetInfo (`wireOnlineManager`, AppRoot). In mock mode the `offline` scenario also counts as offline, so the banner is testable in Detox. |
| Toast | One provider in AppRoot, wrapping `BottomSheetModalProvider` so toasts draw above sheets. One toast at a time, 4 s, announced. Inverse fill (`text` colour) with a dismiss button (44 pt) instead of the prototype's centred pill. Status icons use new `inverse*` tokens (≥ 3:1 in both modes; ours, confirm with design). Action text uses `surface` + underline (accent fails in dark). |
| BottomSheet | Controlled (`visible` / `onClose`) over gorhom `BottomSheetModal`; a close button for screen readers; Android back via `useBackHandler`; spring `motion.sheet` with `ReduceMotion.System`; dark elevation border on the rounded background. Closing from the prop never calls `onClose` twice. |

**Why.** Every Phase 3 screen builds on these. Without the record, a later chat might bring back the native header, show raw codes or a second offline message, or render toasts under sheets.

## ADR-017: Navigation and home components (2026-12-08)
**Decision.** C12 builds the home and drawer components and moves the C08 drawer onto them. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Accent surfaces | HomeHero, DrawerHeader and HeroCard use the solid `accent` (tokens win over the prototype's 160° gradient). Bottom radius of the hero = `radius.sheet`. |
| Cedar watermark | `CedarMark`: the prototype path (`CEDAR_SVG`) in `onAccent`, at the bottom-end corner (`end`, so it flips in RTL), hidden from screen readers. Opacity `layout.watermark.opacity` = 0.10 (prototype .12; the blueprint C02 caps it at 10 %). |
| Drawer | `DrawerMenu` = fixed `DrawerHeader` + scrolling CMS groups + `DrawerFooter`. A group with a label gets a caps overline; a later group without one gets a divider (`.drawer-sep`). Panel width `min(82 %, 300)`. **No "Switch workspace" row**: ADR-001 wins over the blueprint C08 note. testIDs unchanged from C08 (`drawer.item/badge.<key>`, `drawer.logout`, `drawer.retry`, `drawer.skeleton`) + `drawer.header(.name)`. |
| Log out confirmation | `DrawerFooter` uses the native `Alert` (accessible, closed by Android back, RTL by the system). The catalogue has no Dialog component; revisit only if design asks for a custom dialog. |
| Quick access | `buildQuickAccessModel` applies the drawer rules (unknown/disabled keys hidden, `sortOrder`, badges from GET /badges). `QuickAccessGrid` pages with a horizontal `FlatList` + `pagingEnabled` (no pager library), dots only for 2+ pages. Labels use `caption` (12) instead of the prototype's 10 px, two lines. |
| HomeHero | Includes the menu button (the Home screen hides `ScreenHeader`). KPIs optional: student 2, teacher 4 (2 × 2); parent KPIs sit under the hero as `KpiTile tone="surface"` (prototype P:2592). |
| Loading | Components with a `loading` prop (KpiTile, StatTiles, HeroCard, QuickAccessGrid, DrawerMenu) show a busy `progressbar` at once and draw bones (`SkeletonBone`) only after 300 ms. |
| Chips / segments | Visual height `layout.chipHeight` (36) with hitSlop to 44. FilterChips are radios in a radiogroup; SegmentedControl segments are tabs. Pressing the selected one does nothing. |

**Why.** C13 (Home) and every list screen build on these. Without the record a later chat might add a pager library, a custom logout dialog or a Switch-workspace row, or raise the watermark opacity.

## ADR-018: Header card and accent fill in dark mode (2026-12-08, user design)
**Decision.** The user gave a reference screenshot for the top bar and the dark-mode menu button. It overrides blueprint C01 ("rounded bottom corners under the status bar") and the C11 dark-mode header colours.
| Topic | Choice |
|---|---|
| ScreenHeader | *(Revised in ADR-020: flush with the top, bottom corners only.)* An accent card **below** the status bar, full screen width, all corners `radius.card`, padding `space[3]` × screen padding. Title `title2` weight 800. The status bar sits over the screen background, so its icons follow the mode (`dark-content` in light, `light-content` in dark). testIDs unchanged (`<screen>.header` is the card). |
| Accent fill tokens | New role tokens `accentFill` / `onAccentFill` for large accent surfaces (ScreenHeader, HomeHero, DrawerHeader, HeroCard, Card `accent`, IdentityCard, KpiTile on accent, CedarMark, translucent IconButton, inverse Button, InitialsAvatar). Light: `accentFill = accent`, `onAccentFill = #FFFFFF` (no visible change). Dark: the light accent (#0F9D8F / #E8663D / #5B4BDB) with white, so headers keep white titles and white icons. `accent` / `onAccent` stay for buttons, chips, active rows, badges. |
| Translucent fill | `translucentOnAccent` is white at 18 % in both modes (it was a dark tint in dark mode, the C11 "darker square"). |
| Drawer panel | Starts below the status bar (`marginTop: insets.top`), top-end corner `radius.card`; DrawerHeader no longer pads for the inset. Width rounded to a whole physical pixel (`PixelRatio.roundToNearestPixel`): on the phone's 2.8125 density 300 dp ended on a half pixel and the closed drawer showed a 1 px sliver. |
| HomeHero | Same rule (user, following the prototype): an `accentFill` card below the status bar, full width, all corners `radius.sheet`; the status bar follows the mode. |

**Why.** User design decision (2026-12-08). Contrast: white on the light accents is 3.3:1 (teal) / 3.1:1 (coral), the same known gap as light mode (ADR-009), checked at ≥ 3:1 in `tokens.test.ts`.

## ADR-019: Student access, home and notifications (2026-12-08)
**Decision.** C13 builds #01, #02, #04 (student) and #05 on the C10–C12 components. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Home content | Only what `home.student` (spec #15) and the timetable return: hero + 2 KPIs, quick access, "Now" (or "Next"), the spec `cards[]` (newMaterials hidden at 0), next exam (HeroCard), "Rest of today". The prototype's **due soon, missing homework, report-card date and recent announcements are deferred**: no spec field carries them (they belong to homework C16, report cards C2x, announcements C19). Revisit when those modules land, through the spec, not by widening the home payload. |
| "Now" | Computed on the phone from `timetable.week` (spec's allowed exception), bell times compared as `HH:mm` in Beirut. The week is cached 1 h. In a break or before school it shows "Next". |
| Identity line 2 | "class · school" (`home.student.class` + `/me/profile.schoolName`). The prototype's student number (ARZ-S-1041) is in no response. The drawer header (C12) uses the same line for students. The identity "Profile" pill opens `settings`. |
| Sign in | Inline field checks before any request (email shape, ≥ 6 characters, prototype `doLogin`); server errors keep `loginErrorKey` (ADR-012/013). **"Remember me" is not built**: the session is always kept in Keychain (ADR-013). Language chip and Home language button open `LanguageSheet` (BottomSheet + ListRows, no catalogue id). |
| #02 | A sheet over sign-in (SCREEN-MAP), designed from the spec (the prototype "Forgot?" is inert): request → the same confirmation for every email; reset form opened by the emailed link `skl-<role>://reset-password?email=&token=` (`createLinking` maps it to `auth/signIn` params; Android intent filter in each app). Password confirmation is checked on the phone; the policy (422) is the server's. The modal `forgotPassword` route is gone. |
| Notification types | `NotificationType` is our proposal (the spec gives no list): grade, homework, agenda, material, exam, attendance, conduct, message, teacher, announcement, school, fee, submission. Unknown types render with the bell. Confirm with the backend. |
| Targets | `routeForTarget` maps `target.screen` (case/sep-insensitive: "Grades", "ReportCards", "report-cards") to a drawer key; params pass through. A key the app doesn't map → toast "can't be opened yet", the row is still marked read. Parent child switch on tap lands with C24. |
| Badges | Reading invalidates `notifications` and every `config.badges` query; the count is the server's (`/badges`), never the feed's. The mock keeps the stored badge in step with the rows. |
| Components | C40 `TimelineRow` (domain) serves "Now" (accent border + Now badge) and "Rest of today"; C14 reuses it. C61 `NotificationRow` (domain): unread = accent start bar + 8 pt dot (`layout.unreadDot`), icon tint by type from the status soft tones. `Screen` gains a `hero` slot (full-bleed, scrolls with the content, OfflineBanner under it); `CedarMark` gains `logo` mode for the sign-in brand tile; `DrawerKeysContext` exposes the keys an app maps. |
| Home top bar (user review) | Like the prototype minihead: once the hero is half scrolled away, `Screen` pins a compact accent `ScreenHeader` (`collapsedHeader`: first name, date, language pill, bell with badge). With `header={false}` the status-bar strip is always opaque `bg`; content never scrolls under a transparent status bar. `HomeHero insetTop={false}` inside `Screen`. |
| "Now" card (user design) | `TimelineRow highlight="now" \| "next"`: accent border, a caps pill "NOW · PERIOD 2" / "NEXT · PERIOD 4", "ends 09:30" / "starts 10:40" at the end, then avatar, subject, "Room · teacher". No time column. Rest-of-today rows keep the plain layout. |
| Language sheet in Arabic | The English and French rows keep `direction: 'ltr'` (name on the left) while the app is RTL; Arabic stays right-aligned. |
| Relative time | `agoOf()` + `common.ago.*` ("20 min ago", "3 h ago", "Yesterday", else the day). Abbreviated units avoid plural forms, so AR/FR keep the same key set as EN (key-parity test). |

**Why.** Records what the prototype shows but the spec doesn't feed, and the guesses (types, target map) to confirm with the backend, so later chats don't widen `home.student` or compute badges on the phone.

## ADR-020: Timetable and calendar (2026-12-08)
**Decision.** C14 builds #06 Timetable and #07 Calendar (shared, role-neutral) with C23 DayChips, C41 BreakDivider, C38 MonthCalendar and C39 EventRow. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Calendar type colours | No raw hex (the prototype hard-codes them per event). `theme/eventColors.ts` maps each spec type to tokens: deadline/feeDue → `warning`, exam/invigilation → `danger`, event → `info`, holiday → `success`, meeting/meetingBooked → new palette token **`eventMeeting`** (indigo `#4F46E5` light / `#8F8AF2` dark, ≥ 4.5:1 on surface). Dots and bars use the hue (≥ 3:1); the EventRow day number uses the `…On` tone (≥ 4.5:1). A tokens test guards both. Confirm with design. |
| Dots | Up to **3 dots per day, one per distinct type** (`layout.calendar`). The prototype draws one dot and the last event wins: a demo shortcut. |
| Month navigation | Real (the prototype only toasts). While a month is still placeholder data the list shows a skeleton (or nothing under the compact error offline), never "no events". One request per month (spec), the months either side are prefetched, `keepPreviousData` keeps the grid steady; items are filtered to the shown month so the previous month never leaks. Changing month clears the selected day. |
| List under the grid | Selected day → its items ("18 November" + Show all; a second tap on the day clears it, as the prototype). Otherwise "Upcoming": from today on in the current month, all of a future month; a past month shows "Events this month". The prototype's flat list (Nov + Dec) is replaced by one month per request. |
| Rows that open | Deadline with `homeworkId` → `homework`, exam → `examTimetable` (drawer keys, only when the app maps them). Others are not pressable. |
| Timetable "Now" / past | On today only, computed in Beirut (`lessonStatusAt`, start inclusive, end exclusive). Earlier lessons are dimmed (blueprint C40 `past`); the prototype hard-codes Now on P2. On Saturday/Sunday the screen shows the next school week (`schoolWeekStart`). |
| DayChips | Five chips share the row, and scroll only when the labels don't fit (Arabic full day names, large fonts); today keeps an accent outline + accent text when not selected (prototype marks it with a "Today" tag on the date line only, which we also keep). |
| Online lesson | Room replaced by "Online class · teacher"; Join opens `joinUrl` with `Linking` and the prototype toast "Joining online class…". |
| Timetable rows (user design) | `TimelineRow timeOutside`: the time column ("07:50" over "P1") sits outside the card, start side; the card holds avatar, subject, "Room · teacher" and at its end a small accent "Now" tag (accent border on the card) or a small accent "Join" pill. Join is a small pill everywhere `TimelineRow` shows it (hitSlop keeps 44 pt), not a full Button. BreakDivider's time lines up with the time column. |
| ScreenHeader (user design, revises ADR-018) | The accent bar starts **below** the status bar (status bar over the screen background, icons follow the mode), full width, square top corners (no corner gaps) and bottom corners `radius.card`. Applies to every ScreenHeader, including Home's pinned mini header, and to HomeHero (square top, bottom corners `radius.sheet`). The drawer panel keeps the ADR-018 rule. |
| Past timetable rows | Only the content is dimmed (`disabledOpacity` on time, avatar and text); the card stays solid. Opacity on the elevated card rendered as grey blocks in light mode on Android. |
| Quick-access dots in RTL | Android reports a horizontal pager's offset from the left even in RTL, so `QuickAccessGrid` mirrors the page index there (`pagerIsMirrored`); the active dot now matches the page in Arabic. |
| Mock calendar rules | Students: own class + school, no `meetingBooked`/`feeDue`. Parents: those too; every child-specific row carries `studentId` + `studentFirstName` (spec #07 example), and without `studentId` school-wide rows come **once, untagged**. Teachers: school rows + their invigilation and bookings. 400 VALIDATION for a non-ISO date, `from > to` or a span over **62 days** (our cap; the spec says "400 bad range"). Confirm all with the backend. |
| Seed | EB9 B Tue–Fri follow the prototype `AG_TT`; the online Life & Earth Sciences lesson is Monday P4 (prototype). The other classes were reordered so no teacher is in two rooms at once (`mocks/__tests__/seed.test.ts`). Break labels follow Accept-Language. |
| Labels (user, 2026-12-08) | **All display labels come from the CMS / server** in the request language (break names, event titles, CMS drawer and quick-access labels); the app renders them as-is and keeps i18n keys only for its own UI chrome or as a fallback when none is sent (`timetable.break`). |

**Why.** Records where #06/#07 differ from the prototype on purpose (dots, navigation, past/Now, colours) and the calendar role rules we assumed, so later chats don't "fix" them back or widen the response.

## ADR-021: Agenda, attendance and exam timetable (2026-12-08)
**Decision.** C15 builds #22 Agenda, #25 Attendance and #19 Exam timetable (shared, student first) with C24 WeekStrip, C56 AgendaDayCard (+ AgendaSignature), C65 AttendanceCounts and C42 DateBadge + ExamRow. Choices a later chat might question:
| Topic | Choice |
|---|---|
| `subjectCode` (user, 2026-12-08) | The spec gives agenda periods, exam items and completed exams a subject **name** only, and no subject-list endpoint exists. We add an **optional `subjectCode`** (and `subject` + `late` on agenda homework rows) so rows show the coloured SubjectAvatar; without it the rows fall back to letters of the name. Confirm with the backend. |
| Exam item id | `examSessionItemId` (the §6k rules table); the #19 screen example says `id`. Teacher items keep `id` (the T example). |
| `weekOf` | Any day is accepted and answered with its Monday–Friday week; 400 only for a non-date (the spec states no rule). The hook normalises to the Monday, so one cache entry per week; the weeks either side are prefetched (spec: previous). |
| Agenda statuses (mock) | `upcoming` after today (no lessons listed yet, notes and homework due are); today's unfinished periods are `laterToday`; a signed day is `signed`, else `unsigned` (today included). `unsignedDates` = past school days of the term without a signature, **today excluded** (matches the spec example and the student badge). Weeks before the seeded 9–27 Nov are generated history signed by the primary guardian. |
| Signature note | Students never get `signature.note` (spec); parents do. The signature image is GET /files/{imageFileId}; mock FileAccess lets the student and their guardians open files tagged with the student (`FileRow.studentIds`). It is shown on a white **`paper`** token in both modes (dark ink). |
| Attendance | `pendingAlerts` only for parents. Teachers of the student's class may read #68 (roles S P T). The chips show **Present = daysAttended − late** (display arithmetic on API counts, prototype parity); the rate is the server's. Subtitle "This term" (no term label in the response). Maya's home rate was 99 %, impossible with 32/33 days: aligned to 97 %. |
| Exam timetable | The countdown (`daysBetween`, now in `utils/dates`) is computed from today in Beirut, like the timetable "Now". "Day by day" lists items from today on; the first is `next`. Session names, rules and official exam names follow Accept-Language (server text, ADR-020); the syllabus stays as written. The prototype's official-exam descriptions are not in the spec and are dropped. A grade without a session gets the term's dates as `from`/`to`. |
| Mark colours | Completed exams show the API's `x/20` (`formatMark`) with a badge **tone** from the mark (prototype `tone20`: ≥ 12 success, ≥ 10 warning, else danger). A display colour of a server value, like the subject colour, not a computed status; **no mention** is shown, because the response has none and screens never derive one (ADR-010). |
| Add to calendar | **`react-native-calendar-events@3.0.0-alpha.1`** (TurboModule, AGP 8 namespace; 2.2.0 from 2021 has no namespace and does not build on RN 0.88). Pinned; it's an alpha, so re-check at C39 / before release. Events are saved with Beirut times (`fromZonedTime`) and `timeZone: Asia/Beirut` in the primary writable calendar; permission denied → error toast. Detox does not tap it (system dialog); Jest mocks the module. |
| Remind me | `services/localReminders.ts` is a stub (records the request, toast "Revision reminder set 🔔") until C39 brings notifee; same signature. |
| Tokens | `layout.weekStrip`, `layout.dateBadge`, `layout.signatureHeight`, `layout.bullet`, colour `paper`; icons paperclip, megaphone, message-square-text, notebook-pen, signature, calendar-plus, bell-ring, user-check (+ clipboard-check, map-pin, timer). |

**Why.** Records the contract additions to confirm with the backend, the mock's agenda rules, and the native library choice, so later cards (C24 parent signing, C25 excuse, C37 teacher exams, C39 push) build on them instead of re-deciding.

## ADR-022: Homework and hand-in (2026-12-09)
**Decision.** C16 builds #12 Homework and #13 Homework sheet (shared, student first; parents read only in C24) with C52 HomeworkCard, C53 FeedbackBlock and C19 AttachmentDropzone. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Contract additions | List rows get an optional `subjectCode` (as ADR-021). The S/P detail (#31) adds `subject`, `subjectCode`, `teacherUserId` (parents' "Message teacher", C24), `maxScore` and `feedbackBy`, and an **assumed `submission` shape** `{submissionId, submittedAt, late, files:[{fileId, name, contentType}]}`: the spec example only shows `submission: null`. `reminderSentAt` / `feedbackBy` are always present (`null` = none), like `mark` / `feedback`. Confirm with the backend. |
| Statuses | The server's CASE (no active hand-in + past `dueAt` → missing, else todo; submitted; marked). Due instants are 07:40 Beirut on the due day (the spec example's 05:40Z). A returned hand-in (#37) keeps `redo {reason, at}` and the status goes back to todo/missing; a new hand-in clears it. |
| One hand-in, several files (user, 2026-12-09) | A hand-in carries **up to 5 files** (photos and/or PDFs, e.g. a two-page worksheet): `fileIds: [...]` has no stated limit in the spec, 5 is our cap (`MAX_HANDIN_FILES`); the mock accepts any count. Photos and files multi-select up to the room left; the camera adds one photo per tap; a too-large / wrong-type file is left out with its reason, the others are kept. Still **one** hand-in. |
| One hand-in | No replacing: the sheet says so above Submit; the mock answers 409 `ALREADY_SUBMITTED` (the existing `errors.ALREADY_SUBMITTED` string), shown as an info toast and the sheet refetches. Late work is accepted and flagged ("Submit late", toast "· {teacher} notified"). The teacher push on a late hand-in is not modelled (C33/C39). |
| Idempotency | The screen holds one `Idempotency-Key` per hand-in (`useIdempotencyKey`, renewed after success). The mock replays the first answer per `userId|POST|path|key`, after the role check. Files already uploaded are reused on a retry (`useHandIn` keeps uri → fileId). A hand-in only takes the caller's own, still-unused `submission` uploads; it then tags them with the student so guardians can open them. |
| Prototype differences | Prototype chips/sections/stats kept (All · To do · Missing · Submitted · Returned, default All; sections Missing → To do (by due date) → Submitted → Returned). Added: the redo reason (card line + sheet Callout), the three pick sources + remove (blueprint C19), an inline "Attach your work first" error instead of a toast, Cancel in the sheet body. No mention next to the sheet mark (ADR-010); the mark badge tone is the prototype `tone20` on mark/max × 20 (ADR-021). Handed-in files are listed, not opened: the viewer comes with materials (`files.get` in SCREEN-MAP row 13 waits for it). The prototype's header search button (no behaviour there) is left out until search is specified. A hand-in failure shows inline while the sheet is open; if the sheet was swiped away mid-upload, the outcome comes as a toast (mutation-level callbacks). |
| Pickers | **`react-native-image-picker@8.3.0`** (camera through the system intent, so no CAMERA permission; photos through the system Photo Picker) with `maxWidth/maxHeight 2048, quality 0.7` = the "~2 MB" compression, no separate compressor. **`@react-native-documents/picker@12.1.0`** (`import` mode) for PDFs. Wrapped in `services/attachmentPicker.ts` (cancel → null). Detox: launch arg `stubPicker` returns a fixed PDF without system UI. Jest mocks both modules. Size/type are checked on the phone (`validateUpload`) before the upload. |
| Look (user, 2026-12-09) | Homework cards use the Card container (surface, radius 20, soft `elevation.card` shadow, border in dark); missing = `dangerSoft` + danger hairline. The four stats use `StatTiles compact` (smaller, number centred over the label, soft shadow). |
| Upload progress | `fetch` has no upload progress: the dropzone shows "Uploading n of m…" per file, then the Submit spinner. |
| Home numbers | The mock's Home `homeworkDue`, the agenda card's `homeworkToDo` and the parent "Missing homework" item now come from the homework state, so a hand-in shows on Home. The parent badge `missingHomework` is still a seed number (C24). |
| i18n | `homework.*`, `attachments.*`. Arabic gets its own plural forms (`_zero … _many`); the keys test compares plural families by base key. |

**Why.** Records the contract assumptions to confirm with the backend, the one-hand-in/idempotency rules and the native picker choice, so C24 (parent read-only homework), C25 (excuse attachment), C33 (teacher review/redo) and C39 (push) build on them.

## ADR-023: Grades and report cards (2026-12-09)
**Decision.** C17 builds #14 Grades, #15 Subject marks (sheet), #16 Report cards and #17 Report card (shared, student first; parents in C24) with C35 ScoreRing, C36 BarChart, C37 ProgressRow (+ a `ProgressBar` primitive), C46 LockedCountdownCard and C54 ReportCardRow. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Contract assumptions | `generalAverage` / `mention` / `deltaFromLastTerm` and a subject's `average` / `mention` are **nullable** (no published mark yet). `trend` = the **past** terms only (the spec example has one past term next to the current `generalAverage`); the screen appends "This term". Report-card `conduct` / `effort` use the ADR-010 mention enum; `attendance` is a server-formatted line shown as-is; `subjects[].code` on #50 is our addition (subject chip). `rank`/`classSize` are omitted (not null) for students when `rankVisibleToStudents` is off. Confirm with the backend. |
| Values on the phone | Screens show the API's numbers and mention; tone from `toneFor20` (ADR-021); one decimal everywhere via `formatAverage` (prototype `toFixed(1)`). The days left before a release is a display computation (`daysBetween`, like exam countdowns). |
| PDF (#51) | Fetched on tap (`useReportCardPdf`, a mutation: the link is short-lived, never cached) and opened with `services/openExternal` (`Linking.openURL`). **503 = rendering timed out: one automatic retry after 1.5 s**, then an error toast with Retry; the mock answers 503 once for `rc-1041-eb8-t1` with code `RENDER_TIMEOUT` (ours; the spec gives no code, the app keys on the status → `errors.RENDER_TIMEOUT`). Detox: launch arg `stubExternal` records the URL instead of leaving the app. |
| Locked term | LockedCountdownCard progress = 1 − daysLeft / 60 (`RELEASE_LEAD_DAYS`, the prototype's 60-day lead). "Notify me" = `scheduleReleaseReminder` in `services/localReminders` (in-memory stub until C39, like Remind me). No preview (blueprint). The mock's `current.locked` comes from the same locked-card list as detail/pdf's 403. |
| Charts (dataviz skill) | One series in the role accent; emphasis = the latest bar full accent, past bars the same hue at 45 %. Bars ≤ 24 px, 4-px rounded data end, 1-px solid baseline, scale 10–20 (prototype). The validator flags the faded bars below 3:1 on the surface (WARN), so **every bar carries a visible text label** (term + value, text tokens) and the chart is one a11y element reading all points. One point = a note, no chart. ScoreRing = a meter (track = same hue at 16 %), value font capped at 1.5× so it stays inside the ring. |
| Navigation | `createRoleDrawer` keys can carry detail screens: `{ root, details: { 'reportCards.detail': ReportCardScreen } }`; details read params with `useRoute()`. #14 links to the report cards drawer route. |
| Script-side text | Teachers' comments sit on the side of their own script (prototype `dir="rtl"`): `i18n/scriptAlign.alignForScript()` picks left/right against `I18nManager.isRTL` (Android ignores `writingDirection` and treats left/right as start/end in RTL). |
| Prototype differences | No "▲ improved" chip: the API delta vs last term instead. Subtitle "Current term" (the grades API has no term label). Released cards grouped by year · class (prototype labels). The school address line is left out (not in the #50 snapshot). Mock seed: Omar's assessments and EB8 cards from the prototype; coefficients are ours (M/Ar/Fr 4, En/Ph/Bi 3, Hi 2, PE 0) and keep 15.6 / 16.4 (home tiles, seed test). |

**Why.** Records the contract assumptions, the PDF retry policy and the chart rules so C24 (parent grades/report cards), C25 (acknowledge), C31 (gradebook publishes into these averages), C32 (teacher report cards) and C39 (local notifications) build on them.

## ADR-024: Class materials, viewer and library (2026-12-09)
**Decision.** C18 builds #27 Class materials, #28 Material viewer and #29 Library (shared, student first; parents in C24, teacher materials in C35) with C57 MissedClassCard, C58 LessonGroupCard (+ SubjectGroupCard for revision), C59 MaterialRow and C60 ViewerChrome. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Contract assumptions | One `MaterialsResponse` for the three views: lessons = `{missed, availableSubjects, groups, nextBefore}`; **revision = `{availableSubjects, subjects:[{subjectId, subject, subjectCode?, items}]}`** and **textbooks = `{availableSubjects, items}`** (the spec only says "groups by subject" / "items"). Optional `subjectCode` on groups (as ADR-021). An item's `category`, `contentType`, `sizeBytes` are optional (the spec's link example omits them). `nextBefore` is a date, `null` on the last page; a page never splits a day. `subjectId` = `sub-<code>` in the mock. Library: 403 for non-students. Confirm with the backend. |
| Views (#80) | Fire and forget (`useMarkViewed`): the "new" dot goes at once (cache patch, in-flight refetch cancelled), never an error. Sent on open (files), on first play (video), on "Open link" (links). Offline (or a failed send) → `store/pendingViews` (MMKV `skl.user`), flushed by `wirePendingViewsFlush` when TanStack's `onlineManager` goes online. Books, hand-ins (and report cards) carry no `materialId` → nothing recorded. The mock recomputes the student's home "new materials" card and the parent badge + "for your child" row from the views. |
| Save offline | `services/offlineFiles`: signed link right before the download, blob-util to `DocumentDir/materials/<fileId>.<ext>`, `store/offlineIndex` (fileId → path, MMKV `skl.user`, subscribable). Data URIs (mock) are written from base64. Logout deletes the folder (`registerLogoutCleanup(deleteAllOffline)` in AppRoot). The viewer prefers the saved copy. Detox: launch arg `stubDownload` records a fake copy. |
| Viewer | One detail route per drawer stack that opens files (`<key>.viewer`: materials, library, homework); params = the attachment list + index, so "Next attachment" walks the tab (links are left out: they open the link sheet). Signed link via `fileUrlQueryOptions` (cache until near expiry); a load error asks once for a fresh link (`getFileUrl(force)`, "The link expired…"), then the error state with Retry. Renderers: photo = gesture-handler v3 hooks (pinch, pan, double tap, `runOnJS`) + toolbar 1×–4×; pdf = react-native-pdf, zoom 0.6–2.5; slides = the same PDF paged sideways with Previous/Next; video = react-native-video, controls laid out LTR (§2.6), speed 0.75–2, CC when `captionsUrl`. |
| Kind colours | Status tokens instead of the prototype's raw hexes: board = success, pdf = info, slides = warning, video = danger, link = accent (soft fill + `…On` icon). |
| Mock files | Board photos = generated chalkboard PNG data URIs (`seed/materialBoards.ts`); PDFs (materials, books, PDF hand-ins) = `demoPdfUri(title, pages)` built in TS (Helvetica, non-Latin titles get a generic caption). **Videos have no playable file** (no encoder here): the viewer shows "Couldn't play this video". Add a bundled sample later if needed. Material files open for the class (`FileRow.classIds`: students, guardians, the class's teachers). |
| Prototype differences | Library: digital books only (no Borrowed tab / Renew, spec "Decided"); books open in the viewer (the prototype only toasted). No page/slide thumbnail strips, no video seek-drag or "Up next" card, the revision intro has no exam countdown (no exam data on this screen). Report-card PDFs still open outside the app (C17 `openExternal`): their mock link is not a real file. |
| Reviews (C18) | contract-checker: no blocking finding (revision subjects now in subject order; TODO C35 to skip hidden materials). design-auditor fixes: the "Page 1 / 3" pair is isolated LTR (was reversed in Arabic); the viewer's loading overlay waits 300 ms and keeps the bars; offline with no saved copy says so; the footer says Download (video: Save offline) and video has no header download (prototype); the tab skeleton waits 300 ms; a subject with only missed-class cards still shows "Nothing here yet". Left for later: slide-row direction in Arabic decks, an inline error for a failed older page, loading more when the first page doesn't fill the screen, a book download progress label. |
| Screen wrapper | `Screen` gains `onEndReached` (older pages of a cursor feed) and `scrollRef` (jump to a lesson card). Tabs and chips stay on screen: the materials query keeps the previous data while a tab or subject loads, and the empty state is drawn inside the content. |

**Why.** Records the contract assumptions, the view/offline semantics and the viewer's link-refresh rule so C24 (parent materials), C35 (teacher materials: post, hide, Seen by), C39 (push "new material") and Phase 7 (live files) build on them.

## ADR-025: Conduct notes and school news (2026-12-11)
**Decision.** C19 builds #20 Conduct notes and #10 School news (shared, student first; parents in C24, teacher news tabs in C36) with C55 ConductNoteCard and a domain AnnouncementCard. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Contract assumptions | Conduct: `by.role` is `teacher` or `office` (the parent reply needs it, #91); `grade`/`gradeBy` are `''` before the homeroom sets a grade; `term` is a server label ("1st term 2026–2027"); items newest first; 404 for an unknown `termId`. Announcements: attachments get an **optional `contentType`** (the spec gives `{fileId, name}` only; without it the viewer kind comes from the file extension, `kindForAttachment`); `audienceLabel` optional; `tag`, `badge`, `cta` nullable; `badge.tone` assumed = the StatusBadge tones (`success|warning|danger|info|neutral`); `cta.targetScreen` = a drawer key, unknown keys hide the button; students omit `studentId` (the server knows the class); pageSize ≤ 50 (§1.2). Confirm with the backend. |
| Conduct screen | HeroCard (eyebrow, grade, "Set by …") with StatTiles under it (the server summary, never counted on the phone; detentions count as warnings). Chips: All N · Positive · Concerns · **Warnings** (the prototype has no Warnings chip; the spec has warning + detention, both filed under Warnings). Notes are not tappable (no detail in the prototype). The footer names the homeroom teacher from `gradeBy`. Parent acknowledge/reply live on the card behind optional callbacks (C24/C25). |
| News screen | One infinite feed (`qk.announcements.list(scope)`, page 1-based, next page while loaded < `total`). Server text as-is (labels come from the CMS). School-wide posts show the cedar logo, staff posts initials (honorifics skipped). Highlighted = accent-soft fill + accent border. Attachments open in the Material viewer (`news.viewer` in the news stack, all the post's files, "Next attachment" walks them). |
| Mock | `seed/conduct.ts`: Omar's 4 prototype notes (2 positive, 2 concerns), Maya's warning + detention. `seed/announcements.ts`: the 4 prototype cards at times that read "20 min ago / Yesterday / 2 days ago / 3 days ago", attachments (PDF + PNG), CTAs (calendar, exam timetable), one EB6 A post, one scheduled teacher post (hidden from S/P), 18 older posts → 23 rows for Omar (2 pages). Attachment files: school posts open to everyone, class posts to the class. |
| Reviews (C19) | contract-checker: no blocking finding. Recorded: a teacher's default feed (no `mine`) also lists their own scheduled posts; `grade: ''` = not graded yet; 404 `NOT_FOUND` for an unknown term. design-auditor: no blocking finding. Fixed: a failed next page no longer shows Screen's banner and the footer error together; the footer uses `gradeBy` as-is (no name parsing) and is chosen by role (`conduct.footerParent`); the card header wraps at large font sizes; student FR uses "tu"; AR footer is gender-neutral. Left for later: an accent StatusBadge tone (the "School" tag uses info), a layout token for the cedar glyph in the avatar, moving `formatAgo` to `utils/dates`, the class in the conduct subtitle ("1st term · 2026–2027 · EB9 B"), the hero's star icon (HeroCard has no icon prop). |

**Why.** Records the contract assumptions (attachment kind, CTA keys, conduct grade/role) and the filter rule so C24 (parent conduct: acknowledge/reply, child news), C25 (reply), C36 (teacher news: Sent by me, New announcement; conduct notes) and C39 (push "new announcement") build on them.

## ADR-026: No API versioning; the gateway adds /api (2026-12-11)
**Decision.** The backend team confirmed the calls carry no version. The app calls `<gateway>/auth/login`; the gateway adds `/api` and forwards `/api/auth/login`. So `API_BASE_URL` is the gateway root (no `/api`, no `/v1`; default `http://localhost:5000`), and registry paths stay as they were (`/auth/login`, the spec path minus `/api/v1`). This overrides the spec's `/api/v1` base URL. Changed: `utils/env.ts` default, the Student `.env*` files, the Postman environments and `buildCollection.ts`, API-LAYER/ARCHITECTURE. The `spec-*.md` reference files keep the spec's wording; read `/api/v1/x` there as `/x`.

**Why.** Matches the real backend/gateway. Only the base URL had the prefix, so no endpoint, hook or screen changed. Gateway host/port to confirm when going live.

## ADR-027: Empty values are `null`, keys are never omitted (2026-12-11)
> **Replaced in part by ADR-047 (2026-12-18):** the real backend leaves many empty keys out. The `== null` checks stay; the response types and mocks change in C40.

**Decision.** The backend team confirmed that a value that isn't set is sent as `null` (no location → `"location": null`). The key is not left out. So every **response** field that can be empty, or that only some roles get, is typed `field: T | null`, not `field?: T`. **Request/query** types keep `?` because we build them. This replaces the earlier rule ("omitted, not null", API-LAYER §4) and overrides any earlier ADR that says a field is "omitted" for a role: read that as `null`.
| Where | Rule |
|---|---|
| `api/types/*` | Response interfaces: no `?`. Role-only keys are `T | null` too (`StudentHomeResponse`'s parent keys, `Profile.children`, `rank`/`classSize`, `acknowledged`…). |
| Hooks | `studentId` params accept `string | null | undefined` (the session's `studentId` is `null` for parents and teachers). Query values become `?? undefined`, so `null` is never sent as a query string. |
| Screens/components | Generic component props stay `?:`. Screens pass API values as `x ?? undefined`. Checks on API values use `== null` / `!= null` / `??`, never `=== undefined`. |
| Mocks | Handlers and seeds always send every key, with `null` when there's no value (no `...(x ? { k } : {})` spreads). Tests check `toHaveProperty('k', null)` / `toBeNull()`, not "key absent". |
| Open question | Empty lists: `[]` or `null`? We assume `[]` (types say `T[]`). Ask the backend team. Required fields the spec always fills (`room`, `location`) stay non-null. Widen one if the backend sends `null` for it. |

**Why.** This is how the real backend sends data. With `?` types, a `null` would get past TypeScript and break `!== undefined` checks at runtime (for example "Rank null of null", or `formatMark(null)`).

## ADR-028: Messaging assumptions and the chat hub (2026-12-11)
**Decision.** C20 builds §6f (#24–#27) and the SignalR hub with these assumptions, to confirm with the backend:
| Topic | Assumption |
|---|---|
| Extra fields | `with.subjectCode` and `canStart[].subjectCode` (colour the initials avatar; null for students/parents). `about.className` is `string \| null`; `about` and `last` are null when absent (ADR-027). |
| Error codes (ours) | 403 `NOT_A_TEACHER_OF_CLASS` (S/P to a non-class teacher), 403 `NOT_LINKED` (T to a student/parent outside their classes), 403 `NOT_A_PARTICIPANT`, 404 `NOT_FOUND` (unknown thread; the spec lists only 403), 400 `VALIDATION` (empty), 400 `MESSAGE_TOO_LONG` (> 2000 after trimming), 429 `RATE_LIMITED`. |
| Rate limit | 30 per minute per user, counting both #25 starts and #27 sends. After a 429 the composer is blocked for 60 s. |
| Cursor | `nextBefore` is the id of the oldest message in the page (opaque to the app). `after` returns every newer message with no limit and does not mark the thread read; only a first page (no cursor) does. |
| #25 retries | #25 has no Idempotency-Key in the spec. A retried first message can be stored twice if the first request reached the server. Ask the backend to accept a key on #25. |
| canStart | Students: their class teachers without a thread. Parents: the child's teachers. Teachers: empty (they start threads from a class roster, C29). Not paged. |
| Hub groups | The server adds a connection to the group of each of its user's threads on connect; the client invokes nothing. |
| Hub payloads | `ReceiveMessage {conversationId, message: ChatMessage}`, `ConversationRead {conversationId, userId, at}`, `BadgesChanged {}` (no payload: the app refetches /badges). The app works out `isMine` from `message.from.userId`, so one group broadcast is enough. |
| Read while open | A message that arrives in an open thread makes the screen refetch the thread, which marks it read (no separate "read" call in the spec). |
| Hybrid mode | The live hub is used only when every `messaging.*` registry entry is `live`; otherwise the mock hub. |
| Badges | In the mock, every role's `messages` badge is computed from the threads' unread counts, so reading a thread clears it. |

**Why.** The spec gives the endpoint shapes but not the hub contract, the error codes or the cursor format. Writing them down keeps the mock, the Postman collection and the backend aligned. The mock answers a student or parent with a teacher reply about 2 s after a send (API-LAYER §4), which exercises the hub path end to end.

## ADR-029: Profile, settings, help, student fees and the biometric lock (2026-12-12)
**Decision.** C21 builds #30, #32, #33, #34, #35, #36 and #37 for the student. Choices a later chat might question:
| Topic | Choice |
|---|---|
| Biometric unlock | Device-only switch "Fingerprint or face login" (the prototype says Face ID). With it on, a cold start with a saved session stops at auth state `locked` and shows `LockScreen` before any request; `unlock()` resumes the boot. `services/biometrics.ts` uses a separate keychain entry (`skl.<role>.unlock`, BIOMETRY_ANY) that holds no secret. It gates the UI: the refresh token's own entry is not re-encrypted. Turning it on needs a good scan. No re-lock on return from the background. Android accepts a scan made in the last 5 s. Signing out for any reason turns it off, so a phone whose biometrics were removed can't lock someone out twice. Detox launch arg `stubBiometrics: ok \| cancel`. |
| Profile | #33 is the detail route `settings.profile` (`PROFILE_ROUTE`); the Home identity card opens it. The Settings identity card opens Edit (#34): phone only, name and email read-only. `contacts[]` is assumed to be `{name, relationship, phone}` (the spec elides it). |
| Change password | Minimum 8 characters (the prototype says 6). Field errors go by status (400 = current password, 422 = policy) because the codes are ours. After the 204 every session is revoked: the app leaves without a logout call (`passwordChanged()`) and sign-in shows a notice. |
| Fees | Students: no Pay button, a callout instead. Invoices (unpaid) and Payment history (paid); a paid row opens the receipt sheet. The receipt link is fetched on tap. No "Reference" row: the fee item has no such field (ask the backend). |
| Help | Call and Email only: the prototype's "Message" goes to the Administration, which students can't message. The two mock FAQs that contradicted the spec (paying by OMT/Whish in the app, messaging the Administration) were reworded. |
| Saving switches | Two switches can be saving at once, so a response or a rollback touches only its own keys. The refetch is not awaited: offline it retries for seconds and kept the switch on the wrong value. |
| Reviews (C21) | contract-checker: no blocking finding. design-auditor: one, fixed (the lock screen didn't scroll at large font sizes). Left for later: the mock never answers 429 to change-password; "next" on the keyboard doesn't move between password fields; French `errors.*` uses "vous" while the student app uses "tu" (the user accepted it). |

**Why.** C24/C29 reuse Settings, Edit, Password and Help; C26 adds the checkout on top of InvoiceRow (`selected`/`onToggle`); C28 adds the parent half of the profile response.
**Ask the backend.** The `contacts[]` shape, a receipt reference, whether `phone` can be null, and whether `officeHours` is a list or one string.

## ADR-030: Cross-section links, large text and offline queries (2026-12-13)
**Decision.** Choices from the Student hardening (C22) that the Parent and Teacher apps inherit:
| Topic | Choice |
|---|---|
| Links with params | Each drawer key is its own native stack, so `navigate(key, params)` gives the params to the stack and not to its root screen. `openDrawerKey()` addresses `<key>.root` with `pop: true`. Screens clear the param after using it, so the same link works again. Choosing a key in the drawer never re-sends params. Tests must check that the item opened, not only the section. |
| Large text | `useLargeText()`: from 112% "text · value" rows stack; `HUGE_TEXT_SCALE` (140%) for tabs, tiles and date columns. Text stops growing at 200%. Jest starts at 100% (`setFontScale(2)` in a test). |
| Screen readers | While a sheet is open the screen behind it is hidden from TalkBack (`SheetBackground` in AppRoot). `SubjectAvatar` is decorative unless it gets a label. |
| Toast | `Screen` adds `useToastInset()` under the content and the footer; opening the drawer puts the toast away. |
| Offline | Queries and mutations use `networkMode: 'always'`: they fail at once as `offline` with Try again, instead of pausing without a message. Exception: marking a notification read waits for the network. |
| Paging that fails | `useLastShown()` keeps the last week, month or tab on screen with the error next to it. |

**Why.** The links bug passed every earlier test, since they only checked that the section opened. The rest keeps 200% text, TalkBack and offline behaviour the same in all three apps.

## ADR-031: The parent's active child (2026-12-14)
**Decision.** Choices from the parent foundation (C23) that C24–C28 build on:
| Topic | Choice |
|---|---|
| Source | `useActiveChild()` → `{ studentId, child, children, query, epoch, setActiveChild, openSwitcher }`. `ActiveChildProvider` fills it from `GET /me/children`; only a drawer created with `childSwitcher: true` mounts it, so Student and Teacher are unaffected. |
| Stored | The id is kept in `skl.user` (key `activeChild`), wiped on logout. It is used at once on a cold start, before the list answers. Nothing stored, or a child no longer linked: the `isPrimary` child, else the first. |
| Switching | `setActiveChild()` shows "Now viewing Maya", pops every open stack to its root and remounts the root screens (`epoch`), so filters and open sheets of the previous child are gone. Screens don't reset themselves. |
| `children` key | An action, not a route: the drawer row and the Home tile open the #39 sheet over the current section. Never `navigate('children')`. Opening it puts the toast away, which would cover the last child's card. |
| Parent Home | `ParentHomeScreen` is its own screen in shared, next to `StudentHomeScreen`: same endpoint, different layout. Greeting = `profile.displayName` ("Hello, Mr. Fadi Haddad"); the API has no short form for the prototype's "Mr. Haddad". |
| Fees banner | `feesSummary` of the active child, as the endpoint returns it. The prototype adds up all children. |

**Why.** Spec #39 wants a switch to reset child-specific screens. Doing it once in the drawer means no later screen can forget it.

## ADR-032: Shared screens in the parent app (2026-12-14)
**Decision.** Choices from C24 for every S/P screen:
| Topic | Choice |
|---|---|
| Which student | `useStudentScope()` → `{ studentId, fullName, firstName, className, childLine }`: the signed-in student, or the parent's active child. A shared screen never reads `user.studentId`. The header subtitle names the child (`withChildName()`). |
| No child yet | `createRoleDrawer({ withoutChild })` lists the keys that work without one (home, notifications, profile, settings, help). Every other key waits in `ChildGate` until `/me/children` has confirmed the active child (the stored id alone is not enough, since screens name the child): loading, error or "no linked children". |
| Calendar, news, messages | The parent sees the active child's, not all children together. A new chat carries that `studentId`. |
| Copy | Text that speaks to the student has a parent version: i18next `context: 'parent'` (`useCopyContext()`) → `key_parent`, else `key`. French text used by both roles avoids "tu" and "vous" ("Répéter le nouveau mot de passe") instead of having two versions. |
| Notification about another child | Marks it read, switches to that child, then opens the target. A child no longer linked: the "can't be opened" toast, never another child's data. |
| Message teacher | `openDrawerKey('messages', { teacherUserId })` opens the existing thread or a new one. |
| Parent badges (mock) | `agendaUnsigned`, `missingHomework`, `unackedReportCards`, `unackedConductNotes` and the Home agenda row are counted from the module data. Today's agenda page is not counted (spec `unsignedDates`), so Omar has 1 to sign, where the prototype says 2. |

**Why.** One source for the student means a new shared screen works for both roles without extra code, and a badge can't disagree with the list it opens.

## ADR-033: Parent signing and replies (2026-12-14)
**Decision.** Choices from C25 (#18, #20, #21, #23, #24, #26):
| Topic | Choice |
|---|---|
| Signature picture | `SignaturePad` (gesture-handler + react-native-svg, no new native library). The PNG is made when the form is sent (`ref.toFile()`, `services/signatureImage`), not after each stroke. The same drawing gives the same file, so a retry doesn't upload it again. White background in both modes. |
| Sign all | Covers the API's `unsignedDates` (past days) and shows from 2 days. Today is signed alone, from its page. Signing several days is all or nothing. |
| Excuse | Pick a reason chip, then "Send to school" (the prototype sends on the tap). At least one of reason, note or file. It can be sent again until the office has reviewed it. |
| Reply to a note | One neutral, editable draft. The prototype's second draft depends on the category label, which is the server's text. The reply goes into the chat with the teacher and acknowledges the note. It carries an `Idempotency-Key` (spec §1.2 "message sends"; row #91 doesn't list it). |
| Buttons on a conduct card | Small, half the row each (`Button size="S"`, 36 high with a 44 touch area), at the user's request. "Reply" shows only on a teacher's note (#91 refuses the office). |
| Our error codes | `ALREADY_SIGNED`, `ALREADY_ACKNOWLEDGED`, `NOTE_CLOSED` (409), `NOTHING_TO_SIGN` (422). The sheets go by the 409 status, so they also read right without a code: they close, say why and refresh. |
| After an action | `refreshAfterAction()` refetches the module, Home and the badges. |
| Plurals (found here, whole app) | Hermes has no `Intl.PluralRules`, so on devices i18next used "one / other" for every language and Arabic never got its dual, few and many forms. `i18n/pluralRules.ts` fills it in for EN/AR/FR; a Jest test compares it with Node's. |
| Seed | Maya has Thu 12 and Fri 13 Nov to sign (prototype: Fri only), so Sign all can be shown. |

**Confirm with the backend.** The codes above; all or nothing for several days; `Idempotency-Key` on #91; the extra fields in the screen examples (`attendanceRecordId` in #71, `acknowledged` in #91) that §6 doesn't have; whether #72 `remarks[].type` can be `warning` or `detention` (our type has `positive` and `concern`).

**Why.** Parents sign on a phone, often on a weak connection: a retry must never sign, upload or send twice, and when the other parent was faster the app must show what is really signed.

## ADR-034: Paying by card and permission slips (2026-12-14)
**Decision.** Choices from C26 (#30–#32, #42, #43):
| Topic | Choice |
|---|---|
| Where the code lives | Paying and slips are parent only: `SKL-Frontend-Parent/src/features/{checkout,parent-services}`. Shared keeps the endpoints, mocks, hooks, strings and the Fees screen, which takes the sheet as a prop (`<FeesScreen Checkout={CheckoutSheet} />`). Without it the screen is read only (students). |
| No drawn signature on a slip | The blueprint lists `SignaturePad` for #43, but the request (#97) has no field for it and the prototype has no pad. Name + consent tick. |
| Card gateway | `services/cardGateway.ts` is a stub (O-3). The card form is ours and marked as a test; outside mock mode there is no form. Number and CVC stay out of our API, the TanStack cache and autofill. The real SDK will probably bring its own form and 3-D Secure. |
| Never pay twice | `usePayFees` keeps the `Idempotency-Key` of a request until an answer settles it (paid, 402, already paid), also after leaving the screen (not after an app restart). After an unknown outcome (no answer, 5xx) the sheet says so and only the same request can be repeated; a different request for the same fee first checks whether it is paid. |
| Amount | The sheet shows the sum of the chosen rows; the receipt shows the server's amount. |
| Decline a slip | Asks first: an answer can't be changed (409). |
| Our error codes | `PAYMENT_DECLINED` (402), `ALREADY_PAID` (409), `SLIP_ALREADY_ANSWERED` (409), `SLIP_DEADLINE_PASSED` (422). The app goes by the status, so it also reads right without a code. |
| Mock data | Slip badge, Home slip row, Home fees banner and the calendar's fee dues are counted from the slips and fees. So Omar has 2 slips to sign, and 15 Dec shows on the calendar. |

**Confirm with the backend.** The codes; that a fee is locked while its payment is in progress (a retry with another card, or after an app restart); how a repeated key answers while the first request is still running; whether `pendingCount` leaves out slips past their deadline (our mock does); `signedAt`/`signedBy` on a declined slip; whether a signature image is wanted; no endpoint removes a saved card.

**Why.** A parent on a weak connection can't tell "failed" from "no answer". The app must not call the second one a failure, and must not charge again.

## ADR-035: Parent–teacher meetings and document requests (2026-12-14)
**Decision.** Choices from C27 (#44–#47):
| Topic | Choice |
|---|---|
| Where the code lives | As in ADR-034: the screens are in `SKL-Frontend-Parent/src/features/parent-services`; Shared keeps the endpoints, mocks, hooks, strings and `SlotGrid` (C25). |
| One booking per teacher and child | Both parents see it and can move or cancel it. A clash is any other meeting of the parent's children at that time; the server works it out. |
| Cancelling asks first | The prototype cancels at once, but another family can take the slot straight away. |
| A slot goes meanwhile (409) | The sheet stays open, says so and shows the fresh slots. |
| Booking closed | Only booked rows open, to cancel (allowed until the event starts, spec #100). |
| Our error codes | `BOOKING_CLOSED`, `MEETINGS_STARTED` (409), next to the spec's `SLOT_TAKEN_OR_CLASH`. A 409 without a code reads right for each action. |
| No double document request | #102 has no `Idempotency-Key`. After an unknown outcome the list is refetched and the sheet asks the parent to check it first. |
| Document names | The server's `titleEn` / `titleAr`. The spec has no French title, so French uses our i18n text until there is a `titleFr`; a type without `titleAr` uses our Arabic text in the Arabic app. |
| Official Arabic name | The school certificate shows its Arabic name next to the English or French one, as in the prototype (user's decision: it is a legal document). It follows the server: every type that has a `titleAr` shows it. |
| Keyboard over a sheet | Fixed for all sheets in `BottomSheet/useSheetKeyboard.ts`: with edge-to-edge the window no longer shrinks, and gorhom only follows its own text input. The content gets the covered height as extra space and the focused field is scrolled above the keyboard. |
| Fee | Shown per copy, as the server sends it. No total is worked out on the phone. |
| Mock data | Calendar `meetingBooked` rows and Home's meeting row are worked out from the bookings. |
| Arabic lines of joined parts | `isoParts(text, true)` starts the line with U+200F. Android takes the direction from the first strong letter outside the isolates and would otherwise lay the parts out left to right. |

**Confirm with the backend.** The fields of `myBookings[]` (we assume `bookingId`, `slotTime`, `teacherId`, `teacherName`); `meetingEvent: null` when nothing is planned; that both parents share a child's booking; our two codes; an optional `subjectCode` on teachers; `titleFr`; which types carry a `titleAr` (we expect the school certificate only); an `Idempotency-Key` on #102; a maximum length for `purpose` (we cap at 200).

**Why.** Slots are contested: the app must show the server's latest state and never claim a booking it can't confirm.

## ADR-036: Child profile, authorised pickups and Parent hardening (2026-12-15)
**Decision.** Choices from C28 (#40, #41, #103–#106, Parent design audit):
| Topic | Choice |
|---|---|
| Where the code lives | `SKL-Frontend-Parent/src/features/child-profile` (screen + sheet). Shared keeps the endpoints, mocks, hooks (`features/profile/api.ts`) and strings. |
| Remove asks first | The prototype removes a person at once. Removing someone from the pickup list is a safety change, so a native confirmation comes first (as ADR-017/035). |
| Relationship is required | The spec's #105 body has `relationship`; the prototype's "Family" default is dropped. |
| Phone | Typed freely ("+961 70 987 654") and sent as E.164 (`normalizePhone`). Shown grouped (`formatPhone`), isolated in Arabic. |
| 404 on remove | The person is already gone (the other guardian removed them): the list is refetched and it reads as done (spec #106). |
| Medical review | `medicalUpdateRequest` on #103 = the open request: `{requestId, status: submitted | inReview, requestedAt}`; null when none. While one is open the button is disabled and a line says when it was asked. |
| Our error codes | `MEDICAL_REVIEW_OPEN`, `PICKUP_DUPLICATE` (409). A 409 without a code reads as the one the action can meet (`profileErrorKey`). |
| Duplicate pickup | Same phone or same name (case ignored) for that child (mock rule). |
| Emergency contacts | The mock sends the guardian contacts; the spec lists `emergencyContacts[]` apart from `contacts[]`, so the backend may differ. |
| Parent sign-in copy | i18next `context: role` on the greeting, subtitle, email placeholder and the forgot-password text (parents don't have a school email). |
| Errors scenario on Parent | `/me/children` fails too, so a child section shows the ChildGate's ErrorState (`<drawerKey>.error`), not its own. |
| One remove per row | Each pickup row has its own #106 mutation (`RemovePickupButton`): two quick removals keep both rows busy and both toasts (code review). Toasts still replace each other, one at a time. |
| Add sheet and a child switch | The drawer already remounts the screen on a switch (`epoch`); the screen also closes the sheet and keys it by `studentId`, so a sheet can never add a person to the other child. |
| Sheet closed while sending | A 400 with field errors then shows a toast (`childProfile.form.notAdded`), since the fields can't be shown. |
| Detox on one emulator | `android.emu.running` attaches to a running emulator (`DETOX_EMU`, default `emulator-5554`) and never boots another (the user's request). It installs the staged APKs (`node scripts/detox-stage-apks.js` after `e2e:build`). `android.emu.debug` still boots one when none runs. |

**Confirm with the backend.** Our two codes; the `medicalUpdateRequest` shape and statuses; whether a closed request is still returned; `emergencyContacts` vs `contacts`; how duplicates are detected; max lengths (we cap name and relationship at 80); whether the #50 report-card detail can carry `acknowledgedBy`/`acknowledgedAt` (the #17 parent signature cell shows only the state for now).

**Open (product).** TalkBack users can't draw a signature, so they can't sign the agenda (#23), report card or slips. Options: accept the typed name as the signature when a screen reader is on, or keep it and send them to the office. The pad now reads as an image and the disabled Sign button says what is missing.

**Why.** The pickup list decides who may take a child out of school: the app shows only what the server confirmed and never removes someone by a stray tap.

## ADR-037: Teacher app foundation, home and classes (2026-12-16)
**Decision.** Choices from C29 (Teacher scaffold, #04 teacher, #48, #49, #107, #108):
| Topic | Choice |
|---|---|
| Scaffold | The Teacher app is a copy of the Parent app's tracked files (Parent was made from `init` + Part B in C23), renamed to `lb.edu.alarz.skl.teacher` / `SklTeacher` / "Al-Arz Teacher", with the same pinned dependencies (`npm ci`). This gives the same result as `init` + §B9 without downloading the template again. |
| Where the code lives | My classes and Class detail are teacher-only: `SKL-Frontend-Teacher/src/features/classes`. Shared keeps the endpoints, types, mocks, hooks (`features/teacherClasses`), strings, `CLASS_DETAIL_ROUTE` and `TeacherHomeScreen` (#04 is a shared screen). |
| Drawer | Keys follow the CMS teacher sidebar: Teaching, then Messages, School news and Notifications (the prototype's "Inbox & announcements" split), Calendar, Settings, Help. Keys whose card hasn't landed are placeholders. |
| Profile | Spec #33: "Teacher: profile card in Settings". No separate teacher profile screen. The Home identity card opens Settings, and the Settings card reads "Teacher · email" and opens Edit profile (#34). |
| Home identity line | #16 carries neither the subject nor the homeroom, so Home also reads #107 (`all`, the same cache as My classes): "Mathematics · Homeroom EB9 B". `isHomeroom` comes from the API, never inferred. |
| My classes card | The CHANGED #107 merges the gradebook list, so each card shows the class average with the API's mention and "N students · N assessments" (ProgressRow), the Homeroom tag, and Attendance / Gradebook buttons (shown only when the app has that drawer key). |
| Filters | Chips: Today · All classes · one per grade code in the full list. The server filters, and the previous list stays on screen while the next one loads. |
| Class actions | The prototype's 8 actions open their drawer key with `{ classId }`. An action whose module has no drawer key yet is hidden: roll call (C30) and Announce (C36). |
| Roster seed | `mocks/seed/rosters.ts`: roster-only rows padded to each class's `studentsCount`, alphabetical, roll number = position. They are not full students, so the S/P handlers don't see them. Omar keeps `stu-1041`. |
| `todayAttendance` | The day's status (gate check-in or first roll call), independent of whether this period's roll call is in (the spec example has `present` while `attendanceSubmitted: false`). Another date returns null. `excused` is included as in the attendance module. |
| Student sheet | Shows only #108 data (name, class, roll number, today). The prototype's guardian, term average and conduct cards need teacher endpoints from later cards (C33/C35). |

**Confirm with the backend.**
- The extra #108 fields (`subjectCode`, `isHomeroom`).
- Nullable `classAvg`/`mention` before the first published mark, and nullable `nextTime`/`nextPeriod`.
- `filter` = a grade code (400 otherwise).
- `CLASS_NOT_ASSIGNED` (403).
- What `todayAttendance` means, and its values.
- `termLabel` on #107 including the year ("1st term 2026-2027") while #16 sends "1st term".
- The inner shape of #16's `teacher` block (`{id, fullName, displayName}`): the table lists it, the example omits it.
- A `subjectCode` on #16 `todaysClasses[]` (the chip colour now comes from #107; never from the localised name).
- The 403 code for a non-teacher on #16/#107/#108 (we send `FORBIDDEN`; the spec gives none).
- `nextTime`/`nextPeriod` in the mock come from the seeded Monday slots (demo data, not day-aware).

**Why.** Teacher-only screens stay out of the shared package, and nothing the API decides (homeroom, mention) is worked out on the phone.

## ADR-038: Teacher roll call (2026-12-16)
**Decision.** Choices from C30 (#50 Roll call, §6l #69/#70):
| Topic | Choice |
|---|---|
| Statuses | The picker offers P / L / A / E (blueprint C26, prototype `e`). `RollCallStatus = present \| late \| absent \| excused`; GET returns `null` for a period not taken yet. The spec's GET enum has no `excused`. |
| Minutes late | Late opens a stepper (blueprint C26): 1–60, default 5, sent only with `late` (spec #70 body). The GET entries also carry `minutesLate` (optional, ours) so an update shows what was saved. |
| Date and period | Route params `{ classId, date?, period? }`. Without a period, the screen reads today's teacher timetable (#17) for this class's lessons: the latest one that has started, else the first. Two lessons today → a segmented control. No lesson → an empty state. |
| Future period | The PUT answers 422 `FUTURE_PERIOD` (our code). The screen sees it first from the lesson start: a warning callout gives the time, and the rows and the submit button are locked. The GET still answers (all null). |
| Already submitted | An info callout. The button reads "Update · notify parents" and stays disabled until something changes. Rows show "saved" (check) and "changed" (accent dot). |
| Submit | Every student must be marked; a caption counts those left. The PUT answers `{ saved, alertsSent }`, and `alertsSent` (ours, optional) is the number of parent alerts the server raised (students newly late or absent). The toast shows it; without it the toast reads "Attendance submitted". The phone never counts the alerts itself. After a save the screen goes back (to the class or today's list), where the prototype goes Home. "All present" marks everyone present (prototype `markAll('p')`). |
| Layout | The counts row and "All present" are stacked, where the prototype has one row: four chips plus the button don't fit one line at large text or in French. Today's classes pass the lesson time, so a class with two lessons opens the right one. |
| Navigation | `attendance` is a hidden drawer key (not in the CMS sidebar). Its root lists today's classes (#16, Taken / Not taken) for Home's tile. The prototype tile opens My classes; this list is one tap shorter. #50 is a detail route of both the `attendance` and `classes` stacks, so back returns to the class. |
| Pill colours | A selected pill is filled with the status `…On` shade and has `surface` text, ≥ 4.5:1 in both modes (the prototype's white on the plain tone is ~3:1, ADR-009). E is blue (info), as in AttendanceCounts, not the prototype's accent. |
| Mock | `db.rollCalls` (`classId\|date\|period`) starts empty. A save sets today's roster status (#108) and marks the Home slot done (#16). For a student who is a real seed student (Omar) and newly late or absent, it adds a parent pending alert (#68) and an `attendance` notification. |

**Confirm with the backend.**
- Whether a teacher may set `excused` (and does the GET return it?).
- `minutesLate` on GET entries; its bounds.
- `alertsSent` on the PUT response.
- The 422 code (`FUTURE_PERIOD`).
- Whether the parent alert fires again on an update (we alert only on a change to late/absent).
- How `alreadySubmitted` relates to #16 `attendanceSubmitted`.
- Whether a PUT may send a subset of the class (we always send everyone).
- A past date's period not on the class's timetable (no 4xx in the mock).

**Why.** The spec gives a GET and a PUT but no lifecycle. These rules keep the screen honest about what the server will accept, and keep parent alerts from being sent twice.

## ADR-039: Teacher gradebook and assessments (2026-12-16)
**Decision.** Choices from C31 (#51–#55, §6i #41–#48):
| Topic | Choice |
|---|---|
| Assumed fields | #43 also returns `classId, termId, type, maxScore, weightPct, source, publishedAt` (the spec's "…"): the header subtitle and the edit sheet need them. #41 `breakdown[]` lists every assessment of the term, drafts included, with `score: null` when not marked and `isAbsent`. Averages (`classAvg`, `avg`, `termAvg`) and their mentions are `null` before any mark (as ADR-023). `feedback` is nullable. |
| Scales | #41 `avg` and `termAvg` are out of 20 (the gradebook list, prototype "/20"). #43 `classAverage` and #46 `updatedAssessmentAvg` are raw points on the assessment's own scale (prototype detail "14.3 /20" for a /20 quiz, "27.4 /40" for a test). |
| Error codes (ours) | `TERM_LOCKED` (409, create/edit/delete/score), `DUPLICATE_TITLE` (409), `WEIGHT_OVER_100` (422), `MAX_BELOW_SCORE` (422), `NOT_A_DRAFT` (409, delete), `SCORE_OUT_OF_RANGE` (422), `CONCURRENT_EDIT` (409, the xmin check), `NO_SCORES` (422, publish), `REPORT_CARDS_FINALISED` (409, publish; named apart from the spec's `REPORT_CARD_LOCKED`, which is the 403 students get before release). Field codes land on their field in the sheet; a 409 refetches the gradebook. |
| Type | A chip choice of the spec enum (`quiz \| test \| homework \| project \| exam`), not the prototype's free-text field. The tile letter and colour follow the type (`assessmentTypeColors`, taken from the subject palette). |
| Score entry | Decimals are allowed ("17.5" or "12,5"; the spec example is 17.5, the prototype truncated). Empty = not marked. "Absent" is a switch, not "0 / absent": absent ≠ 0 and is left out of the average (spec rule). Quick chips: the maximum and 80 % of it (prototype). |
| Weights | The sheet checks the weight against what the term has left (100 − the other assessments, drafts included), before the server's 422. |
| Publish | A confirm first ("Students and parents will see them…"): publishing sends "Grades posted" pushes. The prototype doesn't ask. Unpublish doesn't ask. |
| Edit / delete | The spec has PATCH and DELETE; the prototype has neither. A pencil in the #54 header opens the #53 sheet in edit mode (only changed fields are sent); a draft has "Delete draft" with a confirm. An assessment made from an exam (`source: exam`) is read-only here. |
| Export | #48 returns a pre-signed CSV link; the app opens it outside (as receipts and report cards). |
| Navigation | The `gradebook` drawer root is the class picker (prototype `grades`). #51 and #54 are detail routes of both the `classes` and `gradebook` stacks, so back returns to where they were opened. My classes and Class detail open #51 in the classes stack. |
| Mock | `db.gradebooks` (class + subject + term). Every change writes through to `db.grades` for full seed students (Omar sees a teacher's published edit on #14/#15) and to `db.classStats` (#107/#108). The term lock (`terms.isLocked`) stands in for "report cards locked". `CONCURRENT_EDIT` only comes from the `errors` scenario. |

**Confirm with the backend.**
- The #43 extras, `breakdown[].isAbsent` and the drafts in `breakdown`.
- Which averages are raw and which are /20 (#41 `avg`, #43 `classAverage`, #46 `updatedAssessmentAvg`).
- All the error codes above; how "report cards locked" differs from the term lock.
- Whether a PATCH may move an assessment to another term (the mock moves it with its scores).
- Max lengths (we cap the title at 120 and feedback at 500) and an upper bound for `maxScore`.
- What a publish notifies (we count each student plus their guardians) and whether a score change on published work notifies again.

**Why.** The spec lists the endpoints and two rules (absent ≠ 0, weight ≤ 100 %) but no field set for #43 or error codes. These choices keep the teacher's view and the student's #14/#15 in step and stop the phone from guessing a scale.


## ADR-040: Teacher report-card checklist and bulletin editor (2026-12-17)
**Decision.** Choices from C32 (#56, #57; §6j #53–#55 and the teacher variants of #50/#51):
| Topic | Choice |
|---|---|
| Status | `draft → commented → submitted → approved` (spec workflow). A save moves draft ⇄ commented: commented = every comment the caller owes is written (subject comment; the homeroom teacher also the general comment). Submit locks the card; approval is the coordinator's (CMS), only seeded in the mock. |
| Teacher #50 | Same endpoint and snapshot as the student's, plus an optional `edit` block (status, `isHomeroom`, `editable`, own `subjectId`/`subjectName`/`subjectComment`, `homeroomComment`, `conduct`, `effort`, `approvedBy`, `commentsDueAt`). The spec lists these as top-level fields; we nest them so students and parents keep one `ReportCard` type. `subjectId` is the subject code in the mock (the spec example uses `sub-math`). |
| Conduct / effort | The prototype shows them read-only; spec #54 lets the homeroom teacher set them, so the editor has mention chips (`Mention` enum, ADR-023). A homeroom submit needs both. They are two dropdowns side by side (new shared `SelectField`: a field frame that opens a bottom-sheet list). |
| Who submits | Any teacher of the class submits their own subject comment (prototype: m9a/m10 need only Maths). The homeroom teacher must also have the general comment, conduct and effort. |
| Error codes (ours) | `NOT_HOMEROOM` (403 homeroom fields from a subject teacher), `COMMENT_REQUIRED` (422, with field errors `subjectComment`/`homeroomComment`/`conduct`/`effort`), `MARKS_NOT_PUBLISHED` (422), `ALREADY_SUBMITTED` (409, PATCH and POST). 400 `VALIDATION` for a comment over 500 characters or an unknown mention. |
| PDF | Teachers get a draft PDF (`DRAFT …` file name) until approved; opened outside the app like receipts. The prototype only shows a toast. |
| Quick comments | The four prototype sentences as wrapped chips under the box. A tap SETS the box to that sentence (the prototype's `rcAdd` appended; changed after the phone check, 2026-12-17); the chip whose sentence is in the box shows selected, and tapping it again empties the box. |
| Navigation | Like C31: the `reportCards` drawer root is the class picker; #56 and #57 are detail routes of both the `reportCards` and `classes` stacks. Class chips on #56 switch the class (prototype); there is no status filter (the prototype has none). |
| Mock | `db.teacherReportCards` (class + student, created on first use; EB9 B seeded with the prototype's statuses and comments). Marks come from `seedAverage`/`seedMark` so list, editor and rank agree; subject marks are derived from the average, not read from the gradebook. A `termId` other than the active term answers an empty checklist. `MARKS_NOT_PUBLISHED` uses the class's published count. |

**Confirm with the backend.**
- Whether #50 T returns `edit` nested or the spec's top-level fields; `subjects[].counted`; numeric attendance for teachers.
- Our four error codes and the 422 field-error keys; whether a subject teacher may submit or only the homeroom teacher.
- `MARKS_NOT_PUBLISHED` per subject (we check the class) and the 503 render timeout on the teacher PDF.
- Comment limit (we cap at 500), `termId` for another term, `subjectId` format.

**Why.** The spec gives the endpoints and the lifecycle but not the editor's field rules; these choices keep the editor, the checklist and the student's released card consistent and avoid guessing on the phone.


## ADR-041: Teacher homework review (2026-12-17)
**Decision.** Choices from C33 (#58–#61; §6h #31 T, #32, #33, #35–#38):
| Topic | Choice |
|---|---|
| #31 teacher variant | One path, two shapes, so the registry has a second entry `homework.teacherDetail` (`GET /homework/{homeworkId}`, no `studentId`) next to the S/P `homework.detail`. It returns `{id, classId, title, instructions, dueDate, dueAt, maxMark, totalStudents, submittedCount, lateCount, notSubmittedCount, markedCount, students[]}`; each student row adds `reminderSentAt`. Registered entries: 113. |
| Counts | `submittedCount` = handed in, marked ones included (#32 and #31). The list pill follows the prototype: past due → "{n} to review" (submitted − marked), else "{n} missing", else "Returned"; due today → "Due today"; later → "Open". |
| #35 | `{submissionId?, status, late, submittedAt, maxMark, mark, feedback, reminderSentAt, files[], history[]}`; a history entry is `{submissionId, submittedAt, archivedAt, reason, files[]}` (hand-ins sent back by #37, kept). |
| #36 / #37 | Review needs a hand-in (404 for an unknown submission) and a mark 0..max (decimals): `422 SCORE_OUT_OF_RANGE`; feedback ≤ 500. Redo needs a reason (422 field error), archives the hand-in and puts the student back to todo/missing with `redo.reason`; a second redo of the same submission is 404 (it is no longer active). |
| #38 | The prototype always reminds the student and the parent, so the screens send `notifyStudent` and `notifyParent` as `true` (no toggles). Omit `studentIds` = everyone pending; named students that are not pending are left out; none left → `409 NONE_PENDING`. The 429 limit is not mocked. |
| Prototype gaps filled from the spec | The prototype's sheet has no history and no "Ask to redo"; both come from #35/#37. The sheet lists every file (the prototype shows one) and opens them in the Material viewer (`<stack>.viewer`). |
| Navigation | Like C31/C32: the existing `homeworkReview` drawer key's root is the class picker; #58 and #60 are detail routes of the `homeworkReview` and `classes` stacks (`classes.homework`, `classes.homeworkDetail`). Class detail's "Homework" and "New homework" open #58 in the classes stack (the latter with `compose`). |
| Due date | A dropdown of the next 10 school days (Mon–Fri), the third chosen first (prototype). |
| Mock | `db.homework` is a mutable copy of the seed (create pushes to it); EB9 B's `hw-371` has the prototype's class-wide hand-ins (7 of 28, 4 marked, 2 late) for the roster students. A hand-in's files open for the teacher of that homework's class and subject. |
| Error codes (ours) | `NONE_PENDING` (409), `NOTHING_HANDED_IN` (409, not used by the mock yet: an unknown/inactive submission is 404), `SCORE_OUT_OF_RANGE` (422, shared with the gradebook). |

**Confirm with the backend.**
- The teacher variant of #31 (one path or a separate one), its field names, and `reminderSentAt` per student.
- `submittedCount` including marked work; `lateCount` on the list (#32 has none).
- Codes for a mark out of range, a redo without a hand-in, and a reminder with nobody pending (409); the 429 limit.
- A maximum length for feedback and for the redo reason (we cap at 500), the maximum mark (we cap at 100) and the title length (120).
- Whether the teacher can open a hand-in's files through `/files/{id}`.

**Why.** The spec gives the endpoints and one-line payloads but not the teacher's detail shape or error codes; these choices keep #58–#61 and the student's #12/#13 in step.


## ADR-042: Teacher class agenda and lesson log (2026-12-17)
**Decision.** Choices from C34 (#62–#66; §6m #74–#78):
| Topic | Choice |
|---|---|
| #74 shape | `{isHomeroom, days:[{date, status, entries[], homework[], notes[], remarks[], signatures?}]}`. Our additions to the spec shape: an entry also has `lessonId`, `teacher`, `mine`, `laterToday`, `subjectCode`; homework is `{homeworkId, title, due, givenOn, subject}`; a remark also has `studentName`. `isHomeroom` drives the signatures panel and "Remind" (never inferred on the phone). |
| Day dot | `status` stays `signed \| unsigned \| upcoming`. Homeroom: `signed` from 90% signed (prototype `agDot`). A subject teacher: `signed` = every own entry logged, `unsigned` = one ended without a log, `upcoming` = nothing yet. The legend text follows (Signed / Not signed yet, or Logged / Not logged). |
| Signatures | Only the homeroom teacher gets `signatures` ({signedCount, total, items[]}), and only for days that are not upcoming. #64 needs no request: the item carries the image file id, the time and the parent's note. |
| #75 | Only the note is sent here (`{date, text, notifyParents}`, 201). The parents' agenda reads notes from the same store, so a new note shows there at once. |
| #76 | Homeroom only (`403 NOT_HOMEROOM`), a past school day only (`422`), `409 NOTHING_TO_REMIND`, `429 TOO_MANY_REMINDERS` after 3 for the same day, else `202 {queuedCount}`. #64's "Remind this parent" sends `studentIds: [id]`. |
| #77 / #78 | A list item also carries `group`, `subject`, `subjectCode` (so a row needs no second request). `missingCount` counts ended lessons without a log in the range. Save is the upsert PUT; `422 VALIDATION` with `chapter` / `covered` field errors, `422 LESSON_NOT_FINISHED` (the slot is not the caller's lesson, or has not ended). The "term locked" 422 is not mocked. |
| #63 Add entry | Calls only the filled parts, in order: `lessonLog.save` (covered defaults to the topic, as the prototype), `homework.create` (due date from the next 10 school days, second chosen first; `maxMark` 10), `agenda.addNote`. A part that went through is not sent again on a retry. The prototype's student remark is a conduct note: it arrives with C36 (the conduct endpoints are still untyped). |
| #66 | "Also add to homework list" creates a homework due in 3 school days with the chapter as its instructions. If that step fails the lesson stays logged and a toast says so. Chips quick-fill the chapter from the class's chapters logged in the last two weeks (from #77, no extra request; the prototype's list was fixed demo data). |
| Not built | The signer's name on #64 (the prototype shows the guardian's name; `ClassSignatureItem` has no `signedBy`, so the sheet shows the student, day and time; to ask the backend). The prototype's "Message parent" button on #64: there is no endpoint to open a conversation with a parent (messaging has no create-conversation call in our registry). |
| Navigation | Like C31–C33: the `agenda` drawer key's root is the class picker; #62 is a detail route of the `agenda` and `classes` stacks (`agenda.class`, `classes.agenda`; Class detail gets an "Agenda" action). `lessonLog` is a single root screen over all the teacher's classes; `{ classId }` filters it, "All classes" clears the filter. |
| Mock | `db.agendaNotes` (seed + new notes), `db.lessonLog` (lessons the teacher saved), `db.agendaReminders`. A saved lesson shows as the topic in the student's and parent's agenda. Classes without seeded topics have their past lessons logged except about one in five, so the missing banner always has something. Roster-only students get a stable made-up signature (about 85% signed); Omar's are the real ones. |
| Error codes (ours) | `NOTHING_TO_REMIND` (409), `TOO_MANY_REMINDERS` (429), `NOT_HOMEROOM` (403), `LESSON_NOT_FINISHED` (422). |

**Confirm with the backend.**
- The teacher shape of #74 (our additions above), and whether `signatures` is only for the homeroom teacher.
- The error codes above, the reminder limit, and whether a reminder for today is refused or allowed.
- `lessonLog.list` extras (`group`, `subject`, `subjectCode`) and the range limit; what "reviewed" means (we show it as a tag).
- Whether saving a lesson for a slot the caller does not teach is `403` or `422`.

**Why.** The spec lists the endpoints with one-line payloads; these choices keep #62–#66 and the parents' agenda (#22–#24) in step.

---

## ADR-043: Teacher class materials (2026-12-17)
**Decision.** Choices from C35 (#27, #28, #67–#69; §6n #81–#85):
| Topic | Choice |
|---|---|
| #81 shape | `{items:[{id,title,kind,section,lessonId,date,period,fileId,url,hidden,seenCount,totalStudents}]}`. `date`/`period` come from the lesson (null for revision and textbooks). The mock lists only the teacher's own subject in the class. |
| #82 | JSON with a `fileId` (the file is uploaded first, purpose `material`, video up to 200 MB, slides as PDF) or a `url`. `date`/`period` are optional (lesson posts only). Response = the new item plus `notificationStatus` (`queued`/`none`, spec #67). 422 field errors: title, url, fileId, date. |
| #83 / #84 | PATCH any of `{title, section, hidden}`; moving to Revision drops the lesson. DELETE 204. A hidden or removed material leaves the student and parent lists, the "new" count and the file link (403). |
| #85 | Roster order; `firstSeenAt` ISO instant or null. Only student views count; a teacher preview sends no `materialId`, so nothing is recorded (spec #80). |
| Error codes (ours) | `CLASS_NOT_ASSIGNED` (403), 422 for form errors where the spec says 400. |
| Screens | `materials` drawer root = class picker; #27 is a detail route of the `materials` and `classes` stacks. The viewer is the shared one (preview subtitle). Seen-by opens from the row; the prototype's viewer footer button is not built. Periods P1–P7. |
| Sheets | Dropdowns inside a sheet work because `BottomSheet` pushes the second sheet (`stackBehavior="push"`). A sheet that may later get a footer must have one when it opens. |

**Confirm with the backend.** The #81 extras and subject filter, `notificationStatus`, the 400 vs 422 choice, `firstSeenAt` as an instant, the bell schedule behind P1–P7.

**Why.** The spec gives one-line payloads for #81–#85; these choices keep the teacher screens and the student feeds (#27) in step.

## ADR-044: Teacher conduct notes and announcements (2026-12-17)
**Decision.** Choices from C36 (#70, #71, #10 teacher, #11; §6o #88/#89, §6e #19/#20):
| Topic | Choice |
|---|---|
| #88 shape | `{term, summary:{positive,concern,warning}, items:[note + studentId, studentName, classId, className, acknowledged, replySent]}`. `classId` is optional (omitted = every class the teacher teaches or is homeroom of); 403 `CLASS_NOT_ASSIGNED` for another class. Visible: the caller's own notes plus every staff note about students of a class they are homeroom teacher of. The summary counts the whole list (the screen's header line); chips filter on the phone. |
| #89 | `{studentId, type, category, text, notifyParent}` → 201 with the new note (teacher item). `notifyParent` defaults to off for positive and on for the others (the sheet sets it on each type change, the teacher can flip it). Text 1–500 (our limit); 422 field errors (`studentId`, `type`, `category`, `text`); 403 `CLASS_NOT_ASSIGNED` for a student outside the teacher's classes. The note joins `db.conductNotes`, so student, parent, agenda and badges see it. |
| Categories | One flat list for every type (prototype `CD_CATS`): Participation, Homework, Behaviour, Punctuality, Uniform, Phone use. The phone shows translated labels but sends the English label, which the server stores and parents see as-is. |
| #20 | `{title ≤120, body ≤2000, audience:{classIds[], includeStudents, includeParents}, attachmentFileIds[] ≤5, scheduledAt?}` → 201 `{id, status, recipientCount, publishedAt}`. At least one class and one audience; 403 `CLASS_NOT_ASSIGNED` for a class the teacher does not teach; 422 for the rest, `scheduledAt` must be in the future (stays `scheduled`, `publishedAt` null). `recipientCount` = roster size × audiences. Files go up first (`announcement`, PDF/JPG/PNG). |
| Visibility | A class post reaches students only if `includeStudents`, parents only if `includeParents`; scheduled posts never reach them. "Sent by me" (`mine=true`) lists scheduled posts, tagged "Scheduled · goes out {day} at {time}". |
| Screens | `conduct` drawer root = #70 (class dropdown narrows by `classId`; chips All / Positive / Concerns / Warnings). #71 and #11 are sheets. The class-detail "Conduct note" and "Announce" tiles open them through route params `{classId, compose}`. #11 lives in Shared (`features/announcements/components`) because `SchoolNewsScreen` is shared; #71 is teacher-only (Teacher `features/conduct`). The #63 student remark (Positive/Concern) calls `conduct.create` and notifies when "Notify parents" is on or the tone is Concern. |

**Confirm with the backend.** The #88 envelope and extras, the #89 response (we return the created note in the #88 item shape), `CLASS_NOT_ASSIGNED`, the 500/120/2000 limits, 422 vs 400, `recipientCount` rules, whether a CMS list gives the conduct categories (and their languages), whether a homeroom teacher who does not teach the class may post to it, SMS on `notifyParent`.

**Why.** The spec gives one-line payloads for #88–#89 and #20; these choices keep the teacher screens and the student/parent views (#87, #19) in step.

## ADR-045: Teacher exams, invigilation, reports and support (2026-12-18)
**Decision.** Choices from C37 (#19/#72–#79, #38; §6k #56–#67, §6s #109/#110, §6t #112):
| Topic | Choice |
|---|---|
| Screens | `examTimetable` key = one screen with two tabs (#19 schedule, #72 My invigilation) on a single `Screen`; the empty states sit under the tabs. `exams` key = #75 list, details `exams.detail` (#77, a sheet in the prototype) and `exams.grading` (#78). `reports` key = #79. #73, #74, #76 and #38 are sheets. |
| Exams (#62–#65) | `TeacherExamSummary {id, className, title, type mcq\|essay\|mixed, questionCount, status draft\|published\|graded, date\|null}`; detail adds `classId, termId, gradingMode, files[], hasAnswerKey`. Create: title ≤ 120, 1–200 questions, always a draft, grading mode follows the type; optional PDF paper and answer key uploaded first (purposes `examPaper`, `answerKey`). Publish: 409 `NOT_DRAFT`, 422 `EXAM_INCOMPLETE` (no document, or no key unless essay). |
| Grading (#66/#67) | MCQ only (422 `NOT_MCQ`), published only (409 `NOT_PUBLISHED`). Students' answers have no data source (O-1): submissions are always `[]` and #78 shows "not ready" with a gradebook link. |
| Paper (#58) | `PaperStatus toUpload\|awaitingReview\|approved`; the author only (403 `CLASS_NOT_ASSIGNED`), 409 `ALREADY_SUBMITTED`, 422 when a file is missing. |
| Swap (#59–#61) | Candidates = every other teacher except the co-invigilator. `SwapRequest {id, replacementTeacherId, replacementName, reason ≤ 200, status, colleagueApproval, coordinatorApproval}`; 409 `SWAP_PENDING` for a second open request, 409 `SWAP_CLOSED` when editing a decided one; editing resets both approvals. Approvals happen in the CMS (not modelled). A clash with the colleague's own duty is not modelled. |
| Reports (#109/#110) | `{attendanceByClass[{classId, className, rate}], gradeDistribution[{label, count}] (16–20 … <10), studentPerformance[{studentId, fullName, average\|null, mention\|null, rank}]}`; built from the same deterministic averages as the report cards. `classId` omitted = every class taught. Export = `{url, expiresAt, name}`, opened outside the app. |
| Support (#112) | `{category account\|technical\|other, subject ≤ 120, text ≤ 2000}` → 201 `{id, status: open}`; our code `RATE_LIMITED` (429) after 3 requests an hour. The button shows only when #111 sends `supportCategories` (teachers). |
| Validation | 422 with field errors (as in C35/C36), where the spec's screen examples say 400 on #63 and #112. |

**Confirm with the backend.** All the shapes and codes above; `PublishExamResponse` / `AutoGradeResponse` are `{status}` only (the examples show `{id, status}` / `{examId, status, gradingMode}`); the report field names `rate` and `label` (the example shows `attendanceRate` and `range`); `ExamSubmission.status` values (O-1); which term is used when `termId` is omitted (we use the active term).

**Why.** The spec gives one-line payloads for these endpoints; these choices keep the teacher screens, the student exam timetable (#19) and the report cards in step, and leave O-1 visible instead of faking grading.

## ADR-046: Teacher hardening: `top` slot and teacher copy (2026-12-18)
**Decision.** (1) `Screen` has an optional `top` slot under the header and offline banner, above loading / error / empty / content. Controls that pick what the screen shows (Exam timetable tabs, Reports class chips, Conduct class select) go there, so a failed or empty query never traps the user. (2) `useCopyContext()` also returns `{ context: 'teacher' }` in the Teacher app: shared strings that speak to a student get `_teacher` variants (`auth.greeting/subtitle/emailPlaceholder/forgotBody`, `messaging.newMessageTitle/newMessageBody/noContacts/emptyBody/startCta`, `news.emptyBody`, `notifications.emptyBody`). (3) The hidden `attendance` key is not in the drawer, so Detox reaches roll call through its own flow only.

**Why.** The C38 audits found staff reading student wording and navigation controls disappearing in error states; both are cheap to fix once in Shared.

## ADR-047: `APIs_INFO/` is the source of truth for the API (2026-12-18)
**Decision.** The backend team delivered a reference of every implemented endpoint (`Frontend Repos/APIs_INFO/`, snapshot `4a52396`). The apps will run on it, so it wins over the Combined Specification for paths, payloads, rules and error codes. The spec still describes screens and behaviour the API docs do not cover.
- The differences, the card that fixes each one and the open questions are in `API-DRIFT.md`.
- Earlier ADRs stay valid for UI choices. Where they list "confirm with the backend" shapes or our own error codes, `API-DRIFT.md` now gives the answer.
- **Empty values:** many fields are left out when null, others are sent as `null`. Both must work: response types are `field?: T | null`, checks are `== null`, mocks leave empty keys out. This replaces ADR-027's "never omitted".
- The contract cards (C40–C44) come before any live testing, so going live is a switch plus small fixes.

**Why.** 113 endpoints were typed from one-line spec payloads. Comparing them now, module by module on mocks, is cheaper than finding the same differences on a live server.

## ADR-048: One Firebase project, three package names (2026-12-18)
**Decision.** Keep our app ids (`lb.edu.alarz.skl.student`, `.parent`, `.teacher`) and ask the backend team to add all three as Android apps in their Firebase project `apex-school-app`, then send the new `google-services.json`. We do not create our own project.

**Context.** The file we got (`google-services (3).json`, 2026-12-17) has one client, `com.al.arz.school`. The Google Services Gradle plugin needs a client that matches the app id, so no app can use it.

**Rejected.**
- *Use `com.al.arz.school` in our apps:* three apps with one id cannot be installed together or published separately (ADR-001).
- *Our own Firebase project:* the backend sends the pushes with its own service account, and tokens from another project would be refused.

**Done 2026-12-18:** the three ids were added; the file to use is `google-services (6).json`.

**Consequences.** A request of a few minutes for the project owner; the backend code does not change. The file stays gitignored. If the team insists on `com.al.arz.school` as a prefix (`com.al.arz.school.student`…), changing our ids is cheap now and impossible after the first store release, so settle it before C55.

## ADR-049: Endpoints the backend does not have (2026-12-18)
> **Changed by ADR-051 (same day):** no screens are composed from other endpoints.

**Decision.** 13 endpoints we use are not implemented (API-DRIFT §2). In live and hybrid builds the app must not call them and must not show mock data in their place. Each gets a plan: compose the screen from endpoints that exist (Homes, badges, class agenda, Help), or hide the feature (reports, support, agenda reminders, assessment edit/delete), or keep "not ready" (exam grading, O-1). The registry marks them as not available, so one change switches them on when they ship. Mock mode keeps everything for demos.

**Why.** The gateway already reserves these routes ("Planned"), so they may come. Release must not depend on it, and fake data on a real account is worse than a missing button.

## ADR-050: Scope at the end of the internship (2026-12-18, user)
**Decision.** The goal is to close every tracker task except iOS testing and the iOS build (P76, P79): there is no Mac or iOS device. The iOS halves of P01 and P64 are closed for Android, with a note. Code stays iOS-safe (ADR-005).

## ADR-051: 7 endpoints pending, 6 parked (2026-12-18, user)
> **Lifted 2026-12-20 (C56):** the 7 pending endpoints shipped and are switched on. The 6 parked stay off.

**Decision.** The backend will build 7 of the 13 missing endpoints later: student/parent Home, teacher Home, badges, class agenda, agenda reminders, assessment edit and delete. We skip them until they ship, then align and test them in C56. The other 6 (Help, support requests, teacher reports and export, exam auto-grade and submissions) are ignored, and only noted for a possible later version. All other work goes on without waiting.
- We build no replacements: ADR-049's idea of composing Home, badges, class agenda and Help from other endpoints is dropped.
- ADR-049's main rule stays: live builds never call a missing endpoint and never show mock data. C45 switches the 13 off; mock builds keep them.

**Why.** Replacement screens would be thrown away once the real endpoints arrive.

## ADR-052: `subjectId` is mocked on the teacher's classes (2026-12-18, user)
**Decision.** `POST /homework` needs a `subjectId` to tell apart two subjects the same teacher gives to one class. The backend sends teachers `classCourseId`, `subjectCode` and `subjectName`, but not `subjectId`. We add `subjectId` to our type and mock of `GET /teachers/me/classes` and build homework on it (C43). Live builds switch homework creation off while the field is missing. Test accounts are the mock demo logins until C47.

**Why.** It lets C43 finish now. If the backend puts the id somewhere else, only the hook that reads it changes. **Must be settled before C50**, because a made-up id would be refused by the real server.

## ADR-053: Push notifications (C39, 2026-12-18)
**Decision.**

| Topic | Choice |
|---|---|
| Local notifications | `react-native-notify-kit` 10.11.0, not `@notifee/react-native` (user). Notifee was archived in April 2026 and its README names this fork; same API. One maintainer, so only `services/notifications.ts` imports it |
| Firebase | `@react-native-firebase/app` + `messaging` 27.2.0, imported only by `services/push.ts`. Auto-init is off (`firebase.json`) |
| Token at login | Login sends the real token when Firebase answers within 3 s, else `null`. The docs suggest that the backend requires `pushToken` (API-DRIFT §7). Changed from the approved plan, which sent `null` every time |
| `DEVICE_FORBIDDEN` | At login and on `PUT /me/devices`: delete the token, get a new one, retry once (`features/push/deviceToken.ts`) |
| Sign-out, expiry | Deletes the token, the shown notifications and the reminders. If the deletion fails offline, the pref `pushTokenStale` makes the next start or sign-in retry it. A wrong-role sign-in also deletes the token |
| Payload | Not documented (Q5): `features/push/payload.ts` accepts several shapes. Unknown screen or unlinked child → Notifications |
| Accent colour | Hex from `roleThemes`, set by `registerPushBackground(role)`: notify-kit rejects `@color/…` names. The Jest mocks run the library's own validators, because a plain mock hid this |
| Reminders | Inexact alarms, so no exact-alarm permission. Exam: 18:00 the evening before, else an hour before. Report card: 08:00 on the release date. Scheduled by distance from `currentNow()`, because the mock clock is pinned |

**Why.** The payload and the token rule are both unconfirmed, so each lives in one small file that C51 can change.

## ADR-054: What we drop, and what we keep mocking (2026-12-18, user)
**Decision.** After the backend's answers (API-DRIFT §9), only the 7 endpoints of §2a are still expected from them. We stop asking for the rest, and everything runs on mock data until we connect it all.

| Item | Choice |
|---|---|
| Teacher review of absence excuses (P23) | **Dropped**, as the backend advised: only the school office reviews. Not built |
| Homework editing (part of P24) | **Dropped**: create, read and delete only. No "delete and create again" form |
| Profile photo, feature flags | **Dropped**: initials only; no flags |
| Card payment | **Later.** Keep the mock; no provider work until the school picks one |
| Delete a saved card, document download, old receipts | Keep in mock builds, hidden in live builds (no route) |
| `subjectId` on the teacher's classes | Keep mocking (ADR-052). Live homework creation stays off until the field exists |

**Why.** It keeps C40–C46 free of waiting. ADR-049's rule stays: live builds never show mock data.

## ADR-055: The backend code is here, read-only (2026-12-18, user)
**Decision.** `Frontend Repos/Apex-School-Backend/` is a clone of the backend's `dev` branch (`9227dac`). When `APIs_INFO/` is unclear or marked **verify**, the code decides.
- **C40–C46:** read it only, on mock data. `git pull` at the start of a card is fine.
- **Before C47:** pull, then run it locally with Docker Compose (Postgres + API + gateway). That gives us a gateway and test logins without waiting for a deployed server.
- We never edit, commit or push there. Its `.env` stays local.

**Why.** The code has the exact field names, null rules and error codes. Running it is only useful once the apps match the contract.

**Limits.** The signed release (C55) still needs a real HTTPS address. Pushes from the local server need the backend team's Firebase service key.

## ADR-056: Empty values are missing or `null`; the mock can omit them (C40, 2026-12-18)
**Decision.** Response types write `field?: T | null`; code checks `== null` (never `=== null`) on API data. `mockTransport` has an `omitNulls` option (off by default, because our suites assert the null shapes); `mocks/__tests__/omitNulls.test.ts` turns it on. A whole run with it on showed no crash in any screen test.
**Why.** The backend leaves many null fields out and sends others as `null` (ADR-047). Both must work.
**How to apply.** New response fields: `?: T | null`. A new screen test that cares about this: `configureMock({ omitNulls: true })`.

## ADR-057: `available: false` marks an endpoint the backend does not have (C40, 2026-12-18)
**Decision.** `def(...)({ ..., available: false })`. In live and hybrid builds `api.call` rejects with `AppError{code:'NOT_AVAILABLE'}` and sends nothing; mock builds still answer (ADR-049). Screens ask `useFeatureAvailable(entry)`. C40 adds only the flag; C45 switches the 13 entries off and fixes the screens.
**Also in C40.** `GET /cms/config` is normalised in `features/config/normalize.ts` (`id`/`order` or `key`/`sortOrder`; empty navigation falls back to the built-in menu of the role). Exam codes `NOT_DRAFT`, `SWAP_PENDING`, `SWAP_CLOSED` are not yet renamed to `EXAM_CONFLICT`: C44 does it with the swap rework. The backend sends no period times (only day start/end and breaks), so the timetable keeps its own P1–P7 labels.

## ADR-058: Subject chip codes come from a lookup, not from each list (C41, 2026-12-18)
**Decision.** The backend no longer sends `subjectCode` on homework, agenda, exams, materials, messaging or meetings, but still sends `code` on the timetable and grades. `utils/subjectCodes.ts` remembers name → code whenever `useTimetableWeek` or `useStudentGrades` loads, and every chip calls `subjectCodeFor(name, sent?)`: the code the server sent, else the remembered one, else the name's initials.
**Why.** One place, no extra request, and a chip never breaks when a list omits the code.
**Limits.** The lookup is filled by the timetable and grades screens (Home loads the timetable), so a chip can show initials until one of them has loaded. Agenda homework rows have no subject now, so they show a book icon instead of a chip. A mention arrives as a label ("Very good"): `parseMention` in the grades and report-card hooks turns it into the enum; report-card `conduct`/`effort` are free text shown as sent. A rank-less excuse status is `approved` (final) or `rejected` (can be sent again).

## ADR-059: Fees, cards, slips, meetings and documents on the backend's shapes (C42, 2026-12-18)
**Decision.** A fee shows `remainingAmountUsd` (a part-paid fee is still "to pay" for the rest); a payment settles the remaining amount. Status words are the server's (`unpaid`, `partial`, `overdue`, `paid`), and `isOverdue` adds the badge. History rows are not buttons: the backend sends no receipt id, date or method, so `ReceiptSheet` is gone and a receipt opens only right after paying, from the payment answer (ADR-054). Saving a card sends `cardholderName` and `setAsDefault`; the form refuses brands other than Visa and Mastercard before the gateway, and the server's `UNSUPPORTED_CARD_BRAND` / `CARD_ALREADY_SAVED` are shown too. Document types are the backend's short names (`cert`, `transcript`, `embassy`, `transfer`) and their names come as server labels (`label`, `typeLabel`): the official-Arabic-name line and `documentTitle.ts` are removed. A request has a delivery method (pickup, pdf, both; default both). Meetings carry `mode` and a booking window; the booking sheet sends them back. `fees.cards`, `fees.deleteCard` and `documentRequests.download` are `available: false` (direct API only): mock builds answer, live builds show no card removal and no download button.
**Mock.** Maya's art fee is past its date on the mock clock (overdue); Omar's bus fee is 120 of 440 paid (part paid, 320 due, so the totals 1,770 and 1,160 stay). The payment handler refuses a key reused for another request (`IDEMPOTENCY_KEY_REUSED`). Empty values are left out, as the backend does.
**Not done.** `PAYMENT_IN_PROGRESS` is a code and a message only (the mock never answers it). No screen to remove a saved card (the hook `useDeleteCard` exists). The emergency phone and parent note of a slip signature are in the request type, not in the form. The meeting booking sheet sends no `mode`/`parentNote` yet (the type allows both, the mock checks them). Review the AR/FR wording of `documents.delivery.*`, `documents.estimated_*`, `fees.partial/overdue/partOf`, `fees.card.card*` and the 7 new `errors.*`.

## ADR-060: Teacher modules on the backend's shapes: courses, tokens, CSV, one-call agenda (C43, 2026-12-19)
**Decision.** A teacher's unit is the **course** (class + subject): `classCourseId` is the row key, the picker key and the test id (`cc-<classId>-<code>`); `classId` stays in the path where the backend keeps it, and `classCourseId` goes in the query or body only where the backend asks (class detail, gradebook, create assessment, agenda note, exams). Lists that offer classes use one entry per course (or de-duplicate by class), so a two-subject class (S1 B: Maths and Physics) never repeats a React key. `subjectId` is mocked as `subj-<code>` (ADR-052); creating homework is switched off in live builds when it is missing.
**Gradebook.** Scores carry an `editToken`; a stale one is 409 `SCORE_CONFLICT` (the sheet closes and the list refetches). Export returns the CSV text (a `text` endpoint flag) and the phone saves it to the cache and opens it.
**Report cards.** Teacher fields are flat. A teacher with two subjects in a class writes one comment per subject (one PATCH each); submit needs all of them.
**Agenda.** `agenda.createEntry` carries lesson, homework, parent note and remark in one idempotent call, validated before anything is written. A note for ONE student stays on `agenda.addNote` with `studentId`. The lesson log row has no group or subject: screens look them up from the classes list.
**Lists after creates.** Create endpoints return slim `{id, …}` bodies (conduct, materials, agenda); the list is refetched.
**Mock.** Ms. Khoury also teaches Physics in S1 B. Codes renamed to the backend's: `ASSESSMENT_TITLE_EXISTS`, `ASSESSMENT_WEIGHT_BUDGET_EXCEEDED`, `SCORE_CONFLICT`, `REPORT_CARD_LOCKED`, `REPORT_CARD_INCOMPLETE`; new `ASSESSMENT_ACTIVE_TERM_REQUIRED`, `HOMEWORK_HAS_SUBMISSIONS`, `ATTENDANCE_NON_SCHOOL_DAY`, `ATTENDANCE_ROSTER_MISMATCH`.
**Not done.** The conduct list shows the class only when one is filtered (the backend row has none). Exams: the create sheet picks a course but still posts `classId` (C44).

## ADR-061: Exam swaps are duty for duty and the colleague answers in the app (C44, 2026-12-19)
Context: the backend's swap is an exchange of two duties (`replacementDutyId`, picked from `swap-candidates[].duties`), the requested colleague decides first (`colleague-decision {approved, revision}`), then the CMS coordinator. It supersedes ADR-045's "both approve in the CMS".
Decision: `invigilation.requestSwap/updateSwap` send `{replacementTeacherId, replacementDutyId, reason ≤ 1000}`; new entries `mySwaps`, `swapDetail`, `decideSwap`, `cancelSwap`, all `live: false`. The teacher exam timetable gets a third tab "Swaps" (Incoming | Outgoing cards: accept, refuse, edit, cancel) and a duty that is the target of someone's request cannot start a swap of its own. Stale, closed or not-yours answers are `EXAM_CONFLICT` (409) / `EXAM_FORBIDDEN` (403), the old `SWAP_PENDING`, `SWAP_CLOSED`, `NOT_DRAFT` are gone (API-DRIFT §6).
Consequences: swap responses carry ids and both duties, **no names**: the cards show the duties, not the colleague (ask the backend, API-DRIFT Q). Paper status wire values are `pending | awaitingReview | approved | rejected` (the backend renames stored `uploaded`), with `rejectionReason`. Exam detail has `reviewedAt`, `reviewApproved`, `rejectionReason` and `files[]` of ids only, so a draft is complete with two files (paper + key) and publishing needs both for every type; a draft is edited with `PUT /exams/{id}` (term and course fixed).

## ADR-062: How the 13 missing endpoints are switched off (C45, 2026-12-19)
**Decision.** One flag does it: `available: false` on the registry entry (C40). Live and hybrid builds never call such an entry and its query hook is `enabled` only when available. The screens then follow API-DRIFT §2: the Homes show the CMS tiles and a "not available yet" note (`HomeUnavailable`, `NotAvailableState`, `states.notAvailable.*`); Help and Reports drop out of the drawer through `knownKeys` (`navigation/unavailableKeys.ts`), so tiles, Settings, the Help button and notification targets skip them with no per-screen code; the teacher's class agenda shows the note but keeps Add entry; assessment edit and delete share one sheet, so the pencil is hidden; the exam detail has no Grade button; the attendance picker (built on teacher Home) shows the note.
**Why.** Gating `knownKeys` is the one place every link already checks, so no button leads nowhere. Mock builds keep every feature, so demos and Detox are unchanged. When an endpoint ships (C56), removing its `available: false` brings the feature back.
**Open.** A deep link to `help` can still open the registered Help screen. No render tests for the live look yet (C47–C50).

## ADR-063: Tracker gaps: lesson detail on the materials stack, CMS accent override, splash (C46, 2026-12-19)
**P34.** No new drawer key. The student's "By lesson" tab of Materials already is the lessons list, so a lesson card header opens a detail route `materials.lesson` (student stack only; `LessonGroupCard` has `onOpen`, the Parent/Teacher stacks have no such route and the cards stay plain there). The detail composes materials (from the card, passed as a param), the timetable slot (time, room, teacher) and the agenda day (topic, homework given and due). No new endpoint.
**P65.** `news.detail` on the `news` stack of all three apps; a card tap passes the post, a notification target with `announcementId` or `id` passes the id and the screen looks it up in the feed, loading more pages until found, else a "not available" state.
**P63.** Notification filters are client-side over the loaded pages, in 4 groups (Academics, School, Messages, Fees and meetings) plus All and Unread; a group chip shows only when it has an item.
**P16.** The CMS holds a colour for each role: every app asks `GET /cms/config?role=<its role>` and `theme.accentColor` of that answer replaces the app's accent after sign-in (`theme/accentOverride.ts`, `CmsThemeSync` in `AppRoot`). The apps keep different colours (ADR-001): with no value for a role, that app keeps its own (student teal, parent coral, teacher indigo). Only `#RRGGBB` is accepted, else the role colours stay; `accentToken` is ignored. Text on the accent is white when that reads at 3:1 (the bar the role accents meet), else near-black; dark mode lifts the accent. The mock sends each role's own accent. **For C47:** the CMS editors must set a different `accentColor` per role, or leave it empty; the same value for all three would colour the apps alike.
**P09.** Native Android 12 splash through `androidx.core:core-splashscreen` (accent background `splash_background`, cedar vector), `installSplashScreen()` in `MainActivity`. The JS `Splash` in `RootNavigator` uses the same colour and mark and stays up until the session check ends, so there is no native bridge. Light and dark share the accent fill (ADR-018), so no `values-night`.
**P14.** No code: `ChildCard`, the home hero and the child profile already colour a child's avatar from `avatarColor`; everything else uses the accent. No photo (ADR-054).
**Not done.** Language names, school name from the CMS in the drawer header (labels already come from the CMS); Detox only for the Student app.

## ADR-064: Hybrid builds: the mock answers a backend token as the demo user; reset by code (C47, 2026-12-19)
**Problem.** In `hybrid` the app signs in on the real backend, but modules still mocked called the mock transport with the backend's access token, which the mock didn't know: 401, refresh, 401, "session ended".
**Decision.** `callerOf` (`mocks/auth.ts`) answers as the demo user of the app's role (`APP_ROLE`, `DEMO_LOGINS`) when `API_MODE=hybrid` and the token is not a `mock-at.` one. Mock mode is unchanged. This is temporary: each of C48–C51 turns a module live, and the fallback goes when the last one does.
**Side effects.** Mocked screens keep our seed ids, so they may answer 403 for the real student id in hybrid builds until their module is live.
**Reset.** The backend email holds a token and no link, and no email is sent yet. The sent confirmation gets "I have a code": the reset form then asks for the code next to the new password. The deep link still works.
**Errors.** The backend's wrong current password is `INVALID_CURRENT_PASSWORD` (we had `WRONG_PASSWORD`, renamed). Backend wins (ADR-047).
**Env.** `API_BASE_URL=http://localhost:5000` for emulator and phone, with `adb reverse tcp:5000 tcp:5000`. Debug builds allow cleartext (RN Gradle plugin), release does not.

## ADR-065: Backend wire shapes are adapted in the feature `api.ts`; the screens keep our types (C48, 2026-12-19)
**Problem.** The real backend differs from our mock shapes in small ways: calendar `type` names, revision `groups` with `items: null`, `notRecorded` attendance days, missing `lessonId`/`period`, null profile fields.
**Decision.** Where the wire shape differs, the feature's `api.ts` maps it (`normalizeCalendarRange`, `flattenRevision`) or the type becomes optional/nullable and the screen copes (`recordedDays`, `lessonKey`, `contacts ?? []`). Wire-only types sit next to ours (`CalendarWireRange`) so Parent and Teacher keep their strict types. Backend wins (ADR-047); each case is in API-DRIFT §9.
**Hub.** `react-native-url-polyfill` is imported first in `api/signalr.ts` (SignalR sets `url.pathname`, which React Native's `URL` forbids). Realtime itself is C51.
**Seed.** For full tests we add rows to the local backend's data (report card snapshot, files, exam session, textbook), never its code or config.

## ADR-066: A hybrid Detox flow for live checks; once-only actions are checked once (C49, 2026-12-19)
**Problem.** The Detox flows run on the in-process mock. Live checks need the hybrid build, a real account and a backend whose state changes (a slip can be answered once, a report card signed once).
**Decision.** `.detoxrc.js` has a hybrid app/config (`npm.cmd run e2e:build:live`, `npm.cmd run e2e:live`), which bakes in `.env.hybrid`. `e2e/live.e2e.ts` holds only actions that undo themselves (book/move/cancel a meeting, a document request, add/remove a pickup, read slips and fees). The password comes from `SKL_LIVE_PASSWORD`, never from the repo. Once-only actions are walked once in a throw-away file and recorded in PROGRESS. The hybrid build overwrites the staged mock APKs: `e2e:build` again before the next mock run.
**Also decided.** (1) A bare `CONFLICT` 409 reads as the one conflict a pickup or medical request can meet. (2) Document request status is the backend's five values. (3) A lower-case backend category is shown capitalised (`categoryLabel`); other labels stay as the server sends them.


## ADR-060: Join each open thread; push routes depend on the role (C51, 2026-12-20)
The backend sends `ReceiveMessage` to the conversation group only, so `ChatScreen` calls `JoinConversation`/`LeaveConversation` (live hub keeps the set and rejoins after a reconnect; the mock hub ignores them). The app resumes the hub and refetches messaging, badges and notifications when it returns to the foreground. `routeForTarget(target, role)` maps the backend's `screen` names per role: Teacher `homework` → `homeworkReview`, `grades` → `gradebook`, `exams` → `exams`; every other name goes through one shared map. A bad upload is read from the 400 `detail` text, because the backend sends no code. `GET /conversations/{id}/messages` pages arrive newest first, so `useMessages` sorts each page oldest first before it is cached.

## ADR-067: Class agenda is cached as the backend sends it and converted for the screens; reminders follow the live rules (C56, 2026-12-20)
**Context.** The live `GET /classes/{id}/agenda` has another shape than the one C34 built (Monday to Sunday, `lessons`, `notes[]` with bodies, `signatures.students`, no status, bell times, "mine" or subject code). The reminders endpoint answers 200 `{queuedCount}` with no 409, 429 or past-day rule.
**Decision.** (1) Follows ADR-065: `useClassAgenda` caches the wire shape (`ClassAgendaWeekWire`) and converts it with `toClassAgendaWeek` (`features/agenda/classAgendaWire.ts`, in `select`), so the Teacher screens keep `ClassAgendaWeek`. The mock sends the wire shape too, so one path runs in mock and live. (2) "Mine" = the lesson's subject name is one of the caller's subjects in that class; the dot status is derived; a lesson of today that is not logged reads "Later today" (no bell times; the lesson log shows the missed ones). Saturday and Sunday are dropped. (3) Reminders: the mock and the screens follow the backend: `queuedCount` 0 shows "Every parent has signed"; non-homeroom is 403 `CLASS_NOT_ASSIGNED`. (4) `POST /homework` (backend 9a58525) takes `classCourseId`; our mock decodes it as `cc-<classId>-<subjectCode>`.
**Consequences.** A real "not logged" for today's earlier periods only appears in the lesson log. If the backend adds bell times or a status, only the converter changes. `NOTHING_TO_REMIND`, `TOO_MANY_REMINDERS` stay in `errors.ts` (harmless, unused by the mock).

## ADR-068: Live builds call `<render>/api` for REST; the chat hub is built from the host root (Release Step 5, 2026-12-20)
**Context.** The deployed backend is the API (`/api/...`), not the gateway. Our registry paths have no `/api` (ADR-026). SignalR is at `/hubs/chat` with no `/api` (negotiate: `/hubs/chat` 200, `/api/hubs/chat` 404).
**Decision.** `API_BASE_URL` in `.env.live` is `https://apex-school-backend.onrender.com/api`. `chatHubUrl()` (`shared/src/api/signalr.ts`) strips a trailing `/api` before adding `/hubs/chat`. A gateway base (no `/api`) is unchanged.
**Consequences.** REST and chat work with one env value. If the real gateway URL is used later, no change is needed.

## ADR-069: Backend status/mention labels are normalised in the hooks; a released card is shown as approved and locked (Release Step 7, 2026-12-21)
**Context.** Live, the teacher report-card rows and card detail carry `status: "released"` (not in our `ReportCardStatus`), which crashed `StatusBadge`. Gradebook, My classes and class report-card rows carry `mention` as a label ("Very good"), shown as `common.mention.Very good`. The backend still lists `editableSubjectIds` on a released card, so the editor stayed open and Save/Submit answered 409.
**Decision.** `foldReleased()` (`features/reportCards/api.ts`) maps `released` to `approved` in `useClassReportCards` (`select`) and `useReportCard`. `parseMention` is applied in `useClassGradebook`, `useTeacherClasses` and `useClassReportCards`, as the grades hooks already do (C41). `BulletinEditorScreen` is locked when the card is `submitted` or `approved`, whatever `editableSubjectIds` says. The Teacher Timetable key and testID include the class name (two classes can share a period; student and parent testIDs are unchanged).
**Consequences.** New backend statuses we do not map would still reach `STATUS_TONE`: add them to `foldReleased` or the map. Assessment edit/delete needs a class with no released cards: the test class `EB7 Z (Test)` was created on Render for that.

## ADR-070: The apps apply what the CMS saves: texts, menus, colours, school name, help (2026-12-21)
**Problem.** Nothing saved in the CMS reached the phones. The CMS saves `labels.screens.<screen>.<key>`, `theme.accent`, `sidebar.visibility`, `school` and `help.faqs`; the apps only read `theme.accentColor` and full `sidebar`/`quickAccess` lists.
**Decision.**
- **Texts.** `features/config/labelMap.ts` joins each CMS label to i18n paths. `navigation/CmsSync.tsx` (was `CmsThemeSync`) lays them over the bundled texts (`i18n/cmsOverlay.ts`), so screens keep calling `t()`. A removed label, another language or a sign-out gives our own text back.
- **Demo labels are not applied.** The CMS saves the whole screen with every edit, samples included ("Week of 16 Nov", "2 unread", "Omar Haddad · EB9 B"). Those keys have no target. Also without one: labels of things our screens don't have (e.g. `timetable.lunch`, `fees` card number), and counted texts (`exam-timetable.days`).
- **Menus.** A screen's title names its drawer row; the `drawer` screen names the group headings; Home `<x>Label`, `visible_<x>`, `order_<x>` drive the tiles, and a visible shortcut we had no tile for (School news) is added.
- **Drawer visibility.** The backend answers `sidebar: []` when the CMS saves an object (`GetArray`). `SKL-Admin` (`LabelsMenusShortcuts`) now repeats the map in the `ui` key, which is passed on: the apps read `ui.drawerVisibility["drawer.<screen>"]`. Checked on Render.
- **Colours.** `theme.accentColor ?? theme.accent ?? school.accentColor`. `background`, `surface` and `text` apply together, light mode only, and only when text stays readable on them. Supersedes ADR-063's "only `accentColor`".
- **School name.** `school.schoolName` on the sign-in screen (also from `/cms/config/public`) and in the drawer header. Arabic needs `school.nameAr`, which the CMS can't edit yet.
- **Help.** Live builds show Help & support from `school` + `help.faqs` (no `GET /help` needed), so the drawer row is back. Amends ADR-062.
- **When.** Config is stale after 5 minutes (was 1 h) and asked again when the app comes back to the front, or by pulling Home down. Sign-in texts are kept in `skl.prefs`, as `/cms/config` needs a session.
**Not done.** `logoUrl` and the tagline (no place in the apps yet). A new CMS label needs a row in `labelMap.ts`.

## ADR-071: Card payment goes through the backend's sandbox gateway (2026-12-21)
**Context.** The backend's default payment provider is `SandboxPaymentGateway` (Render runs it): it accepts test tokens, reads the brand and last 4 digits from them and moves no money. Card payment was our last mocked endpoint (ADR-054).
**Decision.** `fees.pay` is live. With `PAYMENT_GATEWAY=sandbox` (Parent `.env.live`, `.env.hybrid`) `services/cardGateway.ts` makes sandbox tokens: `tok_<brand>_<last4>`; test cards `4000 0000 0000 0002` → `tok_decline_…` (402 when paying), `…3220` → `tok_3ds_fail_…` (402), `…0119` → `tok_unavailable_…` (503). The card number and CVC never leave the phone, only the brand and last 4. Without the flag a live build has no card form, as before. Mock builds keep `tok_mock_…`. Amends ADR-034/054.
**Blocker (backend, reported).** Every payment answers 409 `PAYMENT_IN_PROGRESS`, even with a new Idempotency-Key: `EfPaymentIdempotencyStore` writes `state = 'in_progress'` / `'failed'`, but the table's check constraint `ck_idempotency_records_state` allows only `processing`, `completed`, `failed_terminal`, so the insert fails and the store reads that as a race. Checked on Render 2026-12-21. The app shows "This payment is still being processed". Saving a card works. No frontend workaround: the fix is the backend's (the store's state names or the constraint).
