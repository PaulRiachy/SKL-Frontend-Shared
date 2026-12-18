# SKL-Frontend-Shared — Claude instructions

This repo holds the code shared by the three SKL apps (Student, Parent, Teacher) **and** all planning docs (`docs/`).
Each app mounts it as a git submodule at `shared/`. During local development the apps resolve it **live from this
folder** (`../SKL-Frontend-Shared`), so edits here appear in the running app without a submodule bump.

## Rules for this repo
- **No `node_modules` here.** `react`, `react-native` and every native lib are `peerDependencies`. Code is
  type-checked, linted and tested **through the host app** (`npm run typecheck|lint|test` in the active app).
- **No app-specific code.** If only one app uses a screen, it lives in that app repo. It moves here when a second app needs it.
  Role differences inside a shared screen use `useRole()` (`'student' | 'parent' | 'teacher'`).
- **Endpoints:** add them only to `src/api/endpoints.ts`, together with:
  1. the request/response types in `src/api/types/<module>.ts`
  2. a mock handler in `src/mocks/handlers/<module>.ts`
  3. seed data in `src/mocks/seed/` if new entities are needed
  4. a hook in `src/features/<module>/api.ts`
  5. a query key in `src/api/queryKeys.ts`
  See `docs/API-LAYER.md`.
- **Components:** `src/components/<group>/<Name>/` with `Name.tsx`, `Name.styles.ts`, `Name.stories.tsx`,
  `Name.test.tsx`, `index.ts`. Header comment links the blueprint id (e.g. `// Blueprint C29 StatusBadge`).
- Tokens only, logical RTL props, a11y label + testID on every interactive element (`docs/CONVENTIONS.md`).
- Imports from app code use the `@skl/shared/...` alias. Inside this repo use relative imports.

## Layout
```
src/
  theme/  i18n/  api/  mocks/  store/  auth/  navigation/  components/  features/  hooks/  utils/
docs/
  PLAN.md  PROGRESS.md  ARCHITECTURE.md  API-LAYER.md  CONVENTIONS.md  DECISIONS.md  CHAT-PLAYBOOK.md
  API-DRIFT.md (our registry vs APIs_INFO, the API source of truth)
  SCREEN-MAP.md (C02)   reference/ (C02: markdown extracts of the PDFs)
```

## After changing this repo
Commit here, push, then in the active app run `npm run shared:sync` (bumps the submodule pointer).
`/end-task` reminds you. Never leave an app commit pointing at a shared commit that isn't pushed.
