# Progress: living memory

> **Start of every chat:** read only this header (Now / Next / Blockers / State).
> **End of every chat (`/end-task`):** update the header and add a log entry at the top of the log. Keep entries short and factual.

## Now
- **Next card:** C03 Toolchain and Student scaffold
- **Active app:** none yet. Student comes first, from C03.

## Next (after the current card)
C04 Theme → C05 i18n → C06 API core → C07 Mocks → C08 Auth and navigation → C09 Test harness

## Blockers / open questions
- Before C03, the machine needs: SDK platform 37 and build-tools 37.0.0, the emulator package and the API 36 Play image, the AVD `SKL_Pixel7_API36`, WHPX checked, and git `core.longpaths`. See `ANDROID-SETUP.md` Part A. JDK 17 is already handled by the Gradle toolchain.
- C03 needs SKL-Frontend-Shared to have a pushed commit before it can be added as a submodule.
- O-3: payment gateway not chosen. Checkout uses a stub (C26).
- O-1: teacher exam answers have no data source. Grading shows "not ready" (C37).
- C04 needs values the blueprint doesn't give: `onAccent`, the soft status tints, the dark-mode accent colours and Arabic line heights. See `reference/blueprint-foundations.md`.

## State snapshot
| Area | Status |
|---|---|
| Planning docs | done (C01) |
| Reference extracts / SCREEN-MAP | done (C02): 30 reference files, 79-row SCREEN-MAP |
| Shared foundation (theme, i18n, API, mocks, auth, nav) | not started |
| Component library | 0 / 67 |
| Student app | not scaffolded |
| Parent app | not scaffolded |
| Teacher app | not scaffolded |
| Endpoints registered / mocked / live | 0 / 0 / 0 of 112 |

---

## Log (newest first)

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
