# Architecture: SKL mobile frontend

> Read the section your task touches. The decisions behind this design are in `DECISIONS.md`.

## 1. Product shape
- Three React Native CLI apps: **Student**, **Parent** and **Teacher**. They share one backend (behind a gateway; the apps call `/auth/login`, the gateway adds `/api`, no versioning, ADR-026; ASP.NET Core + PostgreSQL, DDD).
- The specs describe *one* app with three role navigators. We ship **three apps, one role each** (ADR-001):
  - Each app's login accepts only users whose `roles[]` contains the app's role. Anyone else gets a friendly error.
  - Screen #03 "Switch workspace" is dropped. There is no in-app role switching.
- About 70% of the code (theme, i18n, API, mocks, auth, components and the screens used by 2+ roles) is in **SKL-Frontend-Shared**.

## 2. Repos and shared-code wiring (ADR-002)
```
Frontend Repos/
├─ SKL-Frontend-Shared/          canonical clone. All shared edits + docs
├─ SKL-Frontend-Student/
│   ├─ shared/                   git submodule → SKL-Frontend-Shared (pinned commit)
│   ├─ shared-path.js            resolves the shared root (link mode vs submodule)
│   ├─ metro.config.js  babel.config.js  tsconfig.json  jest.config.js
│   └─ src/ e2e/ android/ ios/
├─ SKL-Frontend-Parent/   (same)
└─ SKL-Frontend-Teacher/  (same)
```
**Local link mode.** `shared-path.js` returns `path.resolve(__dirname, '../SKL-Frontend-Shared')` when that folder exists. Otherwise it returns `./shared`, which is what a fresh clone or CI gets. Every tool uses the result:

| Tool | Wiring |
|---|---|
| Metro | `watchFolders: [sharedRoot]`; `resolver.nodeModulesPaths: [<app>/node_modules]`; `extraNodeModules` for react / react-native. This guarantees ONE copy of React. |
| Babel | `module-resolver` alias `@skl/shared` → `sharedRoot/src` |
| TypeScript | `paths: { "@skl/shared/*": ["../SKL-Frontend-Shared/src/*", "./shared/src/*"] }` (the first one found wins) |
| Jest | `moduleNameMapper` from `shared-path.js`; `roots` include `sharedRoot/src` so shared tests run in the app |
| ESLint | lints `src/` and `sharedRoot/src` |

**Syncing.** `npm run shared:sync` runs `scripts/shared-sync.js` in the app. It:
1. checks that the shared repo is clean and pushed,
2. runs `git submodule update --remote shared`,
3. stages the pointer bump.

`/end-task` warns when `shared/` is behind the canonical clone.

**Shared has no node_modules.** Its `package.json` only declares `peerDependencies` and the versions the apps must install. `scripts/check-peers.js` in each app verifies them.
Locally, `SKL-Frontend-Shared/node_modules` is a gitignored **junction** to the active app's `node_modules`, made by the app's `scripts/link-shared.js`. That lets tsc, ESLint, Jest and the editor resolve packages from shared files (ADR-007). Versions are pinned exactly (ADR-008).

## 3. Shared repo layout (blueprint §5.2, adapted)
```
src/
  theme/       tokens.ts (blueprint §2) · roleThemes.ts · typography.ts · spacing.ts · shadows.ts
               ThemeProvider.tsx → useTheme(); appearance light | dark | system (device-only, MMKV)
  i18n/        index.ts (i18next) · en.json · ar.json · fr.json · rtl.ts (forceRTL + restart, isoLTR())
  api/         endpoints.ts (registry) · def.ts (typed def()) · path.ts · client.ts (api.call)
               session.ts (access token, single-flight refresh) · transport/{http,mock,types}.ts
               errors.ts (ProblemDetails → AppError) · queryKeys.ts · queryClient.ts · etagStore.ts
               files.ts · idempotency.ts · signalr.ts (C20) · types/<module>.ts · generated/ (OpenAPI, later)
  mocks/       db.ts (mutable in-memory store) · seed/*.ts (Al-Arz world) · handlers/<module>.ts
               scenarios.ts (default | empty | errors | slow | offline) · clock.ts (pinned 2026-11-16 09:41 Beirut)
  store/       mmkv.ts (skl.prefs kept · skl.user wiped on logout) · secureSession.ts (Keychain: refresh
               token + user snapshot) · etagStoreMmkv.ts (CMS cache) · offlineIndex.ts (fileId → local path)
  auth/        AuthProvider.tsx (boot, signIn, signOut, expiry, useAuth, registerLogoutCleanup) · roleGate.ts
  navigation/  AppRoot.tsx · RootNavigator.tsx · AuthStack.tsx · createRoleDrawer.tsx + RoleDrawerContent.tsx
               (items from /cms/config, badges from /badges) · drawerModel.ts · PlaceholderScreen.tsx ·
               useBackHandler.ts · linking.ts
  components/  primitives/ navigation/ inputs/ data-display/ overlays/ feedback/ domain/
  features/    <module>/{screens,components,api.ts,types.ts,__tests__}
  hooks/       useRole · useActiveChild · useBadges · useNow · useAppConfig
  utils/       dates.ts (date-fns-tz, Asia/Beirut) · format.ts (marks /20, USD, mentions) · rtl.ts
  dev/         launchArgs.ts (Detox launch args) · StoryDecorator.tsx (Storybook) · ThemeGallery.tsx
  test-utils/  renderWithProviders.tsx (Jest + RNTL only)
docs/
```
**Shared features** (used by 2+ apps): home, timetable, calendar, notifications, messaging, news, homework, grades, report-cards, exams (timetable view), attendance (student view), agenda (view), materials, conduct, fees, profile, settings, help.

## 4. App repo layout
```
App.tsx                 <AppRoot role="student" />  (from shared: providers + navigation)
src/
  config.ts             APP_ROLE, app id, feature flags
  navigation/StudentDrawer.tsx   maps CMS drawer keys → screens (routes stay in code, labels/order from CMS)
  features/             role-only features
     Student: library
     Parent:  parent-services (slips, meetings, documents), child-profile, checkout
     Teacher: classes, roll-call, gradebook, assessments, bulletins, homework-review, class-agenda,
              lesson-log, materials-admin, conduct-admin, announcements, invigilation, exams, reports, support
e2e/                    Detox flows (one file per module) + helpers (login, scenario launch args), own tsconfig
.rnstorybook/           Storybook RN mode: main.ts (stories globs), preview.tsx (shared decorator), index.ts
.env.mock  .env.hybrid  .env.live     react-native-config
scripts/                shared-sync.js · check-peers.js · postman-export (calls the shared script)
```
App ids: `lb.edu.alarz.skl.student`, `lb.edu.alarz.skl.parent`, `lb.edu.alarz.skl.teacher`.

## 5. Providers and data flow
```
AppRoot
 └ SafeArea → GestureHandler → I18nProvider → ThemeProvider(role) → QueryClientProvider
    → AuthProvider → PushProvider → ToastProvider → BottomSheetModalProvider → NavigationContainer(linking)
       └ RootNavigator:  AuthStack (signed out)  |  <Role>Drawer (signed in)
```
- **Server state:** TanStack Query only. Query keys live centrally in `api/queryKeys.ts`. Mutations invalidate keys. Push notifications and the SignalR `BadgesChanged` event invalidate badges and related keys. **No polling.**
- **Client state:** React context plus MMKV for prefs (language, appearance, biometrics, active child, CMS config cache, offline index). No Redux or Zustand unless an ADR adds one.
- **Screen → hook → api.call → transport (http | mock).** Screens never import transports or call fetch.

## 6. Auth and session (Spec §2, §6a)
- Login returns `{accessToken, expiresIn: 900, refreshToken, user{roles[]…}}`.
  - If `roles` lacks APP_ROLE: show the "not a <role> account" error and call no further endpoints.
- The access token is kept **in memory**. The refresh token goes in **Keychain/Keystore** (react-native-keychain).
- On a 401, a **single-flight** `POST /auth/refresh` runs, then the original request is retried once. Rotation is on, so concurrent refreshes must share one promise. If the refresh is refused (400/401/403), the session is cleared and the app goes to sign-in (once, however many requests failed). Offline or 5xx during a refresh keeps the session.
  - Lives in `api/session.ts` (C06). C08's `store/secureSession.ts` plugs Keychain in through `configureSession` (AuthProvider). Details and races: ADR-011, ADR-013.
- **Stored session (C08, ADR-013):** one Keychain entry `{refreshToken, user}`. The refresh response has no `user`, so the snapshot gives the roles and `studentId` on a cold start, offline too.
- **Boot:** splash → Keychain → roleGate → shared refresh (4 s deadline). Refused → sign-in ("session ended"); offline/5xx/slow → signed in from the snapshot.
- Logout calls `POST /auth/logout` with the token still set (errors ignored, 5 s), then `endSession()`, then the signed-in tree unmounts, then the wipe: query cache, file links, CMS/ETag cache, `skl.user` MMKV and every `registerLogoutCleanup` hook (SignalR, offline index, active child as their cards land). Language and appearance are kept.
- Change password revokes all refresh tokens, which also sends the user to sign-in.

## 7. Navigation (blueprint §4)
- React Navigation 7: a root native-stack containing AuthStack or the role **drawer**. Each drawer root has a stack. **There are no bottom tabs.**
- Drawer items and groups come from `GET /cms/config` (`sidebar`). Home tiles come from `quickAccess`. Badges come from `GET /badges` and are never computed on the phone.
  - The CMS provides keys. The app maps each key to a route, and unknown keys are hidden.
- Root screens use the menu header. Stack screens use the back header. Secondary flows are **BottomSheets** (@gorhom/bottom-sheet).
- Android back closes sheets first, then the drawer, then goes back.
- To open another drawer key with params, call `openDrawerKey(navigation, key, params)`. A plain `navigate('homework', { homeworkId })` stops at the key's stack and the screen never gets the params (ADR-030).
- Parent app: `createRoleDrawer({ childSwitcher: true })` provides `useActiveChild()` and the #39 switcher sheet. Every parent request passes its `studentId`; a switch pops open stacks and remounts root screens (ADR-031).
- `linking.ts` maps `notification.target.screen` + params to a route. A parent's push switches the active child first.

## 8. Theming (blueprint §2)
- Role accent: Student #0F9D8F, Parent #E8663D, Teacher #5B4BDB. Only `accent`, `accentSoft` and `onAccent` vary by role.
- Light and dark palettes and the type scale come from the blueprint. Fonts are Plus Jakarta Sans for Latin text and IBM Plex Sans Arabic for Arabic (one size step larger).
- Icons are Lucide (`lucide-react-native`), 1.75 px stroke, 24 px grid.

## 9. i18n and RTL
- i18next with `en.json`, `ar.json` and `fr.json`. Keys are namespaced by feature (`homework.title`).
- The language is **device-only** (MMKV). It is sent to the server through `PUT /me/devices` and login `device.locale`.
- Switching to or from Arabic calls `I18nManager.forceRTL` and restarts the app.
- Logical props only. Direction icons are mirrored. Clocks, numbers, phone numbers and IDs are never mirrored; `isoLTR()` wraps them inside Arabic text.
- Dates are Asia/Beirut, with Levantine month names in Arabic.

## 10. Files, media and offline (Spec §6g, §6n)
- **Upload** is two steps: `POST /files` (multipart + `purpose`) returns a `fileId`, then the feature request references it.
  - Photos are compressed to about 2 MB first. The limit is 10 MB (200 MB for video materials). Allowed types: jpg, png, pdf, mp4.
- **Download:** `GET /files/{id}` returns a signed URL (10 min, 2 h for video). The viewer re-requests the URL when it expires.
- **One Material viewer** for photo, PDF, slides and video: react-native-pdf and react-native-video.
- **Offline:** only "Save offline" for materials (react-native-blob-util plus `offlineIndex`). Elsewhere, cached query data and the OfflineBanner cover offline use.

## 11. Real-time and push
- SignalR hub `/hubs/chat` (events `ReceiveMessage`, `ConversationRead`, `BadgesChanged`). In mock mode a mock emitter simulates replies.
- Push uses FCM (`services/push.ts`) and react-native-notify-kit, the maintained notifee fork (`services/notifications.ts`), for display and local reminders (ADR-053). `features/push`: `PushProvider` registers the device and shows foreground pushes, `background.ts` runs from index.js, `tapInbox.ts` holds a tap until the app is ready, `PushRouter` (inside the role drawer) opens it. One Firebase project (`apex-school-app`, owned by the backend team) with our 3 app ids (ADR-048). The backend sends the pushes; the app deletes its token on sign-out.

## 12. Stack (ADR-004). Versions are pinned in C03 to the latest stable releases.
RN CLI + TypeScript (strict) · React Navigation 7 · TanStack Query 5 · react-native-mmkv · react-native-keychain ·
i18next/react-i18next · react-hook-form + zod · @gorhom/bottom-sheet · reanimated · gesture-handler ·
react-native-svg + lucide-react-native · react-native-haptic-feedback (C10, via utils/haptics.ts) · react-native-config · date-fns + date-fns-tz · @microsoft/signalr ·
@react-native-firebase/messaging + react-native-notify-kit · react-native-pdf · react-native-video · react-native-blob-util ·
react-native-calendar-events · signature canvas · image/document picker · image compressor ·
Storybook RN · Jest + React Native Testing Library · Detox · ESLint + Prettier.
