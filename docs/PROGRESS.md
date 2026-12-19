# Progress: living memory

> **Start of every chat:** read only this header (Now / Next / Blockers / State).
> **End of every chat (`/end-task`):** update the header and add a log entry at the top of the log. Keep entries short and factual.

## Now
- **In progress:** C39 Push `[~]`: code done and checked on the phone and the emulator; only the backend team's test pushes are left (see Blockers). **Next card:** C45 Switch off the missing endpoints. (C44 done 2026-12-19, C43 done 2026-12-19, C42 done 2026-12-18.) After the phone install, run `npm.cmd run e2e:build` before the next emulator Detox run.
- **Replanned 2026-12-18:** `APIs_INFO/` is the API source of truth (ADR-047). Differences and questions: `API-DRIFT.md`. New cards C39–C55 in PLAN.md. C39 is the first code since C38.
- **Active app:** Teacher (`SKL-Frontend-Teacher`, C29): scaffolded (`lb.edu.alarz.skl.teacher`, a renamed copy of Parent, ADR-037); teacher drawer (Messages, School news and Notifications apart; unbuilt keys are placeholders), #04 teacher Home, #48 My classes and #49 Class detail (`src/features/classes`, route `classes.detail`), #50 Roll call (C30, `src/features/attendance`: detail route `classes.rollCall` / `attendance.rollCall`; hidden `attendance` drawer key whose root lists today's classes), #51–#55 Gradebook (C31, `src/features/gradebook`: `gradebook` drawer root = class picker; detail routes `classes.gradebook`/`gradebook.class` and `classes.assessment`/`gradebook.assessment`; assessment and score sheets), #58 Homework review, #59 New homework, #60 Homework detail and #61 Review a submission (C33, `src/features/homework`: the existing `homeworkReview` drawer key's root = class picker; detail routes `classes.homework`/`homeworkReview.class` and `classes.homeworkDetail`/`homeworkReview.detail`; hand-in files open in `<stack>.viewer`), #62 Class agenda, #63 Add entry, #64 Signature detail, #65 Lesson log and #66 Log lesson (C34, `src/features/agenda`: the `agenda` drawer key's root = class picker; detail routes `classes.agenda`/`agenda.class`; `lessonLog` is a root over all classes, `{ classId }` filters it), #27 Class materials, #67 Post a material, #68 Manage a material and #69 Seen by students (C35, `src/features/materials`: the `materials` drawer key's root = class picker; detail routes `classes.materials`/`materials.class`; files and links open in `<stack>.viewer` as a preview that records no view), #56 Report-card checklist and #57 Bulletin editor (C32, `src/features/reportCards`: `reportCards` drawer root = class picker; detail routes `classes.reportCards`/`reportCards.class` and `classes.bulletin`/`reportCards.bulletin`; conduct/effort use the shared `SelectField`), #19 Exam timetable + #72 My invigilation (one screen, two tabs, drawer key `examTimetable`), #73 Upload paper, #74 Swap request, #75 Exams, #76 Create exam, #77 Exam detail, #78 Grading and #79 Reports (C37: `src/features/exams` with detail routes `exams.detail`/`exams.grading` of the `exams` key, `src/features/reports`; #38 Contact support is a sheet on the shared Help screen, teachers only), and the shared Timetable, Calendar, Notifications, Messages/Chat, School news, Settings (= teacher profile, spec #33) and Help. Demo login `d.khoury@alarz.edu.lb`. Parent (`SKL-Frontend-Parent`) is finished on mock data: runs on mock data with sign-in, #04 Home, the #39 Child switcher (C23) and every shared screen for the active child (C24), and signing and replies: agenda, excuse, report card, conduct notes (C25), paying fees by card and permission slips (C26: parent-only screens are in the Parent repo, `src/features/{checkout,parent-services}`), meetings and document requests (C27), child profile + authorise a person (C28, `src/features/child-profile`). Every parent drawer key is a real screen; the Parent app is hardened (C28: design audit, `e2e/empty` + `e2e/errors`, mock release APK on the phone). Student (`SKL-Frontend-Student`) is finished on mock data (C22). It boots through the shared `AppRoot` (C08). C13: real #01 Sign in (+ #02 forgot/reset sheet, deep link `skl-student://reset-password`), #04 Home and #05 Notifications; C14: #06 Timetable and #07 Calendar; C15: #22 Agenda, #25 Attendance, #19 Exam timetable; C16: #12 Homework + #13 Homework sheet (multi-file hand-in, pickers in `services/attachmentPicker.ts`, Detox launch arg `stubPicker`); C17: #14 Grades + #15 Subject marks sheet, #16 Report cards + #17 Report card (first drawer key with a detail screen: `{ root, details }` in `createRoleDrawer`; PDF via `services/openExternal.ts`, Detox launch arg `stubExternal`); C18: #27 Class materials, #28 Material viewer (detail route `<key>.viewer` in the materials, library and homework stacks: `openViewer(navigation, key, items, index)`), #29 Library; Save offline (`services/offlineFiles.ts`, Detox launch arg `stubDownload`); C19: #20 Conduct notes and #10 School news (`news.viewer` detail route for attachments); C20: #08 Messages + #09 Chat (`messages.chat` detail route, `CHAT_ROUTE`), SignalR in `api/signalr.ts` (live client + mock hub `mocks/realtime.ts`, fake teacher reply ~2 s after a send), `ChatRealtime` mounted in `createRoleDrawer`; C21: #30 Fees + #32 receipt, #35 Settings (+ #34 Edit, #36 Change password sheets), #33 Profile (`settings.profile` detail route, `PROFILE_ROUTE`), #37 Help, biometric lock (`services/biometrics.ts`, auth state `locked`, `LockScreen`, Detox launch arg `stubBiometrics`). Every student drawer key is now a real screen. C22: open another drawer key with params only through `openDrawerKey(navigation, key, params)` (ADR-030); large text via `useLargeText()`; `npm.cmd run apk:mock` builds the demo APK. Demo logins are in API-LAYER §4 (student: `o.haddad@alarz.edu.lb`, any 6+ char password). The theme gallery is still importable from `@skl/shared/dev/ThemeGallery`. C10 primitives (Button, IconButton, TextField, TextArea, Card, ListGroup/ListRow, StatusBadge, SubjectAvatar, Checkbox, Toggle) are exported from `@skl/shared` and shown in Storybook. C12: home/drawer components (HomeHero, IdentityCard, KpiTile, QuickAccessGrid + `buildQuickAccessModel`, ChildCard, StatTiles, HeroCard, FilterChips, SegmentedControl) are exported from `@skl/shared`; the drawer is `DrawerMenu` (DrawerHeader + CMS groups + DrawerFooter). C11: every screen is built in the shared `Screen` wrapper (accent ScreenHeader, OfflineBanner, loading/empty/error from the query, pull-to-refresh); drawer root stacks have `headerShown: false` and the placeholders use `Screen`. Overlays: `BottomSheet`, `useToast()` (ToastProvider in AppRoot). Start Metro with `npm.cmd start`, then run `npm.cmd run android:mock -- --device <serial>`. C09 test harness: `npm.cmd run e2e:android` / `e2e:phone` (Detox, 5 auth flows + 2 screen-shell flows), `npm.cmd run storybook` (Storybook mode), render tests via `renderWithProviders` (see the Student CLAUDE.md commands).

## Next (after the current card)
C45 → C46 (real contract, still on mock data), then C47–C51 live (needs the gateway URL and accounts), then C52–C55 testing and signed release. Run only what the card adds (CONVENTIONS "Testing"); one full Detox run per app in C52.

## Blockers / open questions
- **Skipped for now (ADR-051):** 7 endpoints the backend will build later (both Homes, badges, class agenda, agenda reminders, assessment edit/delete) → C56 when they ship. They block nothing else. 6 more are parked (Help, support, reports ×2, exam grading ×2). Lists: API-DRIFT §2a/§2b.
- **Firebase (C39): file received 2026-12-18.** Use `Frontend Repos/google-services (6).json`: it has our 3 app ids. `(4)` and `(5)` are incomplete. **C39 stays open until the backend team sends test pushes** from the console (they have access, we don't). The user forwards them the tokens and 10 messages; the tokens are never written in a repo. They stop working if an app is uninstalled or signed out: then read the new ones from logcat (`[push] token`, mock builds).
- **Backend answers received 2026-12-18** (API-DRIFT §9). Only the 7 endpoints of §2a are still expected; the rest is dropped or stays mocked (ADR-054). The backend code is cloned in `Frontend Repos/Apex-School-Backend` (read-only, ADR-055); Phase 7 runs it locally, so C47 can start without a URL. Deployed: `https://apex-school-backend.onrender.com` is the API, not the gateway (API-DRIFT Q2): ask for the gateway's URL and accounts. Live homework creation stays off until the backend sends `subjectId` (Q3).
- **"Confirm with the backend" notes below (C13–C37):** `API-DRIFT.md` now answers most of them. When the two disagree, `API-DRIFT.md` wins.
- C38 leftover: the teacher release APK is built but not installed on the phone.
- C37 (ADR-045): confirm with the backend the teacher shapes of #57–#67, #109/#110, #112 (our additions: `PaperStatus` toUpload|awaitingReview|approved, swap/approval values, `SwapRequest.replacementName`, `TeacherExamDetail` classId/termId/hasAnswerKey, report rows `rate`/`label`, `PublishExamResponse`/`AutoGradeResponse` = `{status}` only), our codes `NOT_DRAFT`, `NOT_PUBLISHED`, `NOT_MCQ`, `EXAM_INCOMPLETE`, `SWAP_PENDING`, `SWAP_CLOSED`, `RATE_LIMITED` (3 support requests an hour), 422 where the spec says 400 on #63/#112, and a swap clash with the colleague's own duty (not modelled). O-1 stays open: #67 submissions are always empty and #78 says "not ready". Not done: the exam timetable header has no term subtitle ("1st term exams · 26 Nov – 4 Dec", the teacher response has no session); mentions on #79 are translated on the phone (`common.mention.*`) like the other screens; swap and upload sheets have no offline guard; the swap/upload approvals happen in the CMS (not modelled). Review the AR/FR wording of `examsT.*`, `invig.*`, `reportsT.*`, `helpSupport.*` and the six new `errors.*`.
- C36 (ADR-044): confirm with the backend the teacher shapes of #88/#89/#20 (our additions: `TeacherConductNote` studentId/studentName/classId/className/acknowledged/replySent, the #89 response = the created note, `AnnouncementCreateResponse {id,status,recipientCount,publishedAt}`, `scheduledAt` null = now), our code `CLASS_NOT_ASSIGNED` (403) on all three, and 422 field errors. Conduct categories are one hard-coded English list (should come from the CMS, shown as-is). Review the AR/FR wording of `announce.*`, `conductTeacher.*`, `newConduct.*`, `news.sentByMe…`, `classAgenda.addSheet.remark*`. The remark tone (Positive/Concern) maps to categories Participation/Behaviour: confirm with the school. Not done: only the "All" chip has a count.
- C35 (ADR-043): confirm with the backend the teacher shapes of #81–#85 (our additions: `ClassMaterial.date/period`, `notificationStatus` on the post response, `firstSeenAt` as an ISO instant; `forClass` filtered to the teacher's own subject), our code `CLASS_NOT_ASSIGNED`, and 422 field errors where the spec says 400. Open from the audits: periods are P1–P7 on the phone (confirm the bell schedule), no offline guard on the post/manage sheets, upload progress is a spinner state, the "Hidden" tag has no own accessibility label, agenda and lesson-log material counts stay static in the mock. The prototype viewer's "Seen by n/N" footer button is not built (Seen-by opens from the row).
- C34 (ADR-042): confirm with the backend the teacher shape of #74 (our additions: entry `lessonId/teacher/mine/laterToday/subjectCode`, homework `givenOn/subject`, remark `studentName`), our codes `NOTHING_TO_REMIND`, `TOO_MANY_REMINDERS`, `NOT_HOMEROOM`, `LESSON_NOT_FINISHED`, and the `lessonLog.list` extras (`group`, `subject`, `subjectCode`). #64 has no signer name (the spec item has none) and no "Message parent" (no endpoint). #63's student remark waits for C36 (conduct). One ESLint warning left (`EntryRow` opacity token). Review the AR/FR wording of `classAgenda.*` and `lessonLog.*`.
- Backend contract (2026-12-11, ADR-026/027): the gateway's real host and port are unknown (`API_BASE_URL` placeholder `http://localhost:5000`, no `/api`, no `/v1`). Ask whether empty lists come back as `[]` or `null` (we assume `[]`).
- ✅ Machine and Student scaffold are done (C03). Phone `RRCWA00ENVP`: run `adb -s RRCWA00ENVP reverse tcp:8081 tcp:8081` after each reconnect.
- O-3: payment gateway not chosen. Checkout uses the stub `services/cardGateway.ts`, which refuses outside mock mode (ADR-034).
- O-1: teacher exam answers have no data source. Grading shows "not ready" (C37).
- Contrast (ADR-009/015): badge text and subject codes are fixed in C10 by new `…On` tokens and `onSubjectFor()` (ADR-015, confirm with design). Still open: light `textMuted`/`bg` 4.27:1, parent accent/accentSoft 2.9:1, En subject code 4.47:1.
- Review the AR/FR wording of the C10 `common.*` strings (showPassword, hidePassword, readOnly, required, optional, charCount, badgeCount, saving).
- Detox: after the emulator run, Jest printed "did not exit one second after the test run" (tests passed). Minor; check with `--detectOpenHandles` some time.
- Mention wire values are assumed (`excellent | veryGood | good | pass | belowPass`, ADR-010). Confirm with the backend when grades endpoints land (C2x).
- Assumed shapes to confirm with the backend (ADR-012): cms `sidebar` groups, `help.officeHours: string[]`, the parent-home `forChild`/`recentActivity` item fields, and our auth error codes.
- Auth error codes are our proposal (ADR-012/013): the spec gives login statuses only. `loginErrorKey()` maps a bare 401/403 so sign-in reads right either way. Confirm the codes with the backend.
- Review the AR/FR wording of `errors.FILE_TOO_LARGE` / `errors.FILE_TYPE_NOT_ALLOWED` (C06) and of the C08 `auth.*`, `drawer.*` and auth `errors.*` strings.
- Storybook mode: Storybook's own status-bar strip stays white in dark mode (its UI, not ours). Minor.
- C11: review the AR/FR wording of `states.*`, `common.helpSupport`, `common.dismiss`. Confirm the Toast's inverse status icon colours (ADR-016) with design.
- C11 leftovers: OfflineBanner has no "reconnecting" state (C50); `Screen` with `scroll={false}` can't drive the header's scrolled shadow (expose `onScroll` when a FlatList screen needs it).
- C12 contrast (ADR-009 gap, design-auditor): KPI tile labels (caption `onAccent` on `translucentOnAccent`) are ~2.6:1 in light mode (teal) / ~2.5:1 (coral). Same family as white-on-accent 3.3:1; confirm with design (or a subtler tile fill).
- C12: review the AR/FR wording of `home.hero.*`, `home.quickAccess.*`, `home.child.*`, `drawer.profile`.
- Jest: one run in C12 printed an unexplained `● Console` block (all tests passed; not reproduced on the next run). Check with `--verbose` if it returns.
- Storybook mode logs ~130 Reanimated "Dependencies should only be used on the web" warnings (tagged `Stack`, not our code). Minor.
- Emulator: after many relaunches the display can hang black (Detox: "root has no window focus"). `adb -s <serial> emu kill` and rerun; Detox boots a fresh AVD.
- Server errors without a known code show a generic message: 409 needs its own `errors.*` keys in those cards. (402 → `PAYMENT_DECLINED` since C26, 423 → `ACCOUNT_LOCKED` since C08.)

- C13 to confirm with the backend (ADR-019): the `NotificationType` list and the `target.screen` → drawer-key map.
- C13 not done: "Student email" label/placeholder copy, Home language button screen-reader text, no 429 case in the forgot-password mock, parent school-wide unread rows in the mock badges. Review AR/FR wording of `auth.forgot*/reset*`, `home.*`, `timeline.*`, `notifications.*`.
- C14 to confirm with the backend (ADR-020): calendar role rules (students: no `meetingBooked`/`feeDue`; parents: child rows tagged, school-wide rows once; teachers: school rows + invigilation + own bookings), the 62-day range cap, 400 when S/P omit `studentId`. Mock gaps: no staff-only events, no lesson cancellations/substitutions; teacher handler keeps the first lesson if two overlap (seed is clash-free, guarded by `mocks/__tests__/seed.test.ts`).
- C14 design: confirm the `eventMeeting` indigo token (ADR-020). Accent-on-accentSoft tags (Now, Today, today cell) are ~3:1 (same ADR-009 family).
- C14 follow-ups: Home "Rest of today" doesn't show the online lesson / Join (P4 Bi is online since C14's seed alignment); `qk.calendar` must be invalidated by booking and fee-payment mutations (C2x); server labels (breaks) stay in the old language after a switch until the week refetches (labels come from the CMS, ADR-020).
- C15 to confirm with the backend (ADR-021): optional `subjectCode` (+ `subject`/`late` on agenda homework), `examSessionItemId` vs `id`, `weekOf` any day → its week, exam rules without `description`, `nextExam: null` vs omitted, `FileRow.studentIds` access for signature images. `ExcuseStatus` lifecycle: ADR-033.
- C15: `react-native-calendar-events@3.0.0-alpha.1` is an alpha (pinned): re-check at C39 / before release. Remind me is a stub until C39 (notifee). Arabic `exams.minutes` has no dual/plural forms (`exams.inDays` fixed in C23; wording review). Review AR/FR of `agenda.*`, `attendance.*`, `exams.*`.
- Detox APKs are per architecture: run `npm.cmd run e2e:build` before an emulator run and `e2e:build:phone` before a phone run (an arm64 APK crashes on the x86_64 AVD, C14). C16: `run-android` on the phone also overwrites `app-debug.apk` with an arm64 build → every Detox flow fails at launch (`libreactnative.so` not found) until `e2e:build` is re-run.
- C16 to confirm with the backend (ADR-022): the #31 `submission` shape, detail extras (`subject`, `subjectCode`, `teacherUserId`, `maxScore`, `feedbackBy`), always-present `reminderSentAt`/`feedbackBy` (null = none), a max number of files per hand-in (we cap at 5, the mock accepts any).
- C16 not done: handed-in files are listed but can't be opened (viewer with materials); no header search on #12 (prototype button has no behaviour); the teacher push on a late hand-in isn't modelled (C33/C39). Review AR/FR wording of `homework.*`, `attachments.*`; AR/FR and dark of #12/#13 checked only through tests, not by eye.
- C17 to confirm with the backend (ADR-023): nullable `generalAverage`/`mention`/subject `average` before the first published mark, `trend` = past terms only, conduct/effort as the mention enum, `attendance` as a formatted line, `subjects[].code` on #50, the 503 code (`RENDER_TIMEOUT` is ours). Mention wire values are still the ADR-010 assumption.
- C18 to confirm with the backend (ADR-024): revision `subjects[]` / textbooks `items` shapes, optional `subjectCode`/`category`/`contentType`/`sizeBytes`, `nextBefore` = a date (null at the end), library 403 for non-students.
- C18 not done: mock videos have no playable file ("Couldn't play this video"); no PDF/slide thumbnail strips, no video seek-drag or "Up next"; slide-row direction for Arabic decks; no auto-load when the first page doesn't fill the screen; no download progress label on library books; report-card PDFs still open outside the app (mock link is not a real file); the mock's parent "for your child" count is shared between guardians; hidden materials are not filtered (C35). Review the AR/FR wording of `materials.*`, `viewer.*`, `library.*`.
- C19 to confirm with the backend (ADR-025): optional attachment `contentType` (else the kind comes from the extension), `badge.tone` = the StatusBadge tones, `cta.targetScreen` = a drawer key (unknown → no button), conduct `by.role` `teacher|office`, `grade: ''` = not graded yet, a teacher's default feed also lists their own scheduled posts.
- C19 not done: conduct subtitle has no class ("1st term · 2026–2027 · EB9 B" in the prototype); no star icon in the conduct hero (HeroCard has no icon prop); the news "School" tag uses the info tone (no accent StatusBadge tone); cedar glyph size in the avatar uses `iconButtonIcon + space[1]` (no layout token); `formatAgo` still lives in NotificationRow (move to `utils/dates`); FR register: student strings mix "tu" and "vous" across the app (C19 uses "tu"). Review the AR/FR wording of `conduct.*`, `news.*`.
- C20 to confirm with the backend (ADR-028): hub contract (groups joined server-side on connect, payload shapes, `isMine` worked out by the app), our error codes (`NOT_A_TEACHER_OF_CLASS`, `NOT_A_PARTICIPANT`, `MESSAGE_TOO_LONG`, `RATE_LIMITED`, 404 for an unknown thread), `nextBefore` = a message id, `with`/`canStart` `subjectCode`, #25 counted in the 30/min limit. Ask for an Idempotency-Key on #25: a retried first message can be stored twice.
- C20 not done: the live hub was never run against a server (mock only); the teacher inbox (C29); no typing/online indicator or read ticks (not in the spec); the mock's parent/teacher `messages` badges are now computed from threads (seed numbers in `state.ts` are unused for that key). Review the AR/FR wording of `messaging.*` and `errors.NOT_A_TEACHER_OF_CLASS/NOT_A_PARTICIPANT/MESSAGE_TOO_LONG`. Keyboard: the chat uses `KeyboardAvoidingView behavior="padding"` on Android too (edge-to-edge); checked on the phone, revisit if a device shows a gap.
- Detox on the emulator: Gboard can open a "Try out your stylus" sheet over the app on `typeText`; C20's flow uses `replaceText`.
- C17 not done: "Notify me" is an in-memory stub until C39 (notifee); the PDF opens in the system viewer via `Linking` (in-app viewer: C18 C60); the #17 school address line is missing (not in the #50 snapshot). Review the AR/FR wording of `grades.*`, `reportCards.*`, `errors.RENDER_TIMEOUT`.
- C21 to confirm with the backend (ADR-029): `contacts[]` = `{name, relationship, phone}`, a receipt reference on the fee item, whether `phone` can be null, `officeHours` list or string, the change-password error codes.
- C21 not done: no 429 in the change-password mock. The user reviewed the AR/FR wording of C21, including "vous" in the French `errors.*`: fine as is.
- C22: a running online lesson shows "Now" and hides Join, as in the prototype. The user chose to keep it for now (2026-12-13).
- C22 not done: the design-auditor was not re-run after the last fix round. Minor: photo viewer pan limits, sheet content goes blank while closing, `reportCards.list` testID used twice, the "Period 1" wording for TalkBack needs a look, "Add all exams" has no busy guard, conduct text lacks `isoRanges`, missed lessons on pages not loaded yet can't be jumped to, chat notifications open the list and not the thread. Review the AR/FR homework wording.
- C23 to confirm with the backend (ADR-031): a short form of the parent's name ("Mr. Haddad"; we show `displayName`), and whether a `forChild` meeting is already booked (one neutral tint for now).
- C23: review the AR/FR wording of `home.parent.*`, `home.child.*`, `drawer.parentLine`.
- C24: Omar's map-exercise remark is 10 Nov in the agenda and 11 Nov in Conduct (the agenda remarks are their own seed, not read from the conduct notes as spec #72/#87 say).
- C24 not done: a teacher who is also a parent (no such seed user): `announcements.ts` ignores `studentId`, and `attendance.ts` would return `pendingAlerts` for a student they teach; the second parent (`u-202`) has no seeded `newMaterials`/`pendingSlips` badges; "Message teacher" finds threads on the first page of the list only (else a toast); Fees has no "Switch child" card (prototype). A native reader should check the AR/FR parent wording (`*_parent`, `messaging.teacherNotFound`) and the French strings made neutral.
- C25 to confirm with the backend (ADR-033): `ALREADY_SIGNED`, `ALREADY_ACKNOWLEDGED`, `NOTE_CLOSED` (409), `NOTHING_TO_SIGN` (422); signing several days is all or nothing; `Idempotency-Key` on #91 (and #25, which has none yet); extra response fields in the screen examples (#71, #91); `warning`/`detention` as agenda remark types.
- C25 not done: the mock opens a new signature image to the uploader, the student and the guardians only, class teachers come with the teacher agenda (C34); an archived conduct note can't be shown (no seed flag). design-auditor and contract-checker were not re-run after the fixes. A native reader should check the AR/FR wording of `signature.*`, `agenda.sign.*`, `attendance.reason.*`, `reportCards.sign.*`, `conduct.answer.*`.
- C26 to confirm with the backend (ADR-034): **a fee must be locked while its payment is in progress** (else a retry with another card can charge twice); how a repeated `Idempotency-Key` answers while the first request is still running; our codes (`PAYMENT_DECLINED`, `ALREADY_PAID`, `SLIP_ALREADY_ANSWERED`, `SLIP_DEADLINE_PASSED`); `pendingCount` and slips past their deadline; `signedAt`/`signedBy` on a declined slip; a signature image on slips; no endpoint removes a saved card.
- C26 not done: the pending payment key is lost when the app restarts; the Student fees Detox file was not run after `FeesScreen` changed (Jest covers it); contract-checker and design-auditor were not re-run after the fixes.
- C27 to confirm with the backend (ADR-035): the fields of `myBookings[]`; `meetingEvent: null`; both parents share a child's booking; `BOOKING_CLOSED` and `MEETINGS_STARTED` (409); `titleFr`, and which types carry a `titleAr`; an `Idempotency-Key` on #102; a maximum length for `purpose` (we cap at 200).
- C27 not done: design-auditor and contract-checker were not re-run after the fixes; `MissedClassCard.tsx` still uses `isoParts` without the rtl flag (check its Arabic line order); unselected `SegmentedControl` text is 4.02:1 in light mode (ADR-009 family). A native reader should check the AR/FR wording of `meetings.*` and `documents.*`.
- Detox: the emulator's adb connection sometimes drops for a moment (logcat: `adbd … connection terminated: write failed`) and the running flow fails with "unexpectedly disconnected" or "listener not found" (4 times in C27). Not the app: rerun the file. Cause unknown; try a cold boot.
- Detox and the keyboard: the emulator hides the on-screen keyboard, so flows never see a covered field. To check one: `adb shell settings put secure show_ime_with_hard_keyboard 1` and `stylus_handwriting_enabled 0`, then undo both.
- C28 to confirm with the backend (ADR-036): `MEDICAL_REVIEW_OPEN`, `PICKUP_DUPLICATE` (409); the `medicalUpdateRequest` shape; `emergencyContacts` vs `contacts`; duplicate rule; max lengths (80); `acknowledgedBy`/`acknowledgedAt` on the #50 detail (the #17 parent signature cell shows the state only).
- **Open (product), C28:** TalkBack users can't draw a signature, so they can't sign the agenda, report card or slips. Accept the typed name when a screen reader is on, or send them to the office? (ADR-036.)
- C28 not done (design audit, minor): KPI "1st term average" label, RecentActivity `message` type, ChildCard accent tone, `news` in WITHOUT_CHILD, dead `paused` code; AgendaScreen `useRole` comments, calendar subtitle, homework "Message {teacher}"; attendance `present` derivation, SubjectMarksSheet first name, "Signed" vs "Acknowledged", SignaturePad hint clipped at 200 %, ADR-032 comments; NewDocumentSheet Arabic title + fee in one Text, meeting/document icon tiles, chat subtitle class, composer placeholder, no-document-types callout, meetings date format; remove has no busy cue beyond the disabled ✕, AddCardForm placeholders, ParentProfile children → #40 link. The design-auditor was not re-run after the fixes. Review the AR/FR wording of `childProfile.*` and the `*_parent` strings.
- Detox: run on **one** emulator (user's request, C28): `$env:DETOX_EMU='emulator-5554'; npx.cmd detox test -c android.emu.running <files>` after `npm.cmd run e2e:build` and `node scripts/detox-stage-apks.js`. A full-suite run takes longer than one 10-minute tool call: run file by file. An emulator that keeps crashing in `RenderThread` (SIGSEGV) after many runs: kill it and cold-boot (`-no-snapshot-load`).
- C29 to confirm with the backend (ADR-037): #108 extras (`subjectCode`, `isHomeroom`); nullable `classAvg`/`mention`/`nextTime`/`nextPeriod`; `filter` = grade code (400 otherwise); `CLASS_NOT_ASSIGNED`; what `todayAttendance` means (day status vs this period) and its values; `termLabel` with the year on #107 only; #16 `teacher` block shape; a `subjectCode` on #16 `todaysClasses[]`; the 403 code for non-teachers.
- C29 not done: student sheet shows #108 data only (guardian, average, conduct, "Message parent" need C33/C35 endpoints); Attendance and Announce class actions hidden until C30/C36 add their keys; "Needs attention" shows title-only rows (no prototype subtitles, invigilation or exam-paper rows: not in #16); grade chips show the code only ("EB9", the prototype has "EB9 · Brevet"); mock `nextTime` is the seeded Monday slot. The design-auditor was not re-run after the fixes. A native reader should check the AR/FR wording of `home.teacher.*`, `teacherClasses.*`, `classDetail.*`, `settings.roleTeacher`.
- C30 to confirm with the backend (ADR-038): may a teacher set `excused`; `minutesLate` on GET entries and its 1–60 bounds; `alertsSent` on the PUT response; `FUTURE_PERIOD` (422); do updates alert again (we alert only on a change to late/absent); `alreadySubmitted` vs #16 `attendanceSubmitted`; partial PUTs; a past period not on the class timetable.
- C30 not done: leaving the roll call with unsaved marks doesn't ask first; the design-auditor and contract-checker were not re-run after the fixes (no blocking findings in the first run); full `npm test` not run (Teacher phase: card files only, 147 green). A native reader should check the AR/FR wording of `rollCall.*` and `common.attendance.*` (minutes late, period "حصة"/"H").
- C32 to confirm with the backend (ADR-040): #50 T `edit` nested vs the spec's top-level fields (and `subjects[].counted`, numeric attendance); our codes `NOT_HOMEROOM`, `COMMENT_REQUIRED` (422 field errors), `MARKS_NOT_PUBLISHED` (per subject; the mock checks the class), `ALREADY_SUBMITTED`; whether a subject teacher may submit; 503 on the teacher PDF; comment limit 500; `termId` of another term; `subjectId` format.
- C32 not done: design-auditor leftovers (Lates tile and attendance summary line, school header on the student card, the pass mark 10 decided on the phone in two places, chevron on checklist rows); the Detox spec was last run before the conduct/effort dropdown and quick-comment change (Jest covers it; re-run `e2e/report-cards.e2e.ts` next time an emulator is up); full `npm test` not run (Teacher phase: card files only). A native reader should check the AR/FR wording of `reportCardsTeacher.*`, `common.choose/selectHint`.
- The phone build overwrote `android/app/build/outputs/apk/debug/app-debug.apk` with arm64 in the Teacher app too: run `npm.cmd run e2e:build` before the next emulator Detox run (the staged copy from C29 is still x86_64).
- C33 to confirm with the backend (ADR-041): the teacher variant of #31 (we use a second registry entry `homework.teacherDetail`, same path), `submittedCount` including marked work, `lateCount` on #32 (the list row can't show "N late" without it), codes for a mark out of range / redo without a hand-in / nobody pending (409 `NONE_PENDING`), the 429 limit, max lengths (feedback and reason 500, title 120, mark 100), whether the teacher opens hand-in files through `/files/{id}`.
- C33 not done: no reminder toggles (student and parent are always both reminded, as the prototype); no 429 in the mock; the design-auditor was not re-run after the fixes; the status pill and "On time" tile are worked out on the phone (as the prototype's `hwTag`); archived (redo) hand-in files can't be opened; the detail subtitle's class name waits for the classes query; due-date list could shift at midnight while the sheet is open. A native reader should check the AR/FR wording of `homeworkReview.*`.
- Detox: `adb shell input text` into a field is a quick way to test typing on the phone; read the text back with `uiautomator dump` (our package only). Never screenshot the phone (it can show the user's other apps).

## State snapshot
| Area | Status |
|---|---|
| Planning docs | done (C01) |
| Reference extracts / SCREEN-MAP | done (C02): 30 reference files, 79-row SCREEN-MAP |
| Shared foundation (theme, i18n, API, mocks, auth, nav) | done: theme (C04), i18n/RTL/dates (C05), API core (C06), mock backend (C07), auth + session + navigation shell (C08: Keychain session, AuthProvider, roleGate, AppRoot, RootNavigator, AuthStack, createRoleDrawer). Test harness (C09: RNTL + `renderWithProviders`, Detox launch args, Storybook decorator) |
| Component library | 66 / 67 catalogue entries (C30: C26 AttendanceStatusPicker, C67 RollCallRow, `minus` icon) (C01–C05, C07–C67), each with a story and a render test. Plus `SelectField` (C32, dropdown; uncatalogued) and the uncatalogued P4 gradebook pieces (C31: `ScorePill`, `AssessmentRow`, `StudentAverageRow`; `pencil`/`trash-2` icons). Plus `Text`, `Icon`, `CedarMark` (+ `logo` mode), `LanguageSheet` and the `Screen` wrapper (+ `hero` / `collapsedHeader`) |
| Student app | scaffolded (C03), fonts (C04), i18n (C05), mocks (C07). C08: `App.tsx` = `<AppRoot role drawer={StudentDrawer} />`, 18 drawer keys → placeholders. C09: Detox (emulator + phone, 5 auth flows), Storybook mode, RNTL. C10: `react-native-haptic-feedback` installed + Jest mock. C11: `@react-native-community/netinfo` 12.0.1 + Jest mock, `e2e/states.e2e.ts`. C12: drawer on DrawerMenu, `e2e/states.e2e.ts` drawer case. C13: Home, Notifications, Sign in + forgot/reset sheet; `skl-student` intent filter (APK rebuilt). C14: Timetable + Calendar wired in `StudentDrawer`, `e2e/timetable-calendar.e2e.ts`. C15: Agenda, Attendance, Exam timetable wired; `react-native-calendar-events` 3.0.0-alpha.1 + Jest mock (APK rebuilt), `e2e/agenda-attendance-exams.e2e.ts`. C16: Homework wired; `react-native-image-picker` 8.3.0 + `@react-native-documents/picker` 12.1.0 + Jest mocks (APK rebuilt), `e2e/homework.e2e.ts`. C17: Grades + Report cards wired (reportCards has the #17 detail route), `e2e/grades-reportcards.e2e.ts`, launch arg `stubExternal`. C18: Materials + Library wired, viewer route in materials/library/homework; `react-native-pdf` 7.0.5, `react-native-blob-util` 1.2.0, `react-native-video` 6.20.0 + Jest virtual mocks (APK rebuilt), `e2e/materials-library.e2e.ts` (5/5), launch arg `stubDownload`. C19: Conduct + School news wired (news has the viewer route), `e2e/conduct-news.e2e.ts` (3/3); HomeHero menu button top-aligned with language/bell. C20: Messages + Chat wired (messages has the chat route); `@microsoft/signalr` 11.0.0 (plain JS, no APK change), `e2e/messaging.e2e.ts` (3/3). typecheck, lint and 785 Jest tests are green; checked on the phone C21: Fees, Settings (+ Profile detail), Help wired, `appVersion` passed to AppRoot (`src/config.ts`, keep equal to the Gradle versionName), `e2e/profile-settings-fees.e2e.ts`; no new native library. C22: hardened; `e2e/empty.e2e.ts` + `e2e/errors.e2e.ts`, 55 Detox flows, 846 Jest tests; release APK (46 MB, mock) runs on the phone without Metro. |
| Parent app | scaffolded (C23): `lb.edu.alarz.skl.parent`, Detox (emulator; phone config copied, not run), Storybook mode (not opened yet), 22 drawer keys. Real: sign-in, #04 Home, #39 Child switcher. C24: 17 shared sections wired, `ParentProfileScreen` (#33), `e2e/shared-screens.e2e.ts`; Detox 20/20, Jest 884; mock release APK on the phone. C25: five signing and reply sheets, `e2e/signing.e2e.ts`; Detox 26 flows, Jest 916. C26: checkout and slips in `src/features/`, `e2e/fees-slips.e2e.ts`; Detox 32 flows, Jest 953. C27: meetings and documents in `parent-services`, `e2e/meetings-documents.e2e.ts`; Detox 38 flows, Jest 986. C28: child profile (#40/#41), design audit fixes, `e2e/{child-profile,empty,errors}.e2e.ts`; Detox 48 flows (9 files), Jest 1011; mock release APK on the phone |
| Teacher app | scaffolded (C29): `lb.edu.alarz.skl.teacher`, Detox (emulator, `android.emu.running`), 20 drawer keys (10 real incl. hidden `attendance`, rest placeholders). Real: sign-in, #04 Home, #48 My classes, #49 Class detail, #50 Roll call (C30), #51–#55 Gradebook (C31), #56–#57 Report cards (C32), #58–#61 Homework review (C33), #62–#66 Agenda and lesson log (C34), #27/#28/#67–#69 Materials (C35), #70/#71 Conduct notes (C36) + shared screens. C36: School news "Sent by me" + #11 New announcement (shared `NewAnnouncementSheet`), #63 student remark. `e2e/{auth,home-classes,roll-call,gradebook,report-cards,homework,agenda,materials,conduct-announcements,conduct-announcements-states}.e2e.ts` (29 flows), Jest `src/features/__tests__/{homeClassesFlows,rollCallFlows,gradebookFlows,reportCardsFlows,homeworkFlows,agendaFlows,materialsFlows,conductAnnounceFlows}.test.tsx` (45); debug build on the phone (C32 checked there) C37: #19/#72–#79 (`src/features/exams`, `src/features/reports`; drawer keys `examTimetable`, `exams`, `reports` are real) and #38 Contact support (shared Help sheet, teachers only); Detox `e2e/exams.e2e.ts`. |
| Backend contract | 101 of our 117 endpoints exist (new: `config.cmsPublic`), 16 do not (7 pending, 6 parked, 3 direct-API-only from C42: cards, deleteCard, document download); 11 more exist that we don't use (API-DRIFT, 2026-12-18). Core aligned in C40; modules in C41–C42 (C43–C44 next) |
| Endpoints registered / mocked / live | 119 / 119 / 0 (fully typed; 119 = the 112 spec endpoints + `homework.teacherDetail` (ADR-041) + 3 direct-API-only (C42) + `agenda.createEntry` and `homework.delete` (C43)) |

---

## Log (newest first)

### 2026-12-19 · C44 Contract, exams and swaps (done)
- Shared: swaps are duty for duty (ADR-061): `requestSwap/updateSwap` send `replacementDutyId`, reason ≤ 1000; new `mySwaps`, `swapDetail`, `decideSwap {approved, revision}`, `cancelSwap`; `exams.update` (PUT, draft only); `exams.create` answers `{id, status}`. Paper status `pending|awaitingReview|approved|rejected` + `rejectionReason`; exam detail `reviewedAt/reviewApproved/rejectionReason`, files = ids, no `hasAnswerKey`; publish needs paper and key for every type. Errors `EXAM_CONFLICT` / `EXAM_FORBIDDEN` replace `SWAP_PENDING`, `SWAP_CLOSED`, `NOT_DRAFT`. Push targets `invigilations` / `swap-requests` open the exam timetable.
- Mock: duties for u-302/u-303, an incoming request for Ms. Khoury (`swap-in-1`), a rejected paper (`ex-s1pc`), texam-2 reviewed and rejected, texam-3 has paper + key. Hooks `useMySwaps`, `useDecideSwap`, `useCancelSwap`; `useCreateExam` edits a draft when given `examId`.
- Teacher: exam timetable has a third tab "Swaps" (`SwapRequestsPanel`: accept, refuse, edit, cancel); `SwapSheet` picks colleague then their duty; `CreateExamSheet` edits a draft (class locked, files only as a pair); exam detail has Edit, the school's review result and a disabled Publish until both files exist; rejected paper shows the reason and "Upload again".
- Checks: `typecheck` (app + e2e) clean, lint 0 errors (1 old warning in `EntryRow`), Jest 189 suites / 1213 tests, then the registry test (124 entries) fixed. Detox on the emulator: `e2e/exams.e2e.ts` 6/6 (swap with a duty, accept in the Swaps tab, create + publish, reports, help, empty). Metro must be running (`npm.cmd start`) and `adb reverse tcp:8081 tcp:8081` set, else the app never answers.
- **Not verified on a device:** editing a draft (exam detail → Edit exam → Save changes). Jest passes (`examsFlows`, `teacherExams`), but in Detox the Save tap never reached the handler, so the Edit step was left out of the e2e flow. Check it on the phone first; if Save does nothing, look at the `BottomSheet` footer slot when the sheet sits on a pushed screen.
- Open: swap responses have no names (API-DRIFT Q15), so cards show duties only; the teacher push `exams` still opens the exam timetable, not Exams. contract-checker and design-auditor skipped (final pass). AR/FR wording of `invig.swaps.*`, `invig.swap.*`, `invig.paper.*`, `examsT.detail.review*` to review.
- Next: C45 Switch off the missing endpoints (`/start-task C45`).

### 2026-12-19 · C43 Contract, teacher modules (done)
- Shared: `classCourseId` through every class route and query key (one row per class + subject; mocked `subjectId`, ADR-052); gradebook `editToken` (409 `SCORE_CONFLICT`), CSV export (`text` endpoint flag, `services/exportFile.ts`); flat report-card teacher fields; homework `subjectId`, attachments (new file purpose `homework`), `homework.delete`; `agenda.createEntry` (#63 in one call) and student-targeted notes; lesson log (range < 31 days, no group/subject); conduct list `{items}` + create `{id, notificationStatus}`; slim material shapes; roll call periods 1–8 and `ATTENDANCE_NON_SCHOOL_DAY` / `ATTENDANCE_ROSTER_MISMATCH`. Error codes renamed to the backend's. See ADR-060.
- Teacher: every picker, list and sheet keys on `classCourseId`; Subject dropdowns (New homework, Add entry, Log lesson); a bulletin comment box per subject on a two-subject class; homework detail shows attachments and Delete; Add entry saves in one call.
- Seed: Ms. Khoury also teaches Physics in S1 B (Home reads "Mathematics · Physics & Chemistry", 4 classes); S1 B Monday changed to avoid a clash.
- Checks: `typecheck` (app + e2e) clean, lint 0 errors (1 old warning in `EntryRow`), Jest 189 suites / 1203 tests; Detox on the emulator: homework 3/3 plus agenda, gradebook, report-cards, home-classes, materials, conduct-announcements 15/15 (needed `e2e:build`: the staged APK predated Firebase). Phone checked by the user; two fixes from that: S1 B bulletin needed both subject comments, and duplicate keys for S1 B in the report-card chips and exam class dropdown.
- Open: the exam create sheet still posts `classId` (C44 owns exams); roll call "Today's classes" still opens by class, not course (the contract is per class). contract-checker and design-auditor skipped (final pass).
- Next: C44 Contract, exams and swaps (`/start-task C44`).

### 2026-12-18 · C42 Contract, parent services and finance (done)
- Shared: fees on `amountUsd/paidAmountUsd/remainingAmountUsd/isOverdue` (status unpaid, partial, overdue, paid), cards `expMonth/expYear/cardholderName`, save card with name and "make default" (Visa and Mastercard only), payment rules (`IDEMPOTENCY_KEY_REUSED`, `ALREADY_PAID`), slips (`isPastDeadline`, `createdFee.amountUsd`), meetings (`mode`, booking window, `slotEndTime`; the booking sheet picks in person or online when the event offers both), document requests (short type names, server labels, `estimatedDays`, delivery method, `hasReadyPdf`), profile contacts `fullName`, no `requestedAt` on the medical review. `fees.cards`, `fees.deleteCard`, `documentRequests.download` added as `available: false`; the Documents screen shows Download in mock builds only. History rows have no receipt button; `ReceiptSheet` removed (ADR-059). 7 new error codes with EN/AR/FR text.
- Mock: Omar's bus fee is part paid (120 of 440, totals unchanged), Maya's art fee is overdue (due 10 Nov, her next due is 10 Nov), empty values left out.
- Checks: `tsc` clean in Parent/Student/Teacher; lint 0; Parent Jest 186 suites, 1177 tests green; Postman export 117 requests. Detox on the emulator: Parent `fees-slips` 6/6 pass (needs `e2e:build`, `detox-stage-apks`, `DETOX_EMU`, Metro + `adb reverse`; the first run after a cold Metro times out at launch). `meetings-documents` and `child-profile` also pass (10 tests).
- Not done: see ADR-059 (card removal screen, `PAYMENT_IN_PROGRESS` in the mock, slip emergency phone/note fields, AR/FR review). contract-checker and design-auditor skipped (final pass).

### 2026-12-18 · C41 Contract, student and parent shared modules (done)
- Shared (+ small Teacher fix): subject-code lookup (ADR-058); homework detail on the new shape with the teacher's attachments and hand-in files in the viewer (`homework.viewer`); calendar `endDate`/`category`/`location` with multi-day events (month dots, list, "Until"); announcements without `badge`/`cta`; notifications with the 11 backend categories, optional `target`, free-JSON params, slips/meetings/documents/invigilation links; materials with flat revision `items` and no `subjects`/`teacher`/`pages`; agenda homework rows without `subject`/`late`; grades with `calculationStatus` notice, absent assessments and label mentions; attendance `approved` status, optional `rate`, `excuseDecisions` type; report cards with free-text conduct/effort and nullable fields; student exam timetable without `subjectCode`. Messaging needed only the `subjectCode` drop (the teacher `studentId` rule was already in the mock).
- Checks: `tsc` clean in Shared/Student/Parent/Teacher; lint 0 errors; Jest all green (Student 180 suites, Parent 186, Teacher 189). Detox on the emulator: 7 Student files, 25 tests pass (calendar test now expects the 3 Dec trip first); checked on the phone by the user; no Parent Detox flow; contract-checker and design-auditor deferred to the final pass (user, 2026-12-18): cover the C41 modules then; AR/FR wording of `grades.calc.*`, `grades.sheet.absent`, `calendar.until/category`, `homework.sheet.teacherFiles` needs a native reader.
- Not done: no screen for `homework.history[]` or `excuseDecisions[]` (typed and in the mock only); the mock still sends `null` for some empty keys on grades/report cards (types accept both).

### 2026-12-18 · C40 Contract core (done)
- Shared only. Missing and `null` alike: types `?: T | null` (all modules), `== null` checks, mock option `omitNulls` (ADR-056). Idempotency keys on `homework.create` and `agenda.addNote` (`useAttemptKey`: same body, same key). `Refresh-Attempt-Id` on refresh, one retry on 503 `REFRESH_RETRY_UNAVAILABLE` without signing out. `fieldErrors()` reads 400 `INVALID_FIELDS` and 422.
- Error codes renamed and added in EN/AR/FR (API-DRIFT §6), mocks use them. `ACCOUNT_DISABLED` + `NO_ROLE` → `ACCOUNT_FORBIDDEN`. Left for C44: `NOT_DRAFT`, `SWAP_*` → `EXAM_CONFLICT`.
- `/cms/config` normaliser, `/cms/config/public` + `usePublicConfig`, `useBellSchedule`. `available: false` flag (ADR-057). Settings renders the notify keys the server sends. E.164 was already checked everywhere (C21/C28); the mock now answers 400 `INVALID_FIELDS`.
- Checked: Jest Student + shared 1122, Parent 41, Teacher 55; typecheck of the 3 apps; lint 0.
- Definition of done not met: design-auditor and contract-checker not run, no Detox flow run (no new screen), AR/FR/dark of the Settings rows not checked by eye.
- Not done: `conduct.reply` keeps its Idempotency-Key (the backend does not use one; harmless). Mock 422s are still 422. AR/FR wording of the 18 new `errors.*` to review.

### 2026-12-18 · C39 Push notifications (in progress)
- Native setup in all three apps: Firebase 27.2.0, `react-native-notify-kit` 10.11.0 (notifee is archived, ADR-053), `firebase.json`, cedar icon, accent colour.
- Shared: `services/push.ts`, `services/notifications.ts`, `features/push/` (registration, foreground/background, tap routing), `navigation/useOpenTarget.ts`; `localReminders.ts` now schedules real notifications. `stubPush` launch arg.
- Changed from the plan after the contract-checker: login sends the real push token, not `null` (the backend probably requires it; question added, API-DRIFT Q14). The mock refuses a token of another account (403 `DEVICE_FORBIDDEN`).
- Checked: Jest 1105 (Student + shared), Parent 41, Teacher 55, typecheck, lint; the Student debug APK builds (29 min, new native libs).
- Phone (RRCWA00ENVP, Android 17): standalone mock release APKs of the three apps installed; each gets a push token. "Remind me" in Student works and the alarm is scheduled (18:00 the evening before, up to 1 h late).
- Bug found on the phone and fixed: notify-kit accepts only a hex colour, not `@color/…`, so reminders and the pushes we show ourselves failed. `registerPushBackground(role)` now sets the role accent. The Jest mocks now run the library's own validators (Jest runs as iOS, so the Android one is called directly). Re-run after the fix: Jest 1105 / 41 / 55, typecheck, lint of Student + shared.
- Parent got no token on its first run, cause unknown; the new build gets one in 2 s. A failed token request is only retried on reconnect or restart.
- Gap: in Teacher, the targets `Homework` and `Grades` open Notifications (its drawer keys are `homeworkReview` and `gradebook`). Map them once the backend names its screens (API-DRIFT Q5, C51).
- Emulator: `e2e/push.e2e.ts` 2/2. Its first run failed because the launch-arguments library already parses JSON, so `stubPush` is now read as an object (dev code only). The permission prompt appeared in all three apps on the phone.
- Not done: test pushes in foreground / background / killed (icon and colour are checked then). AR/FR wording of `push.*`, `exams.reminderBody`, `reportCards.notifyBody` to review.
- End checks, per app: Jest 1105 / 41 / 55, typecheck, lint (0 errors; 1 warning in Teacher).
- Next: C40. When the test pushes pass: C39 `[x]`, P64 complete.
- Run Jest or typecheck for one app at a time: the shared `node_modules` link points to one app only.

### 2026-12-18 · Replanning after the backend delivery (docs only, no code)
- Compared all 113 registry entries and their types with `APIs_INFO/` (snapshot `4a52396`): new `API-DRIFT.md` (missing endpoints, new endpoints, field and error-code changes, 12 questions). From the docs only, not a live server; partial examples are marked **verify**.
- Main findings: 13 endpoints not implemented (both Homes, badges, class agenda, reports, help…); empty keys are left out, against ADR-027; homework create needs a `subjectId` teachers cannot get; scores need an `editToken`; swaps are duty for duty and approved by the colleague in the app; old receipts have no id; teachers cannot review excuses.
- `google-services (3).json` does not match our app ids (ADR-048).
- PLAN: Phases 6–8 rewritten, cards C39–C55. ADR-047–050. Updated: CLAUDE.md, API-LAYER, ARCHITECTURE, ANDROID-SETUP, CHAT-PLAYBOOK, `start-task`, `contract-checker`, TRACKER-STATUS.
- Tracker check against the task texts: P63 (filters) and P65 (detail view) were not fully covered; P63 goes back to In Progress. P14, P23, P24 have gaps too (C46).
- Later the same day: the backend will build 7 of the 13 missing endpoints, no date (request: `BACKEND-MISSING-APIS.md`). ADR-051: those 7 are skipped until then (new card C56), the other 6 are parked, C45 shrinks to switching all 13 off.
- Firebase file checked: `google-services (6).json` has our 3 app ids, C39 is unblocked.
- Next: C39, then C40.

### 2026-12-18 · C38 Teacher hardening ✅
- 6 design-auditors in parallel (home/classes/roll call, gradebook/report cards, homework/agenda, materials/conduct/announcements, exams/reports/help, shared screens/drawer): 0 blockers. Fixed (ADR-046): `Screen` `top` slot (Exam timetable tabs, Reports chips, Conduct class select stay in error/empty), teacher copy for sign-in, Messages, News and Notifications empty states (`_teacher` keys, EN/AR/FR), Home today-row hint, Seen-by error mapping and "Seen" label, grading submissions error, `/20` via i18n.
- New Detox files `e2e/empty.e2e.ts` and `e2e/errors.e2e.ts` (all teacher sections; Conduct/News keep theirs). Full Teacher Detox on one emulator: 13 files, 43 flows pass (a cold boot was needed after the emulator degraded; `attendance` is a hidden key, so it is not walked).
- Tests: Teacher typecheck 0, lint 0 errors (1 old warning), Jest 1131 (one run had 71 load failures, the rerun 1 flaky `useLastShown` that passes alone); new `Screen` `top` test.
- Mock release APK built (`android/app/build/outputs/apk/release/app-release.apk`). Not installed: the phone was not connected. Install with `adb -s RRCWA00ENVP install -r <apk>` and go through the checklist (200 %, TalkBack, Arabic dark).
- Not done (minor, from the audits): bulletin editor has no school/term block; AssessmentDetail footer flashes in while the term check loads; no offline guard on mutation sheets (bulletin, score, assessment, swap, upload); Home silently hides subject chips if `classes` fails; `LessonLogScreen` and Reports tone are computed on the phone; `TeacherConduct` counts lack `formatNumber`/`isoLTR`; `PostMaterialSheet` sends date/period for non-lesson sections; no per-student avatar in Seen-by; `CreateExamSheet` paper/key errors never set; exam detail files do not open; student/parent Detox not rerun (shared change is additive). design-auditor not re-run after the fixes.
- Next: C39.

### 2026-12-18 · C37 Exams, invigilation, reports and support (teacher) ✅
- All 14 remaining endpoints typed and mocked (113 registered, 113 mocked, 113 typed): #57–#67 (+#56 teacher shape), #109/#110, #112. Types in `api/types/exams.ts` (teacher part), `reports.ts`, `help.ts`; handlers `examsTeacher.ts`, `invigilation.ts`, `reportsTeacher.ts`, `help.ts` (+contactSupport); seed `seed/examsTeacher.ts`; hooks in `features/exams/api.ts`, `features/reports/api.ts`, `features/help/api.ts`; `qk.exams/invigilation/reports`; six new error codes; Postman examples (teacher caller); `postman.test` count 99 → 113 and its "unmocked entry" check removed (none left).
- Teacher repo: `ExamTimetableTeacherScreen` #19/#72 (one Screen, two tabs: no remount), `UploadPaperSheet` #73 (two PDFs), `SwapSheet` #74 (new or edit pending), `ExamsScreen` #75, `CreateExamSheet` #76, `ExamDetailScreen` #77 (Publish / Grade submissions / gradebook link), `ExamGradingScreen` #78 ("not ready", auto-grade for a published MCQ), `ReportsScreen` #79 (class chips, attendance bars, distribution, ranking, export). Shared: `ContactSupportSheet` #38 on `HelpScreen`.
- Phone check (Dana, RRCWA00ENVP, release mock APK): invigilation buttons centred, the swap line became a full-width bar, exam subjects no longer chopped (time moved under the subject; class moved under the exam title). Rest OK.
- Fixed: field testID `createExam.title` collided with the sheet's own title (renamed `createExam.name`); i18n JSON files keep their original line endings (edited by text, not re-serialised).
- Checks: typecheck and lint clean (0 errors, 1 old warning), full Teacher Jest 182 suites green, `examsFlows` 8/8, shared `teacherExams.test` green, Detox `exams.e2e.ts` 5/5 on `emulator-5554` (the existing Metro on 8081 served it).
- ADR-045. contract-checker: 0 blocking. design-auditor: 2 blocking fixed (physical `align="right"`, tab remount) + the cheap should-fix items.
- Next: C38 Teacher hardening.

### 2026-12-17 · C36 Conduct and announcements (teacher) ✅
- #88/#89/#20 typed and mocked (99 mocked, 113 registered). Types in `api/types/conduct.ts` / `announcements.ts`, hooks `useConductForClass`, `useCreateConductNote`, `useCreateAnnouncement` (uploads first), `qk.conduct.forClass`. Mocks: `forClass` (own notes + notes about homeroom students), `create` (unshifts the note, so parent/student lists and badges update), announcements `create` (scheduled posts hidden from students/parents, `recipientCount`), `errors` scenario answers 403 `CLASS_NOT_ASSIGNED`. Postman regenerated (113 requests, 99 examples).
- Teacher repo: `TeacherConductScreen` #70 (class select, type chips, student line), `NewConductNoteSheet` #71 (notify toggle follows the type). Shared: `NewAnnouncementSheet` #11 (classes, Students/Parents, files, schedule), `SchoolNewsScreen` teacher variant (All / Sent by me tabs, "+" action, scheduled tag; the tabs stay when a tab fails), `AnnouncementCard` scheduled badge. Class detail "Announce" tile opens the sheet; #63 gets the optional student remark (closes the C34 item).
- Phone check (Dana, RRCWA00ENVP): the note type is now a dropdown (the four segments wrapped "Detention"); the quick topic chips are gone from Add entry (kept in Log lesson). Rest checked OK.
- Fixed: sheet testIDs must not be `<x>.title` (renamed `announceSheet`, `newConductSheet`); keepPreviousData race in the Sent by me test.
- Checks: typecheck and lint clean (0 errors, 1 old warning), Jest `conductAnnounceFlows` 9/9 + shared and Student/Parent regression green, Detox `conduct-announcements.e2e.ts` 2/2 and the states spec (empty, errors) green on the emulator. Phone check: checklist given in chat.
- ADR-044. contract-checker: 0 blocking (fixed: own scheduled posts leave the default feed). design-auditor: 0 blocking; error/retry states in both sheets and the news tabs added afterwards.
- Next: C37 Exams, invigilation, reports and support (teacher).

### 2026-12-17 · C35 Materials (teacher) ✅
- #81–#85 typed and mocked (96 mocked, 113 registered). Types in `api/types/materials.ts` (`ClassMaterial`, `CreateMaterialRequest/Response`, `UpdateMaterialRequest`, `MaterialViewsResponse`), hooks in `features/materials/api.ts` (`useClassMaterials`, `useCreateMaterial` uploads first, `useUpdateMaterial`, `useRemoveMaterial`, `useMaterialViews`), mock `handlers/materialsTeacher.ts`; a hide or delete also leaves the student feeds, the "new" count and the file link (`handlers/materials.ts`, `files.ts`).
- Teacher repo `src/features/materials`: MaterialsPickerScreen (drawer root), ClassMaterialsScreen #27 (tabs, seen bars), PostMaterialSheet #67, ManageMaterialSheet #68, SeenBySheet #69, ClassMaterialRow; Class detail has a Materials action; the shared viewer opens as a teacher preview (no view recorded, "Preview · …" subtitle).
- Fixed from the device runs: shared `BottomSheet` now uses `stackBehavior="push"` (a dropdown opened inside a sheet closed the sheet and stuck open; also affected New homework's due date); sheets need a footer from the start (gorhom adds none later); a field's testID must not be `<sheet>.title`/`.close`; end-of-video Replay/Next centred; lesson days read "Mon 16 Nov"; periods P1–P7; picker accepts video. Fixed a broken line in C34's `agendaFlows.test.tsx` (typecheck and Jest failed on it).
- Checks: typecheck and lint clean (0 errors, 1 warning), full Jest 177 suites green, Detox `materials.e2e.ts` 3/3 and `homework.e2e.ts` 2/2 on the emulator, phone checked by the user.
- ADR-043. contract-checker: 1 blocking (`notificationStatus`, fixed). design-auditor: 0 blocking; nits listed in Blockers.
- Process: the emulator needed two restarts; the second used `-wipe-data` by mistake (test AVD only). Student and Parent were not re-run after the BottomSheet change.
- Next: C36 Conduct and announcements (teacher).

### 2026-12-17 · C34 Class agenda and lesson log ✅
- #74–#78 typed and mocked (91 mocked, 113 registered). Types `api/types/agenda.ts` (teacher part) and `api/types/lessonLog.ts`; hooks `features/agenda/teacherApi.ts` (`useClassAgenda`, `useAddAgendaNote`, `useRemindUnsigned`) and `features/lessonLog/api.ts` (`useLessonLog`, `useSaveLesson`); handlers `agendaTeacher.ts` and `lessonLog.ts`. A saved lesson or note shows in the student's and parent's agenda (`db.lessonLog`, `db.agendaNotes`).
- Teacher repo `src/features/agenda`: AgendaPickerScreen (drawer root), ClassAgendaScreen #62, AddEntrySheet #63, SignatureSheet #64, SignaturesPanel, EntryRow, LessonLogScreen #65 (drawer root), LessonRow, LogLessonSheet #66. Class detail has an Agenda action. #63 sends only the filled parts (lesson, homework, note) and never resends a part that went through.
- Fixed after the audits: `signatures` is `ClassSignatures | null` (key always present, ADR-027); "Log lesson" toast when the form is not ready; the homework toggle follows its text; "Remind this parent" moved out of the Callout so it spans the sheet; footer button id `signatureSheet.done` (the sheet's own X owns `.close`). Postman: 5 new samples as teacher, `period` sample var; the "unmocked" example is now `conduct.forClass`.
- Checks: typecheck, lint (0 errors, 1 warning), 175 suites / 1075 tests pass, Detox `agenda.e2e.ts` 2/2 on the emulator, phone checked by the user.
- ADR-042. contract-checker: 1 blocking (fixed). design-auditor: 0 blocking; nits partly applied (listed in Blockers).
- Next: C35 Materials (teacher).

### 2026-12-17 · C33 Homework review ✅
- #31 T, #32, #33, #35–#38 typed and mocked (86 mocked, 113 registered: `homework.teacherDetail` is a second entry on #31's path because the teacher shape differs). Types in `api/types/homework.ts`, hooks in `features/homework/api.ts` (`useClassHomework`, `useTeacherHomework`, `useStudentSubmission`, create / review / redo / remind), `qk.homework.{forClass,teacherDetail,studentSubmission}`, mock `handlers/homeworkTeacher.ts` (`db.homework` is now a mutable copy of the seed; reviews, redos (archived into history) and reminders show on the student side), seed hand-ins for 6 EB9 B roster students on hw-371, `files.get` opens hand-ins for the class's teacher. Postman: teacher example callers.
- Teacher repo `src/features/homework`: HomeworkPickerScreen (drawer root), ClassHomeworkScreen #58, HomeworkDetailScreen #60, NewHomeworkSheet #59 (due date dropdown of the next 10 school days), ReviewSheet #61 (files → Material viewer, history, mark, three general quick comments, Return / Update, Ask to redo with a reason, Remind for one student), HomeworkRow, HomeworkStudentRow, `homeworkTag`. Class detail's Homework / New homework tiles open #58 in the classes stack.
- Fixed after the phone check: quick marks removed; quick comments reduced to Well done / Please redo / Show all your steps; class-card subject name no longer squeezed to "M…" (`ProgressRow` `stackMeta`); shared `BottomSheet` footer is now a stable component (it remounted on every keystroke); `TextField`/`TextArea` keep typed text in local state so a late re-render can't overwrite it (`useBufferedText`); testIDs `newHomework.name` and `reviewSheet.dismiss` no longer collide with the sheet's own title / close.
- ADR-041. contract-checker: nothing blocking. design-auditor: 2 blocking (skeleton and retry in the review sheet, avatar size token) fixed, nits partly applied (listed in Blockers).
- Tests: Jest `homeworkFlows` (6), shared `teacherApi` (7), registry 112 → 113 (one shared path allowed) and Postman 86; full `npm test` 173 suites / 1059 tests green, typecheck and lint clean; Detox `homework.e2e.ts` 2/2 on the emulator. Checked on the phone (fast typing works).
- Next: C34 Class agenda and lesson log.

### 2026-12-17 · C32 Report-card checklist and bulletin editor ✅
- #53–#55 typed and mocked (79 mocked): types in `api/types/reportCards.ts` (`ClassReportCards`, `ReportCardEdit` on the #50 snapshot for teachers, `UpdateCommentsRequest`, `SubmitReportCardResponse`), `qk.reportCards.forClass`, seed `mocks/seed/teacherReportCards.ts` (EB9 B: Aya/Karim/Rana approved, Omar/Tala commented), handler `mocks/handlers/teacherReportCards.ts` (+ `termLabels.ts`; teacher branches in `reportCards.ts` detail/pdf), hooks `useClassReportCards`/`useUpdateComments`/`useSubmitReportCard`.
- Teacher repo: `src/features/reportCards` (ReportCardsPickerScreen, ClassReportCardsScreen #56, BulletinEditorScreen #57, ReportCardRow, QuickComments, statusTone, routes). Drawer `reportCards` = picker; #56/#57 are detail routes of the `reportCards` and `classes` stacks; Class detail "Report cards" opens #56.
- New shared `SelectField` (dropdown: field frame + bottom-sheet list, story + test). Marks table, ring and facts reuse the student report-card layout (tabular columns, tone colours).
- After the phone check: status tiles in two rows of two; conduct/effort side-by-side dropdowns; quick comments SET the box (chip selected, tap again clears) instead of appending.
- ADR-040. contract-checker: nothing blocking (minor items recorded). design-auditor: nothing blocking; the cheap should-fix items applied (results header and columns, testID fallback, spinner), the rest listed in Blockers.
- Tests: Jest reportCardsFlows (4), shared teacher.test (7), SelectField (3), Postman count 76 → 79; typecheck and lint clean; Detox `report-cards.e2e.ts` 2/2 on the emulator (before the dropdown change). Checked on the phone.
- Next: C33 Homework review.

### 2026-12-16 · C31 Gradebook and assessments ✅
- #41–#48 typed and mocked (76 mocked): types in `api/types/grades.ts`, `qk.gradebook`, seed `mocks/seed/gradebook.ts` (4 assessments × EB9 B / EB9 A / S1 B; EB9 B reuses Omar's `asm-88/71/94/99`; class averages kept at 13.9 / 12.6 / 14.4), handler `mocks/handlers/gradebook.ts` (`db.gradebooks`, weighted /20 averages, absent ≠ 0; writes through to `db.grades` and `db.classStats`; publish adds "Grades posted" notifications). Hooks `features/gradebook/api.ts`. 8 new error codes in EN/AR/FR.
- Shared components: `ScorePill`, `AssessmentRow`, `StudentAverageRow` (the P4 "score entry" / "gradebook table"); `assessmentTypeColors`, layout token `scorePill`, `pencil`/`trash-2` icons.
- Teacher repo: `src/features/gradebook` (GradebookPickerScreen, ClassGradebookScreen #51, AssessmentDetailScreen #54; StudentBreakdownSheet #52, AssessmentSheet #53, ScoreSheet #55; routes). My classes / Class detail open the gradebook in the classes stack. `ClassCard` takes a `testID`.
- ADR-039. contract-checker: 1 blocking (missing error strings) fixed + minor items. design-auditor: nothing blocking; 4 should-fix applied (Arabic mark isolate, unknown = locked, edit sheet not reset by refetch, weight ≥ 1) + edit subtitle and pull-to-refresh on #54.
- Tests: the Teacher flows test renders a sheet only while presented, with its footer (the gorhom mock shows neither). Postman test count 68 → 76; client/registry tests' untyped example moved to `agenda.forClass`.
- Checks: typecheck + lint clean; card Jest 29 suites / 254 tests (shared touched) + Teacher flows 14; Detox `gradebook` 2/2 on emulator-5554 (one failure in the main flow, gone on rerun); checked on the phone (RRCWA00ENVP), all good.
- Open: backend confirmations in ADR-039. Next: C32 Report-card checklist and bulletin editor.

### 2026-12-16 · C30 Roll call ✅
- #69/#70 typed and mocked (68 mocked): `RollCall*` types + `MINUTES_LATE_*` in `api/types/attendance.ts`, `qk.attendance.rollCall`, handlers in `mocks/handlers/attendance.ts` (`db.rollCalls`; 403 `CLASS_NOT_ASSIGNED`, 422 `FUTURE_PERIOD` from the bell times, duplicates 400; a save sets the day status only from the first period, marks the Home slot done, adds parent alerts + notifications for newly late/absent seed students, returns `alertsSent`), hooks `useRollCall`/`useSaveRollCall`.
- Shared components: C26 `AttendanceStatusPicker` (P/L/A/E radio pills, `…On` fill + `surface` letter, minutes stepper) and C67 `RollCallRow` (changed/saved states); `minus` icon; tokens `layout.attendancePill`, `rollCallNameMin`. Strings `rollCall.*`, `common.attendance.*`, `errors.FUTURE_PERIOD` in EN/AR/FR.
- Teacher repo: `src/features/attendance` (RollCallScreen, TodayClassesScreen, routes); drawer key `attendance` (hidden); Class detail's Attendance action opens `classes.rollCall`.
- ADR-038. contract-checker and design-auditor: nothing blocking; should-fix items applied (day status, duplicates, lesson time from today's list, Arabic isolates, server `alertsSent`, vertical hitSlop). Postman test count fixed (64 → 68, stale since C29).
- Checks: typecheck + lint clean; card Jest 147 tests; Detox `roll-call` 2/2 on emulator-5554; checked on the phone (RRCWA00ENVP), all good.
- Open: see Blockers (C30 lines). Next: C31 Gradebook and assessments.

### 2026-12-16 · C29 Teacher foundation, home and classes ✅
- Teacher app scaffolded as a renamed copy of Parent (`lb.edu.alarz.skl.teacher`, `SklTeacher`, `skl-teacher://`, same lockfile, `npm ci`); first emulator build 19m 33s. CLAUDE.md commands filled in.
- #107/#108 typed and mocked (66 mocked): `api/types/teacherClasses.ts`, `mocks/handlers/teacherClasses.ts` (today/all/grade filter, `termId`, 403 `CLASS_NOT_ASSIGNED`), roster seed `mocks/seed/rosters.ts` (28/26/24, roster-only rows), hooks `features/teacherClasses/api.ts`, `CLASS_DETAIL_ROUTE`.
- Shared: `TeacherHomeScreen` + `NeedsAttentionList`; Settings "Teacher · email"; 6 icons; StatTiles `centered`; HomeHero greeting ≤ 2 lines (shrinks); greeting uses "Ms. Khoury" (`shortTitleName`). Strings `home.teacher.*`, `teacherClasses.*`, `classDetail.*` in EN/AR/FR.
- Teacher repo: `src/navigation/TeacherDrawer.tsx`, `src/features/classes` (MyClassesScreen, ClassDetailScreen, ClassCard, StudentSheet, attendanceBadge).
- ADR-037. contract-checker and design-auditor: nothing blocking; their should-fix items applied.
- Checks: typecheck + lint clean; card Jest 17 suites / 92 tests; Detox `home-classes` 4/4, `auth` 8/8 on emulator-5554. Checked on the phone (RRCWA00ENVP); user asked for 3 tweaks (stat value cut off, 3-line greeting, centred stats), all fixed.
- Open: see Blockers (C29 lines). Next: C30 Roll call.

### 2026-12-15 · C28 Child profile and Parent hardening ✅
- #40 Child profile (health, emergency contacts, pickups, ask the nurse for a review) and #41 Authorise a person. #104–#106 typed and mocked (64 mocked). Parent repo: `src/features/child-profile`. Shared: `features/profile/api.ts` hooks, `IconButton` `soft` + `tone`, `KeyValueCard` `stacked`, `personInitials`.
- Hardening: 5 design-auditors in parallel; 1 blocker (parent sign-in read "school email") and ~35 findings fixed (drawer header → profile, no Join for parents, calendar rows open their screen, agenda Sign one day / "Sign today", conduct 409, #17 parent signature cell, bidi in a11y labels). Minor ones listed in Blockers.
- contract-checker (profiles): nothing blocking. `/code-review`: 3 bugs in the new screens, fixed with render tests (sheet closed then 400, two quick removals, child switch).
- Tests: Parent typecheck/lint 0, Jest 1011/1011. Student typecheck/lint 0, Jest 971/971 (before the last string was added). Detox: all 9 Parent files on one emulator, 48 flows (`empty`, `errors`, `child-profile` new); `android.emu.running` added. A flaky fees test (`submittedAt` with "987") fixed.
- Mock release APK installed on the phone; the user went through the checklist (incl. 200 %, TalkBack, Arabic dark) and the review fixes: fine.
- Decisions: ADR-036. Open (product): signing with TalkBack.
- Next: C29.

### 2026-12-14 · C27 Meetings and document requests ✅
- #44 Parent–teacher meetings, #45 Book a slot (book, move, cancel with a confirmation, a clash across children), #46 Document requests (both children), #47 New request. Five endpoints typed and mocked (#98–#102). No new native library.
- Parent repo: `parent-services/screens/{Meetings,Documents}Screen`, `components/{BookSlotSheet,NewDocumentSheet,DocumentRequestCard}`. Shared: `SlotGrid` (C25), `features/{meetings,documentRequests}/api.ts`, `SegmentedControl` `kind="radio"` and `disabled`.
- Mock: Calendar meeting rows and Home's meeting row are worked out from the bookings.
- Fixed, all sheets: the keyboard covered the focused field (found by the user on the phone) → `BottomSheet/useSheetKeyboard.ts`. Fixed, Arabic: lines of joined parts were laid out left to right → `isoParts(text, true)`.
- The user's decision: the school certificate shows its official Arabic name in every language.
- contract-checker: nothing blocking. design-auditor: two blocking (Arabic reading order), fixed. Neither was re-run.
- Tests: Jest Parent 986/986, typecheck and lint 0. Student: full Jest 956/956 before the keyboard fix, then its sheet and flow tests (105). Detox on the emulator: full Parent suite 37/38 (one adb drop, passed on rerun) before the keyboard fix; after it the meetings file 6/6 and all 6 fees flows, over two runs (adb drops).
- The user went through the phone checklist, and again after the keyboard fix: fine.
- Decisions: ADR-035.
- Next: C28.

### 2026-12-14 · C26 Fees, checkout and permission slips ✅
- #30 Fees for parents (tabs, pay all or a selection), #31 Checkout (saved cards, add a card, declined, unknown outcome), #32 receipt after paying, #42 Permission slips, #43 Sign a slip, plus Decline with a confirmation. A signed paid slip adds its fee.
- Parent repo: `src/features/checkout`, `src/features/parent-services`. Shared: `features/fees/api.ts` (`usePayFees`, never pays twice), `features/slips/api.ts`, `services/cardGateway.ts` (stub), `utils/card.ts`, `isOutcomeUnknown()`. Four endpoints typed and mocked (#93, #94, #96, #97). No new native library.
- Shared behaviour: `BottomSheet` moves the focus to a title that changes while open; `InvoiceRow` boxes give a light haptic.
- Mock: slip badge, Home slip row, Home fees and calendar fee dues are counted from the data (Omar's slips 1 → 2).
- contract-checker: nothing blocking. design-auditor: one blocking (cut-off deadline badge), fixed. Most others fixed; neither was re-run.
- Tests: Jest Parent 953/953, Student 937/937, typecheck and lint 0 in both. Detox on the emulator: full Parent suite 32/32; Student fees file not run.
- The user went through the phone checklist (EN/AR/FR, dark, large text): fine.
- Decisions: ADR-034.
- Next: C27.

### 2026-12-14 · C25 Parent signing and replies ✅
- Five sheets: #23 Sign the agenda (one day or "Sign all"), #24 View signature, #26 Excuse, #18 Acknowledge report card, #21 Reply to a conduct note, plus Acknowledge on #20. Lists, Home and badges refresh after each (`api/refresh.ts`).
- New: `SignaturePad` (C16) + `services/signatureImage.ts` (PNG on send), `useMounted`, `Callout` `action`, `Button` `size="S"` and `outline`. No new native library. Five endpoints typed and mocked (#52, #71, #73, #90, #91).
- Seed: Maya has two days to sign. Home `lastUnsigned` and the student agenda badge are counted from the signatures.
- Fixed, whole app: Hermes has no `Intl.PluralRules`, so Arabic plurals were wrong on devices. `i18n/pluralRules.ts` and all six Arabic forms, with tests.
- Fixed, Parent and Student: `apk:mock` packaged an old JS bundle after a shared-only change (Gradle input added).
- contract-checker and design-auditor: no blocking finding; the main ones fixed, the rest are in Blockers.
- Tests: Jest 916/916, typecheck and lint 0 in both apps. Detox on the emulator: full Parent suite 26/26, then only the signing file again (6/6) after the last changes; Student agenda file 4/4 (not the full Student suite).
- The user went through the phone checklist: fine. Their change: small Reply and Acknowledge buttons on the conduct cards.
- Decisions: ADR-033.
- Next: C26.

### 2026-12-14 · C24 Shared screens in the parent variant ✅
- All shared screens work in the Parent app for Omar and Maya. `useStudentScope()` gives the student, `ChildGate` holds a section until there is an active child, the header names the child.
- Parent-only parts: days to sign, late arrivals to explain, signature/acknowledge states, "Message teacher" (`teacherUserId` param on Messages), chats about the child, `ParentProfileScreen`, parent copy through i18next `context`.
- A notification about the other child switches to that child first; an unlinked child gives a toast.
- Mock: four parent badges and the Home agenda row are counted from module data (Omar's agenda badge 2 → 1). Maya has homework, a thread, revision, textbooks, agenda topics. "Ms. Abi Nader" was cut to "Ms. Nader": fixed. No new endpoint or library.
- contract-checker and design-auditor: no blocking finding; most others fixed, the rest are in Blockers (C24 lines). Neither was re-run.
- Tests: Jest 884/884, typecheck and lint 0 in both apps. Detox on the emulator: Parent 20/20, Student homework + messaging + agenda 10/10 (not the full Student suite). The user checked Omar, Maya, the notification switch, Arabic and dark on the phone: fine.
- Decisions: ADR-032.
- Next: C25.

### 2026-12-14 · C23 Parent foundation ✅
- Parent app scaffolded from the Student configs (`SklParent`, `skl-parent://`), installed on the phone next to Student. `ParentDrawer.tsx`: 22 keys in four groups.
- Shared: `useActiveChild()` + `ActiveChildProvider` (kept in `skl.user`), `ChildSwitcherSheet` (#39), `ParentHomeScreen` (#04) with `ForChildList` and `RecentActivityList`. `createRoleDrawer({ childSwitcher: true })` resets every section on a switch.
- Seed: fuller rows for Omar and Maya; Maya's fee name, meeting, slip and conduct badge now agree across screens. No new endpoint or library.
- Fixes: the "Signed in" toast covered the last child's card, so a tap there hit the toast (opening the switcher now hides it). design-auditor: no blocking finding, 6 others fixed (nameless hero card, Arabic countdown order and plurals, ChildCard at large text and with whole averages, skeleton delay). The auditor was not re-run.
- Tests: Jest 867/867 (run in Parent and in Student), typecheck 0, lint 0 in both. Detox on the emulator: full suite 14/14. The user went through the phone checklist (both children, restart, drawer, AR/FR, dark, large text): fine.
- Decisions: ADR-031. Open: see Blockers (C23 lines). `contract-checker` not run (no endpoint changed).
- Next: C24.

### 2026-12-13 · C22 Student hardening ✅
- Audit: 5 design-auditor subagents over all Student screens; findings fixed in shared (large-text layouts, TalkBack labels/order, sheets hide the screen behind them, error states). `/code-review` medium: 7 findings, all fixed.
- Toast: content and sticky footers move clear of it (`useToastInset`), opening the drawer puts it away. Keyboard "next" moves between password fields.
- **Bug found late:** links with params (Agenda → lesson/homework, a homework notification) opened the section but never the item, because params stopped at the drawer route. Fixed with `openDrawerKey` (`navigation/openDrawerKey.ts`); the Class materials jump now measures the card. Seed `ntf-2` pointed to a homework that didn't exist.
- A week, month or tab that fails keeps the arrows/tabs on screen (`useLastShown`); queries fail at once offline instead of pausing.
- Tests: Jest 846/846, typecheck 0, lint 0. Detox at normal text: 53/55 in the full run, the other 2 passed after a test-only fix (a row asked to be 100% visible). At 200% text the Student flows pass, run file by file over several builds (`empty` and `errors` only at 100%).
- Release APK: `npm.cmd run apk:mock`, installed on the phone, starts without Metro. The user checked the links, TalkBack, dark Arabic and PDF zoom on the phone: fine.
- Decisions: ADR-030. Open: see Blockers (C22 lines).
- Next: C23.

### 2026-12-12 · C21 Profile, settings, help and fees (student) ✅
- API: `fees.forStudent`, `fees.receipt`, `profiles.student` typed, mocked and hooked (`features/fees/api.ts`, `features/profile/api.ts`); `useChangePassword`. Fee seeds match the home summary (guarded by `seed.test.ts`).
- Screens: `FeesScreen` + `ReceiptSheet` (read-only, no Pay), `StudentProfileScreen`, `EditProfileSheet` (phone only), `SettingsScreen`, `ChangePasswordSheet`, `HelpScreen`. Components: SettingsGroup (C66), InvoiceRow (C64, `selected`/`onToggle` ready for C26), AppearanceSheet, FaqRow.
- Auth: biometric lock on cold start (`services/biometrics.ts`, state `locked`, `LockScreen`); `passwordChanged()` leaves without a logout call.
- Fixes: two switches saving together no longer overwrite each other; a failed save flips back at once (the refetch was awaited); `+961 …` keeps its `+` on the left in Arabic (LRM in `TextField`). Number ranges in Arabic server text are isolated (`isoRanges`).
- Reviews: contract-checker no blocking finding; design-auditor 1 blocking, fixed (the lock screen now scrolls) + most minors.
- Tests: Jest 829/829, typecheck 0, lint 0; Detox on the emulator: C21 7/7, auth 8/8, home 4/4 (the other flows were not re-run). The user checked the fingerprint, Arabic phone field, fees, password change, dark/AR/FR on the phone. Postman: 47 examples.
- Decisions: ADR-029. Open: see Blockers (C21 lines). `app-debug.apk` is the phone (arm64) build: run `e2e:build` before the next emulator run.
- Next: C22.

### 2026-12-11 · C20 Messaging and SignalR (student) ✅
- §6f typed (`api/types/messaging.ts`) + registry, query keys (`messaging.conversations/conversationsAll/messages`), mock handlers with role rules, cursor, read marking, Idempotency-Key replay, 30/min 429 (`mocks/handlers/messaging.ts`, seed `seed/messaging.ts`: Khoury 1 unread, Daccache; Fadi ↔ Khoury for C24/C29). Every role's `messages` badge is now computed from the threads.
- SignalR: `api/signalr.ts` (`chatHub()`: live `@microsoft/signalr` 11.0.0 client or the mock hub `mocks/realtime.ts`), `features/messaging/realtime.tsx` (ReceiveMessage → thread cache + list, ConversationRead → list, BadgesChanged → badges, reconnect → refetch), mounted in `createRoleDrawer`, `stopChatHub` on logout.
- Hooks `features/messaging/api.ts`: `useConversations`, `useMessages` (`before` cursor, always refetched on open so the server marks it read), `useChatOutbox` (key per message, retry, rate-limited 60 s, first send starts the thread).
- Components C62 ConversationRow (+ `ChatAvatar`, `formatChatStamp`), C63 ChatBubble, C20 ChatComposer; `plus` icon, `layout.chat` tokens. Screens `MessagesScreen` (+ "Message a teacher" sheet) and `ChatScreen` (day lines, inverted list, contact header); `messaging.*` in EN/AR/FR + 3 error codes.
- Tests: messaging hooks/hub (15), components (8), AppRoot flows (4), Detox `e2e/messaging.e2e.ts` 3/3. contract-checker and design-auditor: no blocking findings (fixes applied: 44-pt retry target, pill minHeight, Send label). Postman: 44 examples.
- Phone fix: a reply that arrived after leaving the chat stayed unread on reopen (30 s staleTime skipped the read fetch) → `refetchOnMount: 'always'` + a regression test with the app's query client.
- Decisions: ADR-028 (messaging assumptions, hub contract). Teachers only (prototype group/classmate threads dropped). SignalR 11.0.0 instead of 8.x.
- Open: see Blockers (C20 lines). Next: C21.

### 2026-12-11 · Backend contract alignment (no card): no versioning, null for empty values
- **No versioning (ADR-026):** the backend team says calls are `/auth/login` and the gateway adds `/api`. Registry paths were already version-free; only the base URL changed: `utils/env.ts` default `http://localhost:5000`, Student `.env*`, Postman environments + `buildCollection.ts`, API-LAYER/ARCHITECTURE, contract-checker, CLAUDE.md.
- **Null, not omitted (ADR-027):** the backend sends `null` for unset values. 95 optional response fields in `api/types/*` are now `T | null` (request/query types keep `?`; `StudentHomeResponse` parent keys are null for students). Hooks accept `studentId: string | null`. Screens pass `x ?? undefined` to component props; `!== undefined` checks on API data became `!= null` (ExamRow, ReportCardRow, ScoreRing, HomeworkCard, GradesScreen, AttachmentDropzone). Mock handlers/seeds send every key; tests check `null` instead of "absent". Postman re-exported.
- **Docs:** API-LAYER §4 and contract-checker rule flipped from "omitted, not null" to "present and null".
- **Checks:** typecheck 0 errors, lint 0/0 (546 files), 758 Jest tests green. Not checked on the phone (no visual change expected).
- **Open:** gateway address; `[]` vs `null` for empty lists; required fields (`room`, `location`) stay non-null until the backend says otherwise.
- **Next:** C20 Messaging and SignalR (unchanged).

### 2026-12-11 · C19 Conduct notes and school news ✅
- **Screens (shared):** #20 `ConductScreen` (HeroCard grade + StatTiles summary, chips All N / Positive / Concerns / Warnings filtered on the phone, footer by role), #10 `SchoolNewsScreen` (infinite feed by `total`, attachments → `news.viewer`, CTA → drawer key when known). Wired in `StudentDrawer`.
- **Components:** C55 `ConductNoteCard` (start-side tone bar, type tag, Parent notified, parent Acknowledge/Reply behind optional callbacks for C24/C25), `AnnouncementCard` (cedar logo for school posts, initials for staff, tag/badge, highlight, attachment rows, CTA). Stories + render tests (incl. AR/dark).
- **API:** `conduct.forStudent` and `announcements.list` typed (`types/conduct.ts`, `types/announcements.ts`), `qk.conduct`, `qk.announcements`, handlers + seeds (`seed/conduct.ts`: prototype notes + Maya's warning/detention; `seed/announcements.ts`: prototype cards, attachments, CTAs, 23 rows for Omar = 2 pages, a scheduled post hidden from S/P). `kindForAttachment()` in `viewerRoute.ts`. Postman re-exported (40 with examples).
- **Also:** HomeHero menu button top-aligned with the language/bell group (LTR + RTL, user report from the phone).
- **Tests:** hook tests (conduct, announcements), `features/__tests__/conductNewsFlows.test.tsx`, Detox `e2e/conduct-news.e2e.ts` 3/3 (+ `states.e2e.ts` 3/3). 758 Jest tests green. Checked on the phone (EN/AR/FR, dark).
- **Reviews:** contract-checker and design-auditor: no blocking findings; fixes and leftovers in ADR-025.
- **Decisions:** ADR-025 (attachment `contentType?`, Warnings chip, CTA keys, conduct grade/role, review outcomes).
- **Next:** C20 Messaging and SignalR.

### 2026-12-09 · C18 Class materials, viewer and library ✅
- **Screens (shared):** #27 `MaterialsScreen` (By lesson / Revision / Textbooks, subject chips, missed-class cards jump to the lesson, `lessonId` param highlight, cursor paging via `Screen.onEndReached`), #28 `MaterialViewerScreen` (photo pinch/pan/zoom, PDF, slides paged, video with LTR controls; Next attachment; one signed-link refresh; offline-without-copy message), #29 `LibraryScreen` (digital books open in the viewer). Homework hand-in files now open in the viewer.
- **Components:** C57 MissedClassCard, C58 LessonGroupCard (+ SubjectGroupCard), C59 MaterialRow, C60 ViewerChrome (stories + tests). `Screen` gains `onEndReached`/`scrollRef`.
- **API:** `materials.forStudent` (#79, first cursor `useInfiniteQuery`), `materials.markViewed` (#80, optimistic, MMKV queue when offline, flushed on reconnect), `library.forStudent` (#86); mocks recompute home/parent "new materials"; `files.get` class access (`FileRow.classIds`); demo PNG/PDF data URIs.
- **Offline:** `services/offlineFiles.ts` (blob-util, `store/offlineIndex.ts`, deleted on logout).
- **Native:** react-native-pdf 7.0.5, blob-util 1.2.0, video 6.20.0 (DECISIONS pins). ADR-024.
- **Reviews:** contract-checker no blocking; design-auditor 3 blocking fixed (AR page counter, 300 ms viewer loading, offline state). User: removed the #27 header subtitle (half hidden).
- **Checks:** typecheck, lint, 730 Jest, Detox `materials-library` 5/5 on the emulator; tested by the user on the phone.
- **Open:** see Blockers "C18 not done". **Next:** C19 Conduct notes and school news.

### 2026-12-09 · C17 Grades and report cards ✅
- **Screens (shared):** #14 `GradesScreen` (ScoreRing hero, Progress BarChart past terms + this term, By subject ProgressRows, scale note, "View report cards"), #15 `SubjectMarksSheet` (published assessments, x/max + /20 in tone), #16 `ReportCardsScreen` (LockedCountdownCard + Notify me, released cards grouped by year · class), #17 `ReportCardScreen` (school header, subjects with script-side comments, ScoreRing summary, attendance/conduct/effort, homeroom comment + signatures, Download PDF). Wired in `StudentDrawer`; `createRoleDrawer` keys can carry detail screens.
- **API:** `grades.forStudent/subject`, `reportCards.forStudent/detail/pdf` typed (`api/types/{grades,reportCards}.ts`) + `qk.grades/reportCards.*`; mock handlers (weighted averages from the seed, rank hidden for students, drafts never sent, 404 subject, 403 REPORT_CARD_LOCKED, norank PDF, 503 once on `rc-1041-eb8-t1`), seeds in `db.grades/termHistory/reportCards/lockedReportCards`; hooks (`useReportCardPdf`: one retry on 503). Untyped examples in the api tests moved to `gradebook.forClass`. Postman 112 / 35 mocked.
- **Components:** C35 ScoreRing, C36 BarChart (dataviz skill + palette validator), C37 ProgressRow, C46 LockedCountdownCard, C54 ReportCardRow, `ProgressBar` primitive; tokens `scoreRing/barChart/progressBar/lockBox/numColumn`; icons download, trending-up; `formatAverage`, `i18n/scriptAlign.ts`, `services/openExternal.ts`, `scheduleReleaseReminder`.
- **Reviews:** contract-checker: no blocking (moved seeds into the db, term-relative trend, shared `rankHiddenFor`, nits). Design-auditor: 1 blocking (ring value overflow at large font scale) fixed; also report-cards link, grouping, Android-safe comment alignment, subtitle with name, formatMark/formatNumber, numColumn token, stable testIDs, copy.
- **Decisions:** ADR-023. **Checks:** typecheck 0, lint 0, Jest 685/685; Detox 30/30 on the emulator (auth/notifications flows now expect the real Grades screen). EN/AR/FR × light/dark checked by the user.
- **Open:** see Blockers (C17 lines). **Next:** C18.

### 2026-12-09 · C16 Homework and hand-in ✅
- **Screens (shared):** #12 `HomeworkScreen` (compact stat tiles, chips All/To do/Missing/Submitted/Returned, sections Missing → To do by due → Submitted → Returned, `homeworkId` route param opens the sheet, parents read-only) and #13 `HomeworkSheet` (details, redo Callout, instructions, feedback, handed-in files, dropzone + Submit / Submit late). Wired in `StudentDrawer`.
- **API:** `homework.forStudent/detail/handIn` typed (`api/types/homework.ts`) + `qk.homework.*`; mock handler (CASE statuses, 409 `ALREADY_SUBMITTED`, late flag, Idempotency-Key replay per user+path, own unused `submission` files only), `db.homeworkState` (agenda + Home numbers follow hand-ins), seeded hand-in files; `useHandIn` (uploads, reuses uploaded fileIds on retry, progress, invalidations, mutation-level callbacks). Postman 112 / 30 mocked.
- **Components:** C52 HomeworkCard (Card look, missing tint), C53 FeedbackBlock, C19 AttachmentDropzone (camera/photos/files, multi-file, remove, counter, progress, error); `StatTiles compact`; icons camera, image.
- **Device:** `services/attachmentPicker.ts` on `react-native-image-picker` (2048 px / q 0.7 ≈ 2 MB, no CAMERA permission) + `@react-native-documents/picker`; up to 5 files per hand-in (user); haptics on success/failure. Uploads tested on the phone by the user.
- **Reviews:** contract-checker and design-auditor: no blocking; SHOULDs fixed (idempotency scope, `teacherUserId`, live Home numbers, delayed sheet skeleton, single error channel, outcome toast if the sheet is closed mid-upload).
- **Decisions:** ADR-022. i18n keys test now compares plural families (Arabic `_zero…_many`).
- **Checks:** typecheck 0, lint 0, Jest 636/636; Detox 27/27 on the emulator (after re-running `e2e:build`: a phone build had replaced the APK).
- **Open:** see Blockers (C16 lines). **Next:** C17.

### 2026-12-08 · C15 Agenda, attendance and exam timetable ✅
- **Screens (shared):** #22 `AgendaScreen` (WeekStrip with signed dots + prev/next weeks, day card, signature signed/unsigned/upcoming, weekend → Friday, `date` route param), #25 `AttendanceScreen` (rate hero, counts, recent days), #19 `ExamTimetableScreen` (next-exam hero with countdown + Add all, Day by day / Completed, rules, official exams) + `ExamInfoSheet` (Add to calendar, Remind me). Wired in `StudentDrawer`.
- **API:** `agenda.forStudent`, `attendance.forStudent`, `exams.timetable` typed (`api/types/{agenda,attendance,exams}.ts`) + query keys, mock handlers (agenda built from the timetable seed, generated history signatures, note parents-only; teacher access via `accessStudentOrTeacher`; teacher exam shape), seeds (agenda, homework, attendance, exams, signature PNGs as seeded files with `studentIds` access), hooks with ±1 week prefetch. Postman 112 / 27 mocked. Seed cross-checks against Home.
- **Components:** C24 WeekStrip, C56 AgendaDayCard + AgendaSignature, C65 AttendanceCounts, C42 DateBadge + ExamRow. Tokens `paper`, `layout.weekStrip/dateBadge/signatureHeight/bullet`; 11 icons; `daysBetween` moved to `utils/dates`.
- **Device:** `services/deviceCalendar.ts` on `react-native-calendar-events@3.0.0-alpha.1` (2.2.0 doesn't build on RN 0.88); `services/localReminders.ts` stub until C39. Add to calendar checked on the phone by the user.
- **Reviews:** contract-checker no blocking (teacher access, `from`/`to` fallback, hook `weekOf` normalised applied). Design-auditor: 1 blocking (mention derived on the phone) fixed: no mention shown; also formatMark, missing-day state, signature skeleton, calendar error toast, header subtitle.
- **Decisions:** ADR-021. Maya's mock rate 99 → 97 (impossible with 32/33).
- **Checks:** typecheck 0, lint 0, Jest 604/604; Detox 24/24 on the emulator (C15 flow 4/4 + `home.e2e` updated for the real attendance screen).
- **Open:** backend confirmations and wording above (Blockers). **Next:** C16.

### 2026-12-08 · C14 Timetable and calendar ✅
- **Screens (shared, role-neutral):** #06 `TimetableScreen` (Mon–Fri DayChips filling the row, today default, Now/past on today, Join pill opens `joinUrl`, weekend → next week, header button → calendar) and #07 `CalendarScreen` (MonthCalendar, ≤3 dots per type, real month nav + neighbour prefetch, day filter / Show all, deadline → homework, exam → examTimetable). Wired in `StudentDrawer`.
- **API:** `calendar.range` typed (`api/types/calendar.ts`), `qk.calendar.range`, mock handler + seed (prototype events, parent/teacher rows, 400 range, 403 NOT_LINKED), `useCalendarMonth`; Postman re-exported (112 / 24 mocked). Contract-checker: no blocking.
- **Components:** C23 DayChips (`components/inputs/`), C41 BreakDivider, C38 MonthCalendar, C39 EventRow; TimelineRow gains `timeOutside` (user design) and a small Join pill everywhere. Tokens: `eventMeeting`, `layout.calendar`, `layout.eventDateBlock`; `theme/eventColors.ts`; `utils/month.ts`; `DayStyle` `weekdayShort` / `weekdayMonth`.
- **Seed:** EB9 B Tue–Fri = prototype `AG_TT`, online Bi on Mon P4; other classes reordered so no teacher clashes (new seed test). Break labels follow Accept-Language.
- **Fixes from review:** design-auditor blocking (placeholder month read as "no events") fixed + regression test; 44 pt day cells, per-item counts, AR chip scroll fallback, week rollover. User: QuickAccessGrid dots mirrored in Android RTL (`pagerIsMirrored`); ScreenHeader and HomeHero below the status bar with square top / rounded bottom corners (revises ADR-018); past timetable rows dim content only (light mode showed grey blocks); Arabic room 105.
- **Decisions:** ADR-020 (colours, dots, month nav, list rules, mock role rules, row layout, RTL dots, labels from the CMS).
- **Checks:** typecheck 0, lint 0, Jest 554/554; Detox 20/20 on the emulator (user run, 508 s); light and dark checked by the user.
- **Open:** backend confirmations and design items above (Blockers). **Next:** C15.

### 2026-12-08 · C13 Student access, home and notifications ✅
- **API:** typed + mocked `timetable.week` (400 when weekOf isn't a Monday), `notifications.list/markRead/markAllRead` (mock keeps `/badges` in step), forgot-password 400 for a bad email. Hooks `useTimetableWeek`, `useNotifications` (infinite) + optimistic `useMarkNotificationRead`, `useMarkAllNotificationsRead`, `useForgotPassword`, `useResetPassword`; `qk.config.badgesAll()`. Postman 23 requests.
- **Screens (shared):** `SignInScreen` (inline validation, LanguageSheet, brand tile), `ForgotPasswordSheet` (request + reset by deep link, `createLinking`), `StudentHomeScreen` (hero, quick access, Now/Next card, spec cards, next exam, rest of today, no-term state), `NotificationsScreen` (paging, mark-all, tap → read → `routeForTarget`).
- **Components:** C40 `TimelineRow` (+ `highlight` now/next), C61 `NotificationRow`, `LanguageSheet`, `HomeInfoCard`; `Screen` hero slot + pinned collapsed header + opaque status strip; `DrawerKeysContext`; `agoOf()`.
- **User review fixes:** pinned minihead on scroll, opaque status bar, quick-access badges no longer clipped, EN/FR rows LTR in the Arabic language sheet, Now card per the user's design. Arabic quick-access dots confirmed by the user (C12 item closed).
- **Checks:** contract-checker and design-auditor: no blocking findings (non-blocking fixed). typecheck/lint clean, Jest 504/504, Detox 18/18 on the phone.
- **Decisions:** ADR-019 (home extras deferred, Remember me dropped, forgot sheet + deep link, assumed notification types/target map, minihead, Now card, LTR language rows).
- **Open:** see Blockers (toast over Log out, backend confirmations, copy nits). **Next:** C14.

### 2026-12-08: C12 Navigation and home components
- **Done (shared):** `components/navigation/` HomeHero (C02), IdentityCard (C04), QuickAccessGrid (C05, FlatList pager + dots), ChildCard (C07), DrawerMenu (C08), DrawerHeader (C09), DrawerItem (C10), DrawerSection (C11), DrawerFooter (C12, Alert confirm), CedarMark (watermark), internal InitialsAvatar/`initialsOf`; `data-display/` KpiTile (C27), StatTiles (C28), HeroCard (C34); `primitives/` FilterChips (C21), SegmentedControl (C22). Each has a story and an RNTL test. `navigation/quickAccessModel.ts` (`buildQuickAccessModel`, shares `badgeOf` with drawerModel). `SkeletonBone` exported from Skeleton.
- **Theme / i18n:** `layout.watermark/quickAccess/pageDot/chipHeight/drawer/drawerBadge`; icons `globe`, `arrow-left-right`; `home.hero/quickAccess/child.*` + `drawer.profile` ×3.
- **Drawer swap:** `RoleDrawerContent` is now a thin adapter over DrawerMenu (testIDs unchanged + `drawer.header(.name)`); panel width min(82 %, 300); a paused CMS query (offline cold start) shows the error + retry instead of an endless skeleton.
- **Reviews:** Explore subagent gave the prototype slices. design-auditor: 1 blocking (endless drawer skeleton offline) + 8 should-fix applied (200 % font scale: KPI value, hero date, identity name, StatTiles 2 × 2 above 1.3, HeroCard value cap; isoLTR student number; quick-access loading height) + nits (chip min width, drawer badge token, shared press feedback, error alert role). Left open: KPI label contrast (Blockers), RTL dots check (C13), avatar 44 vs 48, translucent borders.
- **Verified:** typecheck, lint 0/0, Jest 439/439 (+50). Detox 8/8 on emulator and phone `RRCWA00ENVP` (new drawer case). First emulator run failed: the APK was the arm64 phone build → `e2e:build` again (ANDROID-SETUP Part F row added). First phone run had 2 flaky failures (JS idle timeout, drawer not opened after it), 8/8 on rerun.
- **User design (same chat):** ScreenHeader is now a full-width accent card below the status bar (all corners rounded, title2); dark mode keeps white titles/icons and a white translucent button through new `accentFill`/`onAccentFill` tokens; `translucentOnAccent` white in both modes (closes the C11 "darker square"); drawer panel and HomeHero start below the status bar too; drawer width rounded to whole pixels (1 px sliver on the 2.8125-density phone). Checked on the phone in dark mode.
- **Decisions:** ADR-018 (header card, accent fill tokens, drawer below status bar). ADR-017 (accent fills, watermark 10 %, drawer structure, no Switch workspace row, Alert confirm, FlatList pager, optional hero KPIs, delayed bones, chip/segment a11y).
- **Next:** C13 Student access, home and notifications.

### 2026-12-08: C11 Layout, overlays and feedback
- **Done (shared):** ScreenHeader (C01, `components/navigation/`), SectionHeader (C32), KeyValueCard (C44), Callout (C45), Skeleton (C47), ErrorState (C48), EmptyState (C49), OfflineBanner (C50), BottomSheet (C43, gorhom modal), Toast (C51, `ToastProvider` + `useToast`), and `components/layout/Screen` (header + banner + `screenState()` four states + pull-to-refresh). Each has a story and an RNTL test.
- **Support:** `errorStateCopy()` (api/errors.ts: offline / no access / 5xx titles, traceId for 5xx only), `useDelayedFlag` (300 ms skeleton), `useNetworkStatus` + `wireOnlineManager` (NetInfo → TanStack; mock `offline` scenario counts as offline). Tokens: `motion.toast/backOnlineHold`, `layout.stateCircle/stateGlyph/skeleton/scrimOpacity/sheetHandle`, `inverseSuccess/Danger/Info`. 7 icons. `states.*` + 2 `common.*` strings ×3.
- **Shell:** drawer root stacks `headerShown: false`; placeholders render `Screen` (menu testID `<key>.menu` unchanged). AppRoot + Story decorator: Toast wraps BottomSheetModalProvider.
- **App (Student):** NetInfo 12.0.1 (+ Jest mock), rebuilt for emulator and phone; `e2e/states.e2e.ts` (header opens drawer; offline banner on a restored session).
- **Reviews:** design-auditor: 3 must-fix (toast icon contrast in dark, physical `align="right"`, link touch target) + 9 should-fix applied (title1 header, dark borders, double `onClose`, scrim/handle tokens, Callout with trailing, isoLTR reference, no duplicate offline message). User asked to centre the banner text: done.
- **Verified:** typecheck, lint 0/0, Jest 389/389 (+48). Detox 7/7 on emulator and on phone `RRCWA00ENVP` (one emulator run hung on a black display; passed after an AVD restart). Stories checked by the user in Storybook.
- **Decisions:** ADR-016 (Screen wrapper, error copy, offline detection, toast/sheet choices).
- **Open:** see Blockers (AR/FR review, toast colours, reconnecting state, IconButton square, Storybook warnings).
- **Next:** C12 Navigation and home components.

### 2026-12-08: C10 Primitives
- **Done (shared):** `components/primitives/` Button, IconButton, TextField (+ internal FieldShell), TextArea, Card, StatusBadge (`statusTone` fixed map), SubjectAvatar, Checkbox, Toggle (optimistic, flips back + `onError`); `components/data-display/` ListRow, ListGroup. Each has a story and an RNTL test. `usePressFeedback` (scale, opacity under reduce motion), `utils/haptics.ts`, `theme/contrast.ts`, `dev/StoryLayout.tsx` (token-only story layout).
- **Theme:** `…On` text tones, `neutralSoft/On`, `translucentOnAccent`, `onSubjectFor()`/`onSubjectDark`, size tokens in `layout` (button 56, input 52, avatar 32/40/48, toggle, badge…). Text gets `weight`. Icons lock/eye/eye-off. `common.*` strings ×3 languages.
- **App (Student):** `react-native-haptic-feedback` 3.0.0 + Jest mock; rebuilt for phone and emulator.
- **Reviews:** an Explore subagent got prototype sizes; design-auditor found 1 blocking issue (a ListRow with a trailing Toggle hid the switch from TalkBack), fixed with a test. 10 non-blocking items fixed (font scaling, Card label typing, spoken "required", counter isoLTR…).
- **Verified:** typecheck, lint 0/0, Jest 341/341 (+44). Detox 5/5 on phone `RRCWA00ENVP` and on emulator-5554 (the Arabic flow now also passes on the emulator). Stories checked by the user in Storybook.
- **Decisions:** ADR-015 (on-soft tokens, subject code colour, blueprint sizes win, haptics lib, Text weight).
- **Open:** phone `+` in Arabic on Android; AR/FR string review; story demo copy is English only (components take strings as props; screen copy and data are localised in the feature cards).
- **Next:** C11 Layout, overlays and feedback.

### 2026-12-08: C09 Test harness and Storybook
- **Done (shared):** `test-utils/renderWithProviders.tsx` (RNTL 14, async; role/language/appearance/rtl/navigation); `dev/launchArgs.ts` (Detox `mockScenario`, `resetDb` = db + Keychain + `skl.user` + language/appearance prefs, `language`; LogBox silenced on Detox launches; ignored in live), `AuthProvider` boot awaits `launchArgsReady()`; `dev/StoryDecorator.tsx` (providers + Light/Dark + EN/FR/AR bar, AR = real RTL restart); Text/Icon stories; Text/Icon tests ported to RNTL; new peers (launch-arguments, RNTL, test-renderer, storybook).
- **App (Student):** `.detoxrc.js` (`android.emu.debug` x86_64, `android.att.debug` arm64 with APKs staged in `%TEMP%\skl-detox` because Detox splits phone install paths on spaces), Gradle Detox wiring + `DetoxTest.java`, `e2e/` (own tsconfig, helpers, `auth.e2e.ts` 5 flows), `.rnstorybook/` + Metro entry swap on `STORYBOOK_ENABLED`, `jest.setupAfterEnv.js`, `index.js` applies launch args before `initI18n`; CLAUDE.md commands + recipe.
- **Verified:** typecheck, lint 0/0, Jest 297/297 (+11). Detox 4/4 ×3 on emulator-5554, 5/5 on phone `RRCWA00ENVP` (incl. Arabic). Storybook booted on the emulator: dark live, AR restarts into RTL. C08 leftovers checked on the phone: Arabic drawer opens from the right, dark mode OK.
- **Gotchas (ANDROID-SETUP Part D):** `.\gradlew.bat`; build `:app:` tasks only (keychain's androidTest fails); LogBox toast ate the logout tap; emulator loads JS from `10.0.2.2` so `adb reverse` can't redirect it; direction change = one restart → `launch()` relaunches.
- **Decisions:** ADR-014 (RNTL, launch args, Detox setup, Storybook switch and decorator).
- **Not done / open:** Arabic flow not yet run on the emulator; Storybook status bar white in dark (Storybook UI).
- **Next:** C10 Primitives.

### 2026-12-08: C08 Auth, session and navigation shell
- **Done (shared):** `store/secureSession.ts` (one Keychain entry `{refreshToken, user}`, serial queue, cached reads), `store/etagStoreMmkv.ts`, `skl.user` MMKV; `auth/AuthProvider.tsx` (boot with a 4 s refresh deadline, signIn → roleGate before storing, signOut: logout call → endSession → unmount → wipe, expiry, `registerLogoutCleanup`), `auth/roleGate.ts`, `auth/loginError.ts`, `hooks/useRole.ts`; `navigation/` AppRoot, RootNavigator (splash), AuthStack, createRoleDrawer + RoleDrawerContent + drawerModel, PlaceholderScreen, useBackHandler, linking stub; `features/auth/screens` SignIn (#01, working placeholder) and ForgotPassword (#02 stub).
- **Also:** mock refresh tokens `mock-rt.<userId>.<family>.<gen>`, recreated after an app restart; `api.cached()` + CMS `initialData` from the ETag store; 7 auth `errors.*` codes; `auth.*`/`drawer.*`/`placeholder.*` strings (EN/AR/FR); 12 icons + dot fallback; `layout.pressedOpacity` token.
- **App (Student):** `src/navigation/StudentDrawer.tsx` (18 keys); new `App.tsx`; Jest uses the Reanimated resolver and an in-memory Keychain mock.
- **Reviews:** a Plan subagent reviewed the bootstrap/drawer (found the mock-restart and logout-order problems). The contract-checker matched all 14 auth/config endpoints; its sign-in 401 finding is fixed, the rest is deferred in ADR-013.
- **Verified:** typecheck, lint 0/0, Jest 286/286 (+37). On emulator-5554: the parent account is refused, the student reaches the drawer (groups, icons, badges 1/4/2), back closes the drawer, force-stop + relaunch stays signed in, logout asks first and stays signed out after a restart.
- **Decisions:** ADR-013 (session storage, boot, sign-out order, MMKV split, drawer rules); ADR-012 updated (token format, restarts).
- **Not done / open:** Detox flow (C09); Arabic drawer and dark mode not checked on device; design-auditor skipped (placeholder screens, audited from C13).
- **Next:** C09 Test harness and Storybook.

### 2026-12-07: C07 Mock foundation and Postman export
- **Done (shared):**
  - `mocks/`: `index.ts` (`installMocks`), `db.ts` (resettable store), `auth.ts` (rotating mock tokens), `scenarios.ts`.
  - `mocks/seed/`: school, terms, subjects, classes, users, links, assignments, CMS drawer and quick access per role (from the prototypes, EN/FR/AR), home, badges, preferences, help.
  - `mocks/handlers/`: auth ×7, config ×7, home ×2, `help.get`, files ×2.
  - Types `types/{config,home,help}.ts`; `qk` factories; hooks `features/{config,home,help}/api.ts`.
  - Postman builder `mocks/postman/buildCollection.ts` + `scripts/postman-export.ts` → `postman/` (112 requests, 19 examples, 3 environments).
  - `transport/mockRegistry.ts` split out (Node-safe); the transport applies slow/errors/offline; `api.call` sends Accept-Language.
- **App (Student):** `index.js` calls `installMocks()` unless live. `tsx` dev dependency and `npm run postman:export`. ESLint exempts `mocks/seed/**` from the hex rule. CLAUDE.md recipe updated.
- **Reviews:** an Explore subagent extracted the drawers, tiles and FAQs from the prototypes. The contract-checker found the logout device bug, the missing no-role 403, multi-role badges/prefs and the missing FileAccess check; all are fixed and tested.
- **Verified:** typecheck, lint 0/0, Jest 249/249 (+48). The Postman collection and environments import cleanly (checked by the user). On emulator-5554 (Hermes), a temporary probe signed in as each role and called cms (AR, RTL), badges, home, help and files upload/get: all returned the right shapes, about 330–450 ms per call. The probe was removed.
- **Decisions:** ADR-012. API-LAYER §4 and §7 rewritten (layout, demo logins, codes, scenarios, runner).
- **Not done / open:** no Detox (C09); the dev-menu and launch-arg scenario switches come in C09. No 429 simulation. The assumed shapes are listed in Blockers.
- **Next:** C08 Auth, session and navigation shell.

### 2026-12-07: C06 API core
- **Done (shared `src/api/`):**
  - `endpoints.ts`: all 112 endpoints, `live:false`, paths copied verbatim from the spec (query hint included).
  - Typing: `def.ts` (path params and query keys from the path, `NoBody`/`Todo`), `path.ts`.
  - Calls: `client.ts` (`api.call`, mode routing per call, ETag/304), `session.ts` (single-flight refresh), `transport/{http,mock,types}.ts` (mock: `registerMockHandler`, 501 NOT_MOCKED, offline scenario).
  - Support: `errors.ts`, `idempotency.ts` (+ `useIdempotencyKey`), `etagStore.ts`, `files.ts` (upload checks, signed links), `queryClient.ts`, `queryKeys.ts`. Types: `types/{common,auth,files}.ts`. `utils/env.ts` adds `apiBaseUrl`, `envMockScenario`.
- **Reviews:** a Plan subagent reviewed the registry and refresh design first (epoch, stale-token check, auth above the transport switch, idempotency key from the caller: all adopted). contract-checker: 112/112 match the spec, no blockers; 5 of its small points applied.
- **Verified:** typecheck, lint 0/0, Jest 201/201 (+127, incl. type-level `@ts-expect-error` tests). Breaking the single-flight or the stale-token check on purpose fails the tests. Android bundle builds; the app boots on emulator-5554 with no JS errors.
- **Decisions:** ADR-011. API-LAYER §1–4 and ARCHITECTURE §3/§6 updated. New i18n keys `errors.FILE_TOO_LARGE` / `FILE_TYPE_NOT_ALLOWED` (en/ar/fr).
- **Not done / open:** no Detox (no UI; C09). No NetInfo or native random source (uuid falls back to Math.random). Upload progress and photo compression move to C16. Some PLAN.md cards (C13–C37) still use old endpoint names (`students.home`, `homework.get`); the registry follows ADR-006.
- **Next:** C07 Mock foundation and Postman export.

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
