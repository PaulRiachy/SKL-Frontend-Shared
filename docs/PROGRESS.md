# Progress: living memory

> **Start of every chat:** read only this header (Now / Next / Blockers / State).
> **End of every chat (`/end-task`):** update the header and add a log entry at the top of the log. Keep entries short and factual.

## Now
- **Next card:** C06 API core
- **Active app:** Student (`SKL-Frontend-Student`). It shows the temporary theme gallery (C04) with the EN/AR/FR switch and a dates/formats sample (C05). Start Metro with `npm.cmd start`, then run `npm.cmd run android:mock -- --device <serial>`.

## Next (after the current card)
C07 Mocks → C08 Auth and navigation → C09 Test harness → C10 components

## Blockers / open questions
- ✅ Machine and Student scaffold are done (C03). Phone `RRCWA00ENVP`: run `adb -s RRCWA00ENVP reverse tcp:8081 tcp:8081` after each reconnect.
- O-3: payment gateway not chosen. Checkout uses a stub (C26).
- O-1: teacher exam answers have no data source. Grading shows "not ready" (C37).
- Contrast gaps in blueprint/prototype colours (ADR-009): light `textMuted`/`bg` 4.27:1, status on Soft 3.0–4.4:1, parent accent/accentSoft 2.9:1, white on Hi/PE/Ph subjects 2.1–2.8:1. Ask design before StatusBadge and SubjectAvatar.
- Mention wire values are assumed (`excellent | veryGood | good | pass | belowPass`, ADR-010). Confirm with the backend when grades endpoints land (C07/C2x).
- RTL and the language restart were verified on emulator-5554 only, not yet on the phone `RRCWA00ENVP`.

## State snapshot
| Area | Status |
|---|---|
| Planning docs | done (C01) |
| Reference extracts / SCREEN-MAP | done (C02): 30 reference files, 79-row SCREEN-MAP |
| Shared foundation (theme, i18n, API, mocks, auth, nav) | theme (C04) and i18n/RTL/dates (C05) done: i18next en/ar/fr, `setLanguage` + restart, `isoLTR`, `utils/dates`, `utils/format`, `useNow` + minimal mock clock |
| Component library | 0 / 67 (primitives `Text` and `Icon` aren't catalogue components) |
| Student app | scaffolded (C03), fonts linked (C04), i18n wired in `index.js`/`App.tsx` (C05). Shows the theme gallery. typecheck, lint and 74 Jest tests are green |
| Parent app | not scaffolded |
| Teacher app | not scaffolded |
| Endpoints registered / mocked / live | 0 / 0 / 0 of 112 |

---

## Log (newest first)

### 2026-12-07: C05 i18n, RTL and dates
- **Done (shared):** `i18n/` (`index.ts` init + `resolveLanguage`, `languages.ts`, `isoLTR.ts`, `rtl.ts` with `setLanguage`/`applyDirectionOnBoot`, `I18nProvider` + `useLanguage`, `LanguageContext`), `en/ar/fr.json` with `common.*` and `errors.*` (all 8 spec codes + transport errors).
  - `utils/dates.ts` (Asia/Beirut, Levantine Arabic months, `formatDay/Time/TimeRange`, `isToday`, `relativeDay`, Monday `weekOf`), `utils/format.ts` (marks /20, mentions, USD, attendance letter keys), `utils/env.ts`, `hooks/useNow.ts`, minimal `mocks/clock.ts`.
  - ThemeProvider's script now follows the language (C04 blocker closed). Gallery: EN/AR/FR switch + formats section.
- **App:** i18next 27.2.11, react-i18next 18.0.3, date-fns 4.4.0, date-fns-tz 3.2.0, react-native-restart 0.0.30 (app + peers). `index.js` inits i18n and fixes direction before register; Jest mocks react-native-restart.
- **Verified:** typecheck, lint (0/0), Jest 74/74. On emulator-5554: EN → AR restarts into RTL with Plex Arabic; survives force-stop + relaunch; AR → FR restarts back to LTR.
- **Device bugs fixed:** Arabic time ranges reversed (now `formatTimeRange` + isolate); Arabic decimal comma (now `15.5`); Hermes printed `1 770 $US` (USD now built by hand).
- **Decisions:** ADR-010 (direction flags, number formats, USD, assumed mention enum, clock). ADR-004 table updated.
- **Not done:** no Detox (C09); not checked on the physical phone. `.claude/settings.local.json` (workspace, not in git) now allows `npm.cmd install`.
- **Next:** C06 API core.

### 2026-12-07: C04 Theme and design tokens
- **Done (shared):**
  - `theme/` holds `tokens.ts`, `roleThemes.ts` (incl. `subjectColor`, `onSubject`), `typography.ts` and `ThemeProvider.tsx` with `useTheme()`.
  - `store/mmkv.ts` stores the appearance preference.
  - `components/primitives/` has `Text` (variants, tabular figures, Arabic auto-font) and `Icon` (lucide deep imports, mirrors in RTL).
  - `dev/ThemeGallery.tsx` is temporary (removed in C08). `SharedHello` is deleted.
- **Fonts:** Plus Jakarta Sans 400–800 (upstream tokotype static TTFs) and IBM Plex Sans Arabic 400–700 are in `assets/fonts` with OFL. The Student app links them with `react-native.config.js` and `npx react-native-asset`.
- **App:** lucide-react-native 1.88.0 is pinned (app + peer).
  - Jest: an in-memory MMKV mock (Nitro throws under Jest), `nitro-core` and lucide added to `transformIgnorePatterns`, and a lucide icons → CJS `moduleNameMapper`.
- **Verified:** typecheck, lint (0/0), Jest 29/29 and check:peers 18/18 pass. On emulator-5554: light/student and dark/parent with Arabic. Both fonts render and tabular digits align.
- **Decisions:** ADR-009 records the theme gap values: dark `onAccent` is dark (#0F1417), plus the derived dark accents and Soft tints. It also lists the known contrast gaps.
- **Not done:** no Storybook stories or Detox flow (both C09). The design-auditor was not run (no screen yet).
- **Next:** C05 i18n, RTL and dates.

### 2026-12-07: C03 Toolchain and Student scaffold
- **Done:**
  - Student app on RN 0.88.2 (TS strict), app id `lb.edu.alarz.skl.student`, display name "Al-Arz Student".
  - Link mode wired: `shared-path.js`, metro, babel, tsconfig, jest, ESLint via `scripts/lint.js`.
  - Core native libs installed at exact versions (ADR-004 table), with react-native-config and `.env.mock`/`.env.hybrid`/`.env.live`.
  - Scripts: `link-shared`, `check-peers`, `shared-sync`, `lint`.
  - Shared: `package.json` (`@skl/shared`, pinned peers), `tsconfig.json`, `src/index.ts` + `src/dev/SharedHello.tsx` (temporary; C04 replaces it).
- **Verified:**
  - "Hello from @skl/shared (student, mock)" shows on emulator-5554 and on the phone (SM-A546E, Android 17).
  - One shared edit hot-reloaded both devices.
  - typecheck, lint (16 files), Jest (1 test) and check:peers (17/17) pass. JAVA_HOME stayed on 25 and Gradle used JDK 17.
- **Builds:** 26 min first (downloads), 15m 42s with all native libs (emulator), 7m 24s for the phone.
- **12 deviations** recorded in `ANDROID-SETUP.md` Part B (top box, snippets, Part F) and in the Student `CLAUDE.md` Scaffold recipe. The main ones:
  - init ignores `--title` and puts the Kotlin files in a `com/lb.edu…` folder
  - `--no-packager` (a CLI bug with spaces in the path)
  - module-resolver needs TS extensions
  - mmkv 4 needs nitro-modules
  - the TS-resolution junction
- **Decisions:** ADR-007 (`SKL-Frontend-Shared/node_modules` is a junction to the active app), ADR-008 (exact pins mirrored as shared peers). ADR-004 versions pinned.
- **Open:** the phone is in dark mode, so the unthemed smoke text is dark on dark until C04. No Detox yet (C09).
- **Next:** C04.

### 2026-12-07: C02 Reference extraction and screen map
- **Done:** ran pdftotext on both PDFs, then had three parallel Explore agents work on the spec, the blueprint and the prototypes. The main chat merged their results.
  - `docs/reference/`: 20 `spec-<module>.md` endpoint tables with registry keys and rules copied word for word, plus `spec-00-conventions`, `spec-screens` (#01–#79 with full examples), `spec-consolidation-map`, `spec-data-model`, `spec-open-items`, `blueprint-foundations`, `blueprint-components` (C01–C67), `blueprint-structure`, `prototype-data.md` and the README index.
  - `docs/SCREEN-MAP.md`: 79 rows, each with the prototype key and line, gallery shots, registry keys, components and cards, and a "Known gaps" list.
- **Verified:**
  - All 112 endpoints are present and no registry key is duplicated. Every screen has keys or "no request" (#52, #64), and every endpoint is used by at least one screen.
  - Three endpoints were compared word for word with the PDF text.
- **Decisions:** ADR-006 (the registry key names in the reference files are the starting list).
- **PLAN fixes:** C24 now also routes parent #10 and #33–#37. C35 now includes teacher #28.
- **Open:**
  - C04 token gaps (see Blockers).
  - #02 Forgot password has no prototype.
  - Confirm in C33 that teacher `homework` maps to #58 and `hwreview` to #60.
- **Next:** C03.

### 2026-12-07: Android setup guide (between C01 and C02)
- **Done:** wrote `docs/ANDROID-SETUP.md`:
  - a machine status table
  - one-time setup: SDK, emulator, AVD, phone, env vars
  - app creation with RN 0.88 and link mode
  - daily workflow, testing tools, APK build and troubleshooting
- **Based on:** `React Native/ReactNative-Exercise`, which already works on this machine. Its Gradle daemon toolchain gives JDK 17 with `JAVA_HOME` left on 25, and its `cmake.dir` 3.31.6 fix is reused.
- **Findings:**
  - The RN 0.88.2 template needs compileSdk 37 and build-tools 37.0.0, which are not installed.
  - There is no emulator, system image or AVD yet.
  - Android Studio is not installed in the standard locations, but `cmdline-tools` is present.

### 2026-12-07: C01 Bootstrap
- **Done:**
  - Analysed both PDFs (Combined Spec v2.0, 107 pp, 112 endpoints; Design Blueprint v1.0, 49 pp, 67 components, 79 screens) and the three HTML prototypes.
  - Created the workspace `CLAUDE.md`, the `.claude/` commands (`/start-task`, `/end-task`) and agents (design-auditor, contract-checker), the shared `CLAUDE.md` and `docs/` (PLAN, PROGRESS, ARCHITECTURE, API-LAYER, CONVENTIONS, DECISIONS, CHAT-PLAYBOOK), the app `CLAUDE.md` files, and the Claude memory.
- **Decisions:** ADR-001 to ADR-005 (three apps with no workspace switch; submodule with link mode; registry and mock transport; libraries; Android-first and mobile-only scope).
- **Findings worth remembering:**
  - Both PDFs assume a single app, which is why ADR-001 exists.
  - The prototype colours predate the blueprint's unified tokens. Blueprint tokens win.
  - `../blueprint/endpoints.py` is the older `/api` catalogue. Use it for sample values only.
  - The prototypes use drawer navigation everywhere. There are no bottom tabs.
- **Next:** C02.
