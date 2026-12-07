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

Exact versions are pinned in C03 and recorded here.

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
