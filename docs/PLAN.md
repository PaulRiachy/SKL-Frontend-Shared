# SKL Frontend: phases and task cards

**Each card is one Claude Code chat.** Open a fresh chat and run `/start-task C<nn>`. Close it with `/end-task`.
Status: `[ ]` todo · `[~]` in progress · `[x]` done · `[-]` dropped. If a card is too big, split it (`C16a`, `C16b`) here.

**Common to every screen card:**
- Done means it passes the Definition of Done in `CONVENTIONS.md`.
- Endpoints are added with the checklist in `API-LAYER.md §5`.
- Screen numbers (`#12`) refer to Combined Spec §5.4 and `SCREEN-MAP.md`.
- Endpoint names are the registry keys, and their spec sections are given (§6h).

Phases: **0** Workspace · **1** Foundation · **2** Components · **3** Student · **4** Parent · **5** Teacher · **6** Push and real contract · **7** Live integration · **8** Testing and release

**Replanned 2026-12-18** (from C39 on), after the backend delivered `APIs_INFO/` and a Firebase file: ADR-047, 048, 049. The old C40 audit is now C52, the old C41 handoff pack is dropped (the backend already exists; questions live in `API-DRIFT.md` §8), and the old C42+ became C47–C51.

---

## Phase 0: Workspace

### C01: Bootstrap the workspace `[x]`
- **Output:**
  - root `CLAUDE.md`
  - `.claude/skills/{start-task,end-task}/SKILL.md`
  - `.claude/agents/{design-auditor,contract-checker}.md`
  - shared `CLAUDE.md` and `docs/*`
  - app `CLAUDE.md`s
  - Claude memory

### C02: Reference extraction and screen map `[x]`
- **Why:** future chats grep small markdown files instead of 100-page PDFs and 300 KB HTML files.
- **Do:**
  - Use `pdftotext -layout` on both PDFs, writing to a scratch folder. Split the result into `docs/reference/`:
    - `spec-00-conventions.md` (§1–4: decisions, stack, API conventions, access rules)
    - one file per endpoint module: `spec-auth.md`, `spec-config-me.md`, `spec-home.md`, `spec-timetable-calendar.md`, `spec-announcements-notifications.md`, `spec-messaging.md`, `spec-files.md`, `spec-homework.md`, `spec-grades.md`, `spec-report-cards.md`, `spec-exams.md`, `spec-attendance.md`, `spec-agenda-lessons.md`, `spec-materials-library.md`, `spec-conduct.md`, `spec-fees.md`, `spec-parent-services.md`, `spec-profiles.md`, `spec-teacher-classes-reports.md`, `spec-help.md`
    - `spec-screens.md` (§5.4 screen-by-screen text)
    - `spec-data-model.md` (§8)
    - `spec-open-items.md` (§9)
    - `blueprint-foundations.md` (§1–3: phases, tokens, RTL, dark mode)
    - `blueprint-components.md` (§6–7: C01–C67 with props, variants and states)
    - `blueprint-structure.md` (§4–5)
  - Build `docs/SCREEN-MAP.md`. It has one row per screen #01–#79 with these columns:
    - number, name, type (screen/sheet), apps (S/P/T)
    - prototype file plus `SCREENS` key and line (and the sheet function for sheets)
    - gallery shot ids from `design/index.html`
    - registry endpoint keys
    - blueprint components
    - implementing card (C13…)
  - Build `docs/reference/prototype-data.md`: where each inline mock dataset lives in the prototypes (variable name, file, line, shape). This feeds the mock seed.
- **Method:** 3 parallel Explore subagents: (1) the spec PDF, (2) the blueprint PDF, (3) prototypes and gallery to fill the map. The main chat merges the results.
- **Done when:** every one of the 79 screens appears in SCREEN-MAP with at least one endpoint, or is explicitly "no request". All 112 endpoints appear across the spec files.

---

## Phase 1: Foundation (Student app + shared)

### C03: Toolchain and Student scaffold `[x]`
- **Guide:** follow `docs/ANDROID-SETUP.md`: Part A (machine, if not already done) and Part B (app). Record any deviation back into the guide.
- **Do:**
  - Machine (Part A): install SDK platform 37, build-tools 37.0.0, the emulator and the API 36 Play image. Create the AVD `SKL_Pixel7_API36`. Check WHPX and that the phone shows in `adb devices`. JDK 17 comes from the Gradle daemon toolchain, so there's no need to change `JAVA_HOME`.
  - Generate the project with RN CLI `init` (RN 0.88.x, TypeScript) into a temp folder and copy it into `SKL-Frontend-Student` (§B1–B2).
  - Set the app id to `lb.edu.alarz.skl.student` and the display name to "Al-Arz Student". Add `gradle-daemon-jvm.properties` and `local.properties` with `cmake.dir` (§B3).
  - Run `git submodule add https://github.com/PaulRiachy/SKL-Frontend-Shared shared`.
  - Wire **local link mode** (ARCHITECTURE §2, setup guide §B6): `shared-path.js`, Metro, Babel module-resolver, tsconfig paths, Jest mapper.
  - Add the `scripts/shared-sync.js` and `scripts/check-peers.js` scripts, and the `typecheck`, `lint`, `test`, `shared:sync`, `android:mock` and `android:hybrid` npm scripts.
  - Set up ESLint, Prettier, TS strict, react-native-config with `.env.mock`, `.env.hybrid`, `.env.live` and their `.example` files.
  - Shared: add `package.json` (name `@skl/shared`, private, peerDependencies) and `tsconfig.json`.
  - Pin library versions in ADR-004. Install the core deps from ARCHITECTURE §12 that need native linking now: navigation, reanimated, gesture-handler, mmkv, keychain, svg, config, bottom-sheet.
- **Done when:**
  - A Hello screen imported from `@skl/shared` runs on the emulator **and** the phone.
  - Editing the shared file hot-reloads.
  - typecheck, lint and test all pass.

### C04: Theme and design tokens `[x]`
- **Inputs:** `reference/blueprint-foundations.md`, the prototype `:root` CSS variables.
- **Do:**
  - Write `theme/tokens.ts`: light and dark colours, status colours plus their soft versions, the type scale (display to overline), spacing 4–32, radius (8/12/16/20/28) and elevation.
  - Write `roleThemes.ts` (accent, accentSoft, onAccent per role; dark accent lightened 8%) and the subject colours.
  - Write `ThemeProvider` and `useTheme()`, with appearance `light | dark | system` stored in MMKV (device-only).
  - Add the fonts (Plus Jakarta Sans 400–800, IBM Plex Sans Arabic 400–700) and link them on Android.
  - Write the `Text` primitive with the type variants and tabular-number support.
  - Add `lucide-react-native` and an `Icon` wrapper that mirrors in RTL.
- **Done when:** a temporary theme gallery screen shows every token in light and dark, Latin and Arabic.

### C05: i18n, RTL and dates `[x]`
- **Do:**
  - Set up i18next (en/ar/fr), with the device language as the default and an MMKV override.
  - Write `setLanguage()`, which calls forceRTL and then restarts (react-native-restart). Arabic sizes are one step larger.
  - Write `isoLTR()`, Levantine Arabic month names and the localized attendance letters.
  - Write `utils/dates.ts` (date-fns-tz, Asia/Beirut, `formatDay`, `formatTime`, `isToday`, `weekOf` Monday) and `useNow()`, which uses the mock clock in mock mode.
  - Write `format.ts`: mark /20, mention (≥16 Excellent, ≥14 Very good, ≥12 Good, ≥10 Pass, otherwise Below pass), USD.
  - Fill `common.*` and `errors.*` keys in all three languages.
- **Done when:** switching language flips the layout and survives a restart, and the date and format unit tests pass.

### C06: API core `[x]`
- **Inputs:** `API-LAYER.md`, `reference/spec-00-conventions.md`, `spec-auth.md`, `spec-files.md`.
- **Do:**
  - Write `endpoints.ts` with `def()` and typed path params. Register **all 112 endpoints** now with `live:false`. Use placeholder `unknown` types where a module's types aren't written yet, and mark them `// TODO types: C<nn>`.
  - Write `client.ts` (`api.call`) and `transport/http.ts`: auth header, single-flight refresh, ProblemDetails mapped to `AppError`, offline detection.
  - Write `transport/mock.ts` (dispatch only; handlers come in C07). Add mode selection from `API_MODE`.
  - Write `idempotency.ts`, `files.ts` (multipart upload, signed-URL fetch with expiry refresh), the `queryClient` defaults (retry rules: never retry 4xx) and `queryKeys.ts`.
- **Done when:** unit tests cover path building, refresh single-flight with concurrent 401s, error mapping and mode routing.

### C07: Mock foundation and Postman export `[x]`
- **Inputs:** `reference/prototype-data.md`, `spec-config-me.md`, `spec-home.md`.
- **Do:**
  - Write `mocks/clock.ts`, `db.ts` and `scenarios.ts`.
  - Write the seed core: school, terms, classes, subjects (with colours), users for each role, guardian links and teaching assignments.
  - Write handlers for auth (login, refresh, logout, forgot, reset, change-password), `/me/*`, `/me/devices`, `/cms/config` (sidebar and quickAccess per role, matching the prototype drawers), `/badges`, both Home endpoints, `/help`, and `/files`.
  - Write `scripts/postman-export.ts` and the npm script.
- **Done when:** the hooks for these endpoints return spec shapes in Jest, each scenario behaves as documented, and the Postman collection imports cleanly.

### C08: Auth, session and navigation shell `[x]`
- **Do:**
  - Write `secureSession` (keychain), `AuthProvider` (bootstrap from the refresh token, signIn, signOut, the session-expired event) and `roleGate(APP_ROLE)`.
  - Write `RootNavigator`, `AuthStack` (placeholder screens) and `createRoleDrawer()`: items from `/cms/config`, badges from `/badges`, unknown keys hidden, a logout confirmation.
  - Write the Student drawer mapping, with placeholder screens for every drawer key.
  - Implement the Android back rules and the `linking.ts` stub.
- **Done when:**
  - Mock login reaches the drawer.
  - A wrong-role account is refused (ADR-001).
  - Killing and reopening the app keeps the session.
  - Logout clears everything except language and appearance.

### C09: Test harness and Storybook `[x]`
- **Do:**
  - Jest with RNTL, including the shared tests, plus a `renderWithProviders` util.
  - Detox config: `android.emu.debug` and `android.att.debug` for the phone, a mock build, and the launch args `mockScenario` and `resetDb`.
  - The first e2e flow: login, home, drawer, logout.
  - Storybook RN mode (`npm run storybook`) loading `@skl/shared/**/*.stories.tsx`, with light/dark and LTR/RTL decorators.
  - Record the commands in the Student `CLAUDE.md`.
- **Done when:** `npm run e2e:android` passes on the emulator and the Storybook mode boots.

---

## Phase 2: Component library (shared; each one has a story and a render test, P1→P2)

### C10: Primitives `[x]`
Text (done in C04, review it), Button (C13), IconButton (C03), TextField (C14), TextArea (C15), Card (C33), ListGroup/ListRow (C31), StatusBadge (C29, fixed status→tone map), SubjectAvatar (C30), Checkbox (C17), Toggle (C18, optimistic API).

### C11: Layout, overlays and feedback `[x]`
ScreenHeader (C01), BottomSheet (C43: auto, full and sticky-footer variants), Skeleton (C47, 300 ms delay), ErrorState (C48, wired to AppError), EmptyState (C49), OfflineBanner (C50, NetInfo), Toast (C51, one at a time, 4 s, announced), Callout (C45), KeyValueCard (C44), SectionHeader (C32). Also a `Screen` wrapper that handles safe area, header, the four states and pull-to-refresh.

### C12: Navigation and home components `[x]`
HomeHero (C02), IdentityCard (C04), KpiTile (C27), StatTiles (C28), QuickAccessGrid (C05, paged 4×2, CMS-driven), DrawerMenu/Header/Item/Section/Footer (C08–C12), ChildCard (C07), FilterChips (C21), SegmentedControl (C22), HeroCard (C34). Swap the C08 drawer onto these.

---

## Phase 3: Student app (each card includes screens, endpoints, hooks, mocks, domain components and Detox)

### C13: Student access, home and notifications `[x]`
- **Screens:** #01 Sign in, #02 Forgot/reset (sheet), #04 Home (student), #05 Notifications.
- **Endpoints:** auth.* (§6a), `students.home` (§6c), `timetable` (for "Now / Rest of today"), notifications list, read and read-all (§6e).
- **Components:** NotificationRow (C61), and Home cards per the spec `cards[]` types.
- **Done when:** the login validation and error messages, the forgot flow, and Home tiles navigating to placeholder screens all work. Tapping a notification marks it read and deep-links to its target.

### C14: Timetable and calendar `[x]`
- **Screens:** #06 Timetable, #07 Calendar.
- **Endpoints:** `timetable` (weekOf must be a Monday, cached for 1 h), `calendar` (one month per request) (§6d).
- **Components:** DayChips (C23), TimelineRow (C40: now, online Join, past), BreakDivider (C41), MonthCalendar (C38), EventRow (C39).

### C15: Agenda, attendance and exam timetable `[x]`
- **Screens:** #22 Agenda (student, read-only, shows the parent's signature), #25 Attendance, #19 Exam timetable.
- **Endpoints:** `students.agenda` (prefetch the previous week), `students.attendance`, `examTimetable` (§6m, §6l, §6k).
- **Components:** WeekStrip (C24), AgendaDayCard (C56), AttendanceCounts (C65), DateBadge + ExamRow (C42).
- **Also:** react-native-calendar-events "Add to calendar", and a local "Remind me" notification (a notifee stub until C39 if needed).

### C16: Homework and hand-in `[x]`
- **Screens:** #12 Homework, #13 Homework sheet.
- **Endpoints:** `homework.forStudent`, `homework.get`, `files.upload`, `homework.handIn` (idempotent; 409 ALREADY_SUBMITTED) (§6h, §6g).
- **Components:** HomeworkCard (C52), FeedbackBlock (C53), AttachmentDropzone (C19, image/PDF ≤10 MB, compressed to about 2 MB).
- **Notes:** one hand-in only, no replacing. Late work is accepted. Show the redo reason when the homework is returned.

### C17: Grades and report cards `[x]`
- **Screens:** #14 Grades, #15 Subject marks (sheet), #16 Report cards, #17 Report card (with PDF).
- **Endpoints:** grades and grades-by-subject (§6i). Report-card list, get and pdf (§6j; 403 REPORT_CARD_LOCKED, 503 retry).
- **Components:** ScoreRing (C35, rank hidden when it's omitted), BarChart (C36), ProgressRow (C37), ReportCardRow (C54), LockedCountdownCard (C46, "Notify me" is a local notification).
- **Notes:** use the dataviz skill for charts.

### C18: Class materials, viewer and library `[x]`
- **Screens:** #27 Class materials (By lesson / Revision / Textbooks), #28 Material viewer, #29 Library.
- **Endpoints:** `students.materials` (`view`, cursor `before`), `materials.markViewed` (fire and forget), `files.get`, `students.library` (§6n).
- **Components:** LessonGroupCard (C58), MaterialRow (C59), MissedClassCard (C57), ViewerChrome (C60: photo, PDF, slides, video, with signed-URL refresh).
- **Also:** Save offline with blob-util and `offlineIndex`. Queue views made offline and send them when back online.

### C19: Conduct notes and school news `[x]`
- **Screens:** #20 Conduct notes (student), #10 School news.
- **Endpoints:** `students.conductNotes` (§6o), `announcements.list` (paged) (§6e).
- **Components:** ConductNoteCard (C55), and an announcement card with attachments (opened in the viewer).

### C20: Messaging and SignalR `[x]`
- **Screens:** #08 Messages, #09 Chat.
- **Endpoints:** `conversations.list`, `.start`, `.messages` (cursor), `.send` (idempotent, 429 rate limit) (§6f).
- **Components:** ConversationRow (C62), ChatBubble (C63: sending, sent, failed with retry), ChatComposer (C20: rate-limited state).
- **Also:** `signalr.ts` with a real client plus the mock emitter, and `BadgesChanged` invalidating badges.
- **Notes:** students can message their teachers only.

### C21: Profile, settings, help and fees (student) `[x]`
- **Screens:** #33 Profile, #34 Edit profile (phone only), #35 Settings, #36 Change password, #37 Help, #30 Fees (read-only), #32 Payment history and receipt.
- **Endpoints:**
  - `me.profile` get/patch (403 FIELD_MANAGED_BY_SCHOOL) and `me.preferences` get/patch (optimistic toggles) (§6b)
  - `auth.changePassword` (§6a), `help` (§6t)
  - `students.fees` and `payments.receipt` (§6p)
  - `students.profile` (§6r)
- **Components:** SettingsGroup (C66), InvoiceRow (C64), and the Callout "fees managed by a parent".
- **Settings:** language, appearance and biometrics (device-only).

### C22: Student hardening `[x]`
- **Do:**
  - Complete the Detox suite: every module, plus the `empty` and `errors` scenarios.
  - Run the design-auditor over every Student screen (in parallel subagents, grouped by module) and fix its findings.
  - Check 200% font scale, TalkBack and dark mode in Arabic.
  - Produce a release APK build (mock mode) for demos.
  - Run `/code-review`.
- **Done when:** a clean audit, a green Detox run, and the APK installs on the phone.

---

## Phase 4: Parent app

### C23: Parent foundation `[x]`
- **Do:**
  - Scaffold SKL-Frontend-Parent with the C03 recipe, plus Detox and Storybook from C09. The app id is `lb.edu.alarz.skl.parent`.
  - Build the grouped drawer (Academics, Communication, School life, Account).
  - `/me/children` drives `useActiveChild()` (stored in MMKV). Switching child resets detail screens. Add the #39 Child switcher (sheet).
  - Build #04 Home (parent): ChildCard, KPIs, `forChild[]` cards, recentActivity, feesSummary.
  - Add the parent seed (Fadi Haddad with Omar and Maya).
- **Done when:** login, switching child and Home all work for both children.

### C24: Shared screens in the parent variant `[x]`
- **Do:**
  - Add parent routes for #05, #06, #07, #10, #12–#17, #19, #20, #22, #25, #27, #28, #30 and #33–#37 using the shared screens. (#10 and #33–#37 were added in C02: no card covered their parent variants.)
  - Check each shared hook and mock against the parent response shape. Parent-only fields include `acknowledged`, `pendingAlerts`, `signature.note` and `savedCards`.
  - Make sure every request passes `studentId=activeChild`.
  - Notifications for another child switch to that child first ("Now viewing Maya").
  - #08/#09 Messages are filtered to the active child, and `canStart` lists that child's teachers.
- **Done when:** every shared screen renders the parent data for both children.

### C25: Parent signing and replies `[x]`
- **Screens:** #23 Sign the agenda, #24 View signature, #26 Excuse late or absence, #18 Acknowledge report card, #21 Reply to a conduct note.
- **Endpoints:**
  - agenda signatures: SignaturePad → PNG `files.upload` (purpose signature) → signatures (idempotent)
  - `attendance.excuse`
  - `reportCards.acknowledge`
  - `conduct.acknowledge` and `conduct.reply`
- **Components:** SignaturePad (C16), "Sign all" for multiple dates.

### C26: Fees, checkout and permission slips `[x]`
- **Screens:** #30 Fees (Outstanding / History, select to pay), #31 Checkout (card only), #32 Receipt, #42 Permission slips, #43 Sign a slip.
- **Endpoints:** `students.fees` (savedCards), `me.cards` (gateway token **stubbed**, open item O-3), `students.payments` (idempotent; 402 declined), `payments.receipt`, permission slips list and response (a paid slip creates a fee).
- **Notes:** only card payments in the app. Explain that other methods are recorded by the Finance Office.

### C27: Meetings and document requests `[x]`
- **Screens:** #44 Parent–teacher meetings, #45 Book a slot, #46 Document requests, #47 New request.
- **Endpoints:** `students.meetings`, `meetings.book` (moving an existing booking reschedules it; 409 SLOT_TAKEN_OR_CLASH), `meetings.cancel`, `documentRequests` list and create.
- **Components:** SlotGrid (C25: available, taken, clash, mine; 10-minute slots).

### C28: Child profile and Parent hardening `[x]`
- **Screens:** #40 Child profile (health, emergency contacts, pickups), #41 Authorise a person.
- **Endpoints:** `students.profile` (parent variant, no-store), `medicalUpdateRequests`, authorized pickups add and delete.
- **Hardening:** the same as C22, for the Parent app.

---

## Phase 5: Teacher app

### C29: Teacher foundation, home and classes `[x]`
- **Do:**
  - Scaffold SKL-Frontend-Teacher with the C03 recipe. The app id is `lb.edu.alarz.skl.teacher`.
  - Build the teacher drawer. Messages and School news are separate entries, and Notifications is included.
  - Add the teacher seed (Dana Khoury, Maths, homeroom of EB9 B, with rosters).
- **Screens:** #04 Home (teacher: 4 KPIs, today's classes, needs attention), #48 My classes, #49 Class detail.
- **Endpoints:** `teachers.home`, `teachers.classes` (filter today/all/grade), `classes.get` (§6c, §6s).
- **Also:** wire the shared screens the teacher uses: #05, #06, #07, #08/#09, #33–#37.

### C30: Roll call `[x]`
- **Screens:** #50 Roll call.
- **Endpoints:** class attendance get and put (date and period; 422 for a future period) (§6l).
- **Components:** AttendanceStatusPicker (C26: P/L/A/E, with a minutes-late stepper for Late), RollCallRow (C67), AttendanceCounts. "Submit" notifies parents.

### C31: Gradebook and assessments `[x]`
- **Screens:** #51 Gradebook (Assessments / Students tabs), #52 Student term breakdown (sheet, no request), #53 New/edit assessment, #54 Assessment detail, #55 Edit a score.
- **Endpoints:** gradebook, assessments create/get/patch/delete, `scores.put` (409 concurrent edit), publish, export (§6i; TERM_LOCKED, 422 if weight exceeds 100).
- **Components:** a gradebook table and score entry (P4).

### C32: Report-card checklist and bulletin editor `[x]`
- **Screens:** #56 Report-card checklist, #57 Bulletin editor.
- **Endpoints:** class report cards, get (teacher variant), comments patch (homeroom-only fields), submit, pdf (DRAFT watermark) (§6j).
- **Notes:** quick-comment chips as in the prototype (done: a tap sets the box, ADR-040). Done 2026-12-17 (ADR-040): conduct/effort dropdowns via the new shared `SelectField`.

### C33: Homework review `[x]`
- **Screens:** #58 Homework review, #59 New homework, #60 Homework detail, #61 Review a submission.
- **Endpoints:** class homework, create, get (teacher variant), student submission, review (mark and feedback), redo, reminders (§6h).

### C34: Class agenda and lesson log `[x]`
- **Screens:** #62 Class agenda (homeroom signatures and reminders), #63 Add agenda entry, #64 Signature detail, #65 Lesson log, #66 Log lesson.
- **Endpoints:** class agenda, agenda notes, agenda reminders, `teachers.lessonLog`, `lessons.put` (upsert). Optionally `homework.create` after logging a lesson (default due date +3 school days) (§6m).
- **Notes:** Add entry calls only the endpoints for the parts that are filled in (lesson, homework, note, conduct).

### C35: Materials (teacher) `[x]`
- **Screens:** #27 Class materials (teacher), #28 Material viewer (teacher variant, added in C02), #67 Post a material, #68 Manage a material, #69 Seen by students.
- **Endpoints:** class materials, `files.upload` (purpose material, video up to 200 MB, slides as PDF), materials post/patch/delete, materials views (§6n).

### C36: Conduct and announcements (teacher) `[x]`
- **Screens:** #70 Conduct notes (teacher), #71 New conduct note, #10 School news ("Sent by me" uses `mine=true`), #11 New announcement.
- **Endpoints:** conduct-notes list and create (`notifyParent` defaults by type), announcements list and create (audience, attachments, scheduledAt) (§6o, §6e).

### C37: Exams, invigilation, reports and support `[x]`
- **Screens:**
  - #19 Exam timetable (teacher variant), #72 My invigilation, #73 Upload exam paper, #74 Swap request
  - #75 Exams, #76 Create exam, #77 Exam detail and publish, #78 Exam grading (shows "not ready", open item O-1)
  - #79 Reports, #38 Contact support
- **Endpoints:** §6k (all 12), `teachers.reports` and export (§6s), `supportRequests` (§6t).

### C38: Teacher hardening `[x]`
The same as C22, for the Teacher app.

---

## Phase 6: Push and the real contract

**Common to C40–C46:** read the card's rows in `API-DRIFT.md`, then only those endpoint sections of `APIs_INFO/`. Change types, mocks, hooks,
screens and translations together, re-run the Postman export, and tick the rows in `API-DRIFT.md`. Everything still runs in mock mode, now with the
backend's real shapes. No server is needed.

### C39: Push notifications `[~]`
- **Unblocked 2026-12-18:** `Frontend Repos/google-services (6).json` lists our 3 package names (project `apex-school-app`). Don't use `(4)` (no parent, no teacher) or `(5)` (no teacher). The done check needs someone with Firebase console access to send test pushes.
- **Do:**
  - Copy `google-services (6).json` as `google-services.json` into each app's `android/app/` (gitignored, with an `.example`). The same file works for all three: it lists every package.
  - Install `@react-native-firebase/app` + `messaging` and notifee. Android 13+ notification permission, notification channels, icon and accent colour per app.
  - `PUT /me/devices {pushToken, platform: android, locale}` after sign-in, on token refresh and on language change.
  - On sign-out, delete the FCM token. The backend refuses a token that belongs to another account (403 `DEVICE_FORBIDDEN`).
  - Foreground push invalidates queries and badges. Tapping a push routes through `linking.ts` (`target.screen` and params), switching child for parents. An unknown screen opens Notifications.
  - notifee replaces the stubs in `services/localReminders.ts` ("Remind me", "Notify me").
- **Left (2026-12-18):** only the test pushes below, sent by the backend team. Everything else is done (PROGRESS log).
- **Done when:** a test push from the Firebase console opens the right screen in each app (foreground, background, killed). Pushes sent by the backend itself are checked in C51.
- **Tracker:** P64 (Android part).

> **Every card from here on:** also read its part of API-DRIFT §9, the backend's answers of 2026-12-18. They win over §5–§7. For anything marked **verify**, read the DTOs, validators and `GlobalExceptionMiddleware.cs` in `Frontend Repos/Apex-School-Backend/src` (ADR-055).

### C40: Contract core `[x]`
- **Drift:** §3 (public config), §4, §5 "C40", §6.
- **Do:**
  - Accept missing and `null` values alike (ADR-047): types, `== null` checks, and mocks that leave empty keys out.
  - Idempotency keys on every endpoint that requires one; `Refresh-Attempt-Id`; field errors from 400 and 422; the new and renamed error codes in EN/AR/FR; academic configuration missing.
  - `/cms/config` as the backend sends it, plus `/cms/config/public` before sign-in. Bell schedules from `academicConfig`.
  - A way to mark a registry entry as **not available** (ADR-049), so screens can ask before showing a feature.
  - E.164 phone input for profile and pickups. Preferences rendered from the keys the server sends.
- **Done when:** all Jest suites pass with mocks that omit empty keys, and no live-mode call can reach a missing endpoint.

### C41: Contract, student and parent shared modules `[x]`
- **Drift:** §5 "C41". Homework, calendar, announcements, notifications, messaging, materials, agenda, grades, attendance, report cards, student exam timetable.
- **Also:** open the teacher's homework attachments and the student's handed-in files in the viewer (open since C16).
- **Done when:** the Student app and the parent variants run on the new shapes; their Jest suites pass and the changed flows pass in Detox.

### C42: Contract, parent services and finance `[x]`
- **Drift:** §5 "C42". Fees, cards, payments, slips, meetings, document requests, child profile.
- **Also:** partial and overdue fees, meeting mode and booking window, document delivery method. Delete card and document download stay in mock builds and are marked not available in live (ADR-054).
- **Payment history:** in live, History lists paid fees without a receipt button, and a receipt opens only right after paying (ADR-054). Card payment stays mocked.

### C43: Contract, teacher modules `[x]`
- **Drift:** §5 "C43" and the agenda and homework rows of §3.
- **Do:** `classCourseId` through every class route, `editToken` on scores, CSV file export, flat report-card edit fields, refetch after creates, `POST /agenda/entries` for #63, student-targeted notes, homework attachments and delete.
- **Homework create** needs `subjectId`: a teacher can teach two subjects to the same class (Physics and Maths in 9A), and it says which one the homework is for. The backend does not send it to teachers yet (Q3), so **mock it** (ADR-052):
  - add `subjectId` to each row of the mock `GET /teachers/me/classes` (one row per class and subject, next to `classCourseId`);
  - seed one class where the demo teacher teaches two subjects. Class lists and pickers show the subject, and every class screen keeps the chosen class **and** subject;
  - New homework takes the subject from the chosen row, with a Subject dropdown when the class has more than one.
  - In live builds, if the field is missing, creating homework is switched off.

### C44: Contract, exams and swaps `[x]`
- **Drift:** §5 "C44" and the exam and swap rows of §3.
- **Do:** duty-for-duty swaps, an incoming/outgoing list, accept / refuse / cancel with `revision`, edit a draft exam, the CMS review result, a rejected paper.

### C45: Switch off the missing endpoints `[x]`
- **Drift:** §2a and §2b. Small card.
- **Do:** mark the 13 entries as not available (flag from C40), and give each screen the "in live builds" behaviour of those tables. Links from other screens, notifications and pushes to a hidden screen fall back to a screen that exists.
- **Not in this card:** no replacement screens built from other endpoints (ADR-051).
- **Done when:** with the 13 switched off, every app opens, no request goes to them, no mock data shows, and no button leads nowhere. Mock builds are unchanged.

### C46: Tracker gaps `[x]`
Features the tracker names that we have not built, or only partly. **Dropped (ADR-054), don't build:** P23 teacher excuse review, homework editing (P24).

| Task | Build |
|---|---|
| P09 | Branded native splash in the 3 apps (logo, accent, light and dark), kept up until the session check ends |
| P14 | Avatar: initials on the server's `avatarColor` for children, accent colour otherwise. No photo upload (ADR-054) |
| P16 | Theme colours and labels from `/cms/config` (API-DRIFT §9), applied on refresh. No feature flags (ADR-054) |
| P34 | Student lessons list and lesson detail, composed from materials (`view=lessons`), agenda and timetable |
| P63 | Filters on the Notifications screen (All / Unread / category) |
| P65 | Announcement detail screen |

**Done 2026-12-19** (ADR-063): P63, P65 (all 3 apps), P34 (lesson detail from the Materials "By lesson" list, student), P16 (CMS accent per role, applied when valid), P09 (native + JS splash), P14 (already in place). **Left:** splash seen on a phone; AR/FR wording; design-auditor / contract-checker in the final pass.

---

## Phase 7: Live integration (on the backend running locally, ADR-055)

Until then the mock demo logins (API-LAYER §4) are our test accounts. Nothing in C39–C46 needs real ones.

**Common to C47–C51:** set the module's entries to `live: true`, run `.env.hybrid`, then Newman against the gateway, then walk every screen on the phone
or emulator with real accounts. Fix drift, record it in `API-DRIFT.md`, and keep proof for the tracker (test report, screenshots taken by the user).
Detox stays on mock data: live data changes.
**Skip the 13 missing endpoints** (API-DRIFT §2): only check that they are switched off. "Every endpoint" below means every one that exists.

### C47: Live foundation and authentication `[x]` (2026-12-19; not tested: a real reset token, a disabled account, a second device, the phone: see PROGRESS Blockers)
- **First, run the backend locally** (already done in the 2026-12-19 prep chat, see PROGRESS; ADR-055; steps in its `README.md` and `src/SKL.Infrastructure/Development/Seed/README.md`):
  - Start Docker Desktop. `git pull`, copy `.env.example` to `.env`, set local passwords, the gateway JWT values and `DEVELOPMENT_SEED_ENABLED=true`.
  - Set `GATEWAY_PORT=5000`: its default 8081 is Metro's port. Phone: `adb reverse tcp:5000 tcp:5000`.
  - Postgres, then both migrations, then API and gateway. The PC has .NET SDK 11 only and the repo pins 10.0.404, so run the migrations in Docker or install SDK 10.
  - Logins: `student@`, `student2@`, `parent@` (both children), `teacher@`, `multi@skl.test` (teacher and parent, homeroom).
  - The test data has one subject (Maths), so the two-subject case needs an extra row.
- **Do:** gateway URL per environment (HTTPS for release), login, refresh, logout, forgot/reset/change password, devices, CMS config, profile, preferences, children. Try a wrong role, a locked and a disabled account, an expired token, a killed app and a second device.
- **Tracker:** P69; confirms P10–P12, P14–P16.

### C48: Live Student app `[x]`
- **Do:** every student endpoint and screen, including a real hand-in with files and a report-card PDF.
- **Tracker:** P71.

### C49: Live Parent app `[x]`
- **Do:** every parent endpoint for two children: signing, excuses, slips, meetings, documents, pickups, fees. Skip card payment: it stays mocked until the school picks a provider (ADR-054). Record P55 as done up to the provider.
- **Tracker:** P72.

### C50: Live Teacher app `[x]` (2026-12-20; not tested in the UI: roll call on a day with no lesson, homework creation (Q3): see API-DRIFT "C50")
- **Do:** every teacher endpoint. Check each write from the other side: homework, marks, notes and attendance must reach the student and parent apps.
- **Tracker:** P70.

### C51: Live messaging, push and files `[ ]`
- **Do:** chat between two devices through the real hub (reconnect, background, the gateway's missing CONNECT), pushes sent by the backend to the right screen, upload, download and signed-link expiry, badges. Match `features/push/payload.ts` and `navigation/linking.ts` to the backend's real payload and screen names; in Teacher, `Homework` and `Grades` open Notifications today (keys `homeworkReview`, `gradebook`).
- **Tracker:** P60, P61, P62, P65, P66, P68; confirms P64.

---

## Phase 8: Testing and release (Android only)

### C52: Final audit, languages and RTL `[ ]`
- **Do:** one design-auditor per app in parallel: RTL, dark mode, TalkBack, 200% font, performance, Storybook coverage. Check every screen in EN, AR and FR, and review all AR/FR wording listed in PROGRESS "Blockers". Fix, run `/code-review`, then one full Detox run per app.
- **Tracker:** P73, part of P77.

### C53: Security testing `[ ]`
- **Do:** tokens only in the Keychain, nothing sensitive in MMKV, logs or screenshots of protected screens; cache cleared on sign-out; another family's or class's ids refused; deep links and push params checked; no cleartext traffic in release; secrets out of git; dependency audit. Write a short report.
- **Tracker:** P74.

### C54: Android versions and screen sizes `[ ]`
- **Do:** smoke test on the minimum version (API 24), a middle one and API 36, on a small phone, a large phone and a tablet, plus the real phone. One emulator at a time. Fix what breaks.
- **Tracker:** P75, P77.

### C55: Signed Android release and tracker close-out `[ ]`
- **Do:**
  - An upload keystore per app, kept and backed up by the user, never in git. Version names, icons, R8/ProGuard rules.
  - Signed **APK and AAB** for the three apps in live mode, installed on the phone and checked: login, push, chat, files.
  - Register the release build with Firebase if needed.
  - If the 7 pending endpoints have not shipped, release with them switched off (C56).
  - Go through `../../../Tasks/TRACKER-STATUS.md` row by row, with the file to attach to each task.
- **Tracker:** P78 and every row still open. P76 and P79 (iOS) are out of scope.

---

## Waiting on the backend (not in the sequence)

### C56: The 7 pending endpoints `[ ]` (skipped for now)
- **Opens when** the backend ships some or all of API-DRIFT §2a. Can be split (`C56a`, `C56b`) if they arrive in parts. **Nothing else waits for it.**
- **Needs:** the updated `APIs_INFO/`, or the final shapes.
- **Do:** align types, mocks and screens with what they built, switch the entries on, then test live: both Homes, badges, class agenda with signatures, reminders, assessment edit and delete. Run the affected Detox flows on mock data.
- **If the release (C55) comes first:** release with them switched off, and ship this card as an update.
- **Tracker:** completes the live check of P17, P21, P26, P32 and P44, and of P70–P72.

## Parked (possible later version, no card)
Help (#37), Contact support (#38), teacher Reports and export (#79), exam grading (#78): API-DRIFT §2b. Built on mock data and hidden in live builds. Open a card only if the backend adds the endpoints and the school wants them.
