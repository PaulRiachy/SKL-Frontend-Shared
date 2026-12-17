# SKL Frontend: phases and task cards

**Each card is one Claude Code chat.** Open a fresh chat and run `/start-task C<nn>`. Close it with `/end-task`.
Status: `[ ]` todo · `[~]` in progress · `[x]` done · `[-]` dropped. If a card is too big, split it (`C16a`, `C16b`) here.

**Common to every screen card:**
- Done means it passes the Definition of Done in `CONVENTIONS.md`.
- Endpoints are added with the checklist in `API-LAYER.md §5`.
- Screen numbers (`#12`) refer to Combined Spec §5.4 and `SCREEN-MAP.md`.
- Endpoint names are the registry keys, and their spec sections are given (§6h).

Phases: **0** Workspace · **1** Foundation · **2** Components · **3** Student · **4** Parent · **5** Teacher · **6** Finish · **7** Backend integration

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

### C35: Materials (teacher) `[ ]`
- **Screens:** #27 Class materials (teacher), #28 Material viewer (teacher variant, added in C02), #67 Post a material, #68 Manage a material, #69 Seen by students.
- **Endpoints:** class materials, `files.upload` (purpose material, video up to 200 MB, slides as PDF), materials post/patch/delete, materials views (§6n).

### C36: Conduct and announcements (teacher) `[ ]`
- **Screens:** #70 Conduct notes (teacher), #71 New conduct note, #10 School news ("Sent by me" uses `mine=true`), #11 New announcement.
- **Endpoints:** conduct-notes list and create (`notifyParent` defaults by type), announcements list and create (audience, attachments, scheduledAt) (§6o, §6e).

### C37: Exams, invigilation, reports and support `[ ]`
- **Screens:**
  - #19 Exam timetable (teacher variant), #72 My invigilation, #73 Upload exam paper, #74 Swap request
  - #75 Exams, #76 Create exam, #77 Exam detail and publish, #78 Exam grading (shows "not ready", open item O-1)
  - #79 Reports, #38 Contact support
- **Endpoints:** §6k (all 12), `teachers.reports` and export (§6s), `supportRequests` (§6t).

### C38: Teacher hardening `[ ]`
The same as C22, for the Teacher app.

---

## Phase 6: Cross-cutting finish

### C39: Push notifications `[ ]`
- **Do:**
  - Create Firebase projects or apps for the 3 app ids and add `google-services.json` to each (gitignored, with an `.example`).
  - On sign-in and token refresh, send `PUT /me/devices` with the locale.
  - Foreground push invalidates queries and badges. Tapping a push routes through `linking.ts` (`target.screen` and params), switching child for parents.
  - Use notifee for display and local notifications (replacing any stubs).
- **Done when:** a test push from the Firebase console opens the right screen in each app.

### C40: Final cross-app audit `[ ]`
- **Do:** run one design-auditor subagent per app in parallel, covering RTL, dark mode, accessibility (TalkBack, 200% font), performance (list virtualisation, image sizes, re-renders) and Storybook coverage. Then fix the findings, run `/code-review` and run the full Detox suites.

### C41: Backend handoff pack `[ ]`
- **Do:**
  - Final Postman collection and environments.
  - Write `docs/API-CONTRACT.md`: for each endpoint, which fields the frontend reads, which errors it handles, and its idempotency and paging assumptions.
  - Write the open-items list (O-1 to O-8) together with our stubs.
  - Write the handoff notes for the .NET team (DDD module ↔ endpoint group).

---

## Phase 7: Backend integration (when the backend is ready; one chat per module group)

### C42+: Go live per module `[ ]`
- **Do:**
  - Flip `live: true` for the endpoints the backend has delivered.
  - Run `.env.hybrid` with the module's Detox flow, and run Newman with the Postman tests against the backend.
  - Swap the types to `api/generated` (OpenAPI).
  - Fix contract drift on whichever side is wrong, and record it in DECISIONS.
- **Suggested order:** auth/me/config → home/timetable/calendar → homework → grades/report cards → attendance/agenda → materials/files → messaging (with SignalR) → conduct/news → parent services/fees → teacher tools.
