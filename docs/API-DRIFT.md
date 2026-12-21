# API drift: our registry vs the real backend

Made 2026-12-18 by comparing `src/api/endpoints.ts` + `src/api/types/*` with the backend team's reference in `APIs_INFO/`
(backend snapshot `4a52396`). **`APIs_INFO/` is the source of truth (ADR-047).** This file says what to change, and which card does it.
Tick a row when its card lands. If the backend sends a newer `APIs_INFO/`, re-check the rows that are still open.

**How it was checked:** paths and methods for every endpoint, then field names against the docs' JSON examples and field tables.
The docs say their examples are partial, and some nested objects have no field table. Rows marked **verify** rest on a partial example:
read the endpoint section, or ask for the Swagger JSON, before changing types. Nothing was run against a live server.

**How to read `APIs_INFO/`** (1.9 MB: never read a file whole):
- `grep -n "^## " APIs_INFO/<Module>.md`, then read only that endpoint's section.
- Nested objects: `grep -n "^## <DtoName>" APIs_INFO/Schemas.md`. Enum values: `PersistenceRules.md` (check constraints). Who may call what: `ROLE_ENDPOINT_MATRIX.md`.
- Skip everything under `/admin/`: that is the CMS, not our apps.

## 1. Summary
| | Count |
|---|---|
| Registry entries | 113 (112 spec endpoints + `homework.teacherDetail`) |
| Method + path exists in the backend | 100 |
| **Not implemented** | **6** parked (§2b). The 7 pending (§2a) shipped 2026-12-20 (C56) |
| Mobile endpoints the backend has and we don't | 11 (§3) |
| Of those, reachable only by calling the API directly, not through the gateway | 3 |

Paths match ADR-026: we call the gateway without `/api`.

## 2. Endpoints we use that the backend does not have
Live builds never call them and never show mock data in their place (ADR-049, ADR-051). Mock builds keep everything. C45 switched them off (2026-12-19): `available: false` in the registry, see PROGRESS.

### 2a. Shipped 2026-12-20 (C56): the 7 former pending endpoints
Backend `dev` @ 4cf7d27. All 7 are `live: true` now (no `available: false`). Shapes checked against the controllers and live on Render (answers in §9, C56).

| Registry key | Route | Note |
|---|---|---|
| `home.student` | `GET /students/{id}/home` | Parent keys (`kpis`, `forChild`, `recentActivity`, `feesSummary`) only for parents. `kpis.attendancePct` can be null |
| `home.teacher` | `GET /teachers/me/home` | `termLabel`, `subject`, `room` can be null; `needsAttention[].classId` is left out for `toGrade` |
| `config.badges` | `GET /badges` | One shape per role, unused keys left out (types in `config.ts`) |
| `agenda.forClass` | `GET /classes/{id}/agenda` | Different shape: see §9 C56. Converted by `toClassAgendaWeek` |
| `agenda.remind` | `POST /classes/{id}/agenda/reminders` | Body `{date, studentIds?}`; 200 `{queuedCount}` (0 = nothing to send); homeroom only (403 `CLASS_NOT_ASSIGNED`). No 409/429/past-day rule |
| `gradebook.updateAssessment` | `PATCH /assessments/{id}` | Response is the whole row |
| `gradebook.deleteAssessment` | `DELETE /assessments/{id}` | 204 |

### 2b. Parked: ignored, noted for a possible later version
No card works on these 6. The screens, types and mocks stay in the code, so they can come back if the backend ever adds the endpoints.

| Registry key | Route | Screens hit | In live builds |
|---|---|---|---|
| `help.get` | `GET /help` | #37 Help | Contacts and FAQs from `/cms/config` (ADR-070) |
| `help.contactSupport` | `POST /support-requests` | #38 Contact support | Hidden with #37 |
| `reports.teacher` | `GET /teachers/me/reports` | #79 Reports | Drawer entry hidden |
| `reports.export` | `GET /teachers/me/reports/export` | #79 Export | Hidden with #79 |
| `exams.autoGrade` | `POST /exams/{id}/auto-grade` | #78 Exam grading | Grading entry hidden (students cannot answer exams in the app, O-1) |
| `exams.submissions` | `GET /exams/{id}/submissions` | #78 | Same |

## 3. Endpoints the backend has and we don't
| Route | Use | Card |
|---|---|---|
| `GET /cms/config/public` | School name, logo, languages before sign-in (no token) | C40 |
| `POST /classes/{id}/agenda/entries` | One call for #63: lesson + homework + parent note + remark. Idempotency-Key required | C43 |
| `DELETE /homework/{id}` | Delete homework (no edit endpoint exists) | C43 |
| `PUT /exams/{id}` | Edit a draft exam | C44 |
| `GET /teachers/me/swap-requests` | `{incoming, outgoing}` | C44 |
| `GET /swap-requests/{id}` | One swap | C44 |
| `POST /swap-requests/{id}/colleague-decision` | Accept or refuse a colleague's request `{approved, revision}` | C44 |
| `POST /swap-requests/{id}/cancel` | Cancel my request | C44 |
| `GET /me/cards` | Saved cards. **Direct API only, no gateway route** (the same cards come in `GET /students/{id}/fees`) | C42 ✅ (registry entry `available: false`, mock only) |
| `DELETE /me/cards/{id}` | Remove a card. **Direct API only** | C42 ✅ (registry entry `available: false`, mock only) |
| `GET /document-requests/{id}/download` | Ready document PDF. **Direct API only** | C42 ✅ (registry entry `available: false`, mock only) |

## 4. Rules that cut across modules (C40)
| Topic | We assumed | Backend | Change |
|---|---|---|---|
| Empty values | Always sent as `null` (ADR-027) | Many fields are **left out when null** ("Omitted if null", in 17 module files); others are sent as `null` | Accept both. Response types `field?: T \| null`, checks `== null`, never `=== null`. Mocks should leave them out, so tests catch mistakes. About 44 files contain `=== null`/`!== null`: check which touch API data |
| Idempotency-Key | handIn, pay, agenda.sign, messaging.send, conduct.reply | **Required**, one UUID: homework hand-in, **homework create**, **agenda notes**, agenda entries, agenda signatures. Required, 1–128 chars: payments. Optional: messages. Not used: conduct reply | Add to `homework.create` and `agenda.addNote` |
| Validation errors | 422 with field errors | Mostly **400** with `code: INVALID_FIELDS` and `errors{}` | Map field errors from both 400 and 422 |
| Error codes | Our own names | See §6 | Rename and add translations |
| Term not configured | Not modelled | `AcademicConfigurationUnavailableException` on almost every academic endpoint (code and status not documented) | One friendly message |
| Refresh | One-shot refresh | Optional `Refresh-Attempt-Id` header makes a retry safe for 60 s; 503 `REFRESH_RETRY_UNAVAILABLE` | Send it. Do not sign the user out on a 503 |
| Sessions | — | Access token 15 min; refresh 7 days idle, 30 days maximum. 5 wrong passwords = 5-minute lock (423) | Check the copy and the mock |
| Phone numbers | Free text | **E.164** (`+961…`) for profile phone and pickups | Validate and normalise before sending |
| Query strings | — | Some endpoints reject unknown or repeated query keys (timetable, lesson log, classes) | Never send empty or extra keys |
| Rate limits (per minute) | Ours | sign-in 30, forgot 10, change password 10, messages 30 | Align the mock |

## 5. Field changes by module
`→` = rename. "Drop" = the backend never sends it: remove it from the type, the mock and the UI, or derive it.

### C40: config and profile
| Endpoint | Change |
|---|---|
| `config.cms` | New keys `ui`, `icons`, `sections`, `school`, `help`. `academicConfig`, `settings`, `quickAccess`, `sidebar` are free JSON: the docs do not give their inner shape (**verify**, Q4). `academicConfig` also carries bell schedules, so periods stop being hard-coded P1–P7 |
| `config.updateProfile` | Returns the whole profile. Only `phone` is accepted |
| `config.preferences` | Allowed `notify` keys depend on the account; an unknown key is refused. Render the keys the server sends |

### C41: modules shared by student and parent
| Endpoint | Change |
|---|---|
| All lists with `subjectCode` | **Drop** on homework, agenda, exam timetable, materials, messaging, meetings, lesson log. Still sent by timetable and grades (`code`). Build one lookup (subject name → code, from grades or timetable) or fall back to initials in `SubjectAvatar` |
| `homework.detail` | `id` → `homeworkId`; `maxScore` → `maxMark`; `mark` and `feedback` move into `submission.score` / `submission.feedback`; drop `feedbackBy`, `reminderSentAt`. New: `attachments[]` (show the teacher's files), `history[]`, `dueDate` |
| `calendar.range` | New `endDate`, `category`, `location`, `description`, `eventId`, `permissionSlipId`, `dutyId`. Multi-day events. Categories: holiday, exam, meeting, event, deadline, trip |
| `announcements.list` | Drop `badge`, `cta`, `attachments[].contentType`. Use `tag` and `isHighlighted` |
| `notifications.list` | Categories: grade, homework, attendance, chat, fee, slip, meeting, conduct, news, document, invigilation. `target.params` is free JSON. `target.screen` values are not documented (Q5) |
| `messaging.*` | Drop `subjectCode`. A teacher starting a chat must send `studentId` too |
| `materials.forStudent` | No `subjects[]` grouping and no `groups[].teacher`, `items[].pages`. New `groups[].subjectId`. Revision and textbooks come as `items[]` |
| `agenda.forStudent` | Drop `late`, `subject`, `subjectCode` on homework rows |
| `grades.*` | New `calculationStatus`, `assessments[].isAbsent` |
| `attendance.forStudent` | Day = `{date, status, note}`. Period, minutes late and excuse status come only in `pendingAlerts` |
| `attendance.excuse` | Reason codes `trafficTransportDelay`, `medicalAppointment`, `familyReason`; note ≤ 500; at least one of reason, note, file |
| `reportCards.*` | New `version`, `coordinatorApproved`, `acknowledgedBy/At`. An acknowledgement is per version. Nested list fields: **verify** |
| `exams.timetable` | Drop `subjectCode`; the rest matches |

### C42: parent services and finance ✅ done 2026-12-18 (ADR-059)
| Endpoint | Change |
|---|---|
| `fees.forStudent` | `amount` → `amountUsd`, plus `paidAmountUsd`, `remainingAmountUsd`, `isOverdue`. Status `unpaid, partial, paid, overdue`. Category `tuition, books, exam, activity, other`. **Drop `detail`, `paidOn`, `receiptId`, `method`**: payment history has no way to open an old receipt (Q7) |
| Saved cards | `expiryMonth/Year` → `expMonth/expYear`; new `cardholderName` |
| `fees.saveCard` | New `cardholderName`, `setAsDefault`. Visa and Mastercard only. `CARD_ALREADY_SAVED`, `UNSUPPORTED_CARD_BRAND` |
| `fees.pay` | `PAYMENT_IN_PROGRESS`, `IDEMPOTENCY_KEY_REUSED`, `ALREADY_PAID` |
| `slips.respond` | `createdFee.amount` → `amountUsd`. `SLIP_CANCELLED`, `SLIP_CLOSED`, `PAST_DEADLINE`, `ALREADY_ANSWERED`. `isPastDeadline` on rows |
| `meetings.*` | New `mode` (in_person, online, both), booking window, `slotEndTime`, `parentNote`. `BOOKING_CLOSED`, `EVENT_STARTED` |
| `documentRequests.*` | Types: `titleEn/Ar/Fr` → `label`, `feePerCopy` → `feePerCopyUsd`, new `estimatedDays`. Requests: `requestId` → `id`, `requestedDate` → `requestedAt`, `feeUsd`, `typeLabel`, `deliveryMethod` (pickup, pdf, both), `hasReadyPdf`. Drop `className` |
| `profiles.student` | `name` → `fullName` on contacts; drop `medicalUpdateRequest.requestedAt` |

### C43: teacher
**Status: done 2026-12-19** (ADR-060). Every row below is applied on the mocks; `subjectId` stays mocked until Q3 is answered.

| Endpoint | Change |
|---|---|
| `teacherClasses.list` | One row per class and subject. New `classCourseId`: keep it, other calls need it. `subjectId` is **our mocked addition** until the backend sends it (Q3) |
| `teacherClasses.detail` | Takes `classCourseId`; drop `subjectCode`, `isHomeroom` (take them from the list) |
| `homework.create` | **Requires `subjectId`** (which subject, when a teacher has two in one class). No teacher endpoint gives it: mocked on `teacherClasses.list` for now (ADR-052, Q3). Optional `attachmentFileIds` (file purpose `homework`). Returns the homework detail |
| `homework.teacherDetail`, `.studentSubmission` | `id` → `homeworkId`; no per-student `reminderSentAt`; the submission has no student or homework header (pass it from the list); history uses `redoReason`, `returnedAt` |
| `gradebook.forClass` | **Requires `classCourseId`** |
| `gradebook.createAssessment` | Requires `classCourseId`. Active term only (`ASSESSMENT_ACTIVE_TERM_REQUIRED`), total weight ≤ 100 (`ASSESSMENT_WEIGHT_BUDGET_EXCEEDED`) |
| `gradebook.setScore` | **Requires the row's `editToken`** (from `scores[]`). A stale token means someone else edited: refetch |
| `gradebook.assessment` | Drop `classId`, `publishedAt` |
| `gradebook.export` | Returns the **CSV file itself** (`text/csv`), not a link. Download with the token, then share |
| `reportCards.detail` (teacher) | Fields are top level (`status`, `isHomeroom`, `subjectComment`, `homeroomComment`, `editableSubjectIds`), not inside `edit`. Drop `approvedBy`; `commentsDueAt` is only in the checklist |
| `reportCards.updateComments` | `subjectId` is required with `subjectComment`. `REPORT_CARD_INCOMPLETE` on submit |
| `conduct.forClass` | Returns only `{items}`: count on the phone; drop `classId`, `className` |
| `conduct.create` | Returns `{id, notificationStatus}`: refetch the list. Types positive, concern, warning, detention |
| `materials.create` / `.update` | Return only `{id, notificationStatus}` / `{id, title, section, hidden}`: refetch |
| `agenda.addNote` | Returns `{id}`; optional `studentId` and `classCourseId` (student targeting, P21) |
| `lessonLog.list` | Range ≤ 31 days; drop `group`, `subject`, `subjectCode` (take them from the classes list) |
| `attendance.rollCall` | Periods 1–8; the whole roster must be sent; `ATTENDANCE_FUTURE_PERIOD`, `ATTENDANCE_NON_SCHOOL_DAY`, `ATTENDANCE_ROSTER_MISMATCH` |

### C44: exams and swaps
**Status: done 2026-12-19** (ADR-061). Every row below is applied on the mocks. Paper status wire values confirmed in the code (`ExamReader.PaperStatus`): `pending | awaitingReview | approved | rejected`, `rejectionReason` beside it. Swap `status`: `pending | approved | rejected | cancelled`; approvals: `pending | approved | rejected`. `GET /teachers/me/swap-requests` items are the full `SwapRequestResponse`.

| Endpoint | Change |
|---|---|
| `exams.create` | `classCourseId` when the teacher has more than one course; `fileIds` = one paper and one answer key; date inside the term. Returns `{id, status}`: refetch |
| `exams.detail` | `files[]` has only `fileId`; drop `hasAnswerKey`. New `reviewedAt`, `reviewApproved`: the CMS reviews published exams |
| `exams.publish` | Paper **and** answer key always required (`EXAM_INCOMPLETE`), also for essay exams |
| `exams.uploadPaper` | Two different PDFs. Stored paper status: `pending, uploaded, approved, rejected` (ours: toUpload, awaitingReview, approved; **verify** the wire value). There is a rejected state |
| `invigilation.requestSwap` / `updateSwap` | A swap is now **duty for duty**: `replacementDutyId` is required, picked from `swap-candidates[].duties`. Reason required, ≤ 1000. The response has `revision`, `duty`, `replacementDuty`; drop `replacementName` |
| Swap approval | The colleague decides **in the app** (§3), then the CMS. ADR-045 said the CMS does both |

## 6. Error codes
Rename ours: `NO_ROLE` → `ACCOUNT_FORBIDDEN`, `FUTURE_PERIOD` → `ATTENDANCE_FUTURE_PERIOD`, `SLIP_ALREADY_ANSWERED` → `ALREADY_ANSWERED`,
`SLIP_DEADLINE_PASSED` → `PAST_DEADLINE`, `MEETINGS_STARTED` → `EVENT_STARTED`, `ALREADY_ACKNOWLEDGED` → `REPORT_CARD_ALREADY_ACKNOWLEDGED`,
`NO_SCORES` → `ASSESSMENT_NO_SCORES`, `NOT_DRAFT` / `SWAP_PENDING` / `SWAP_CLOSED` → `EXAM_CONFLICT`.

Add: `INVALID_SESSION`, `DEVICE_FORBIDDEN`, `REFRESH_RETRY_UNAVAILABLE`, `HOMEWORK_NOT_OPEN`, `STUDENT_NOT_ENROLLED`, `EXAM_FORBIDDEN`, `EXAM_INVALID`,
`EXAM_TERM_NOT_FOUND`, `EXCUSE_INELIGIBLE`, `EXCUSE_FILE_INVALID`, `RECEIPT_UNAVAILABLE`, `DOCUMENT_NOT_READY`, the `REPORT_CARD_*` set, and the codes in §5.

The docs name the exception but not the `code` for class-not-assigned, not-linked, term-locked, invalid login and several others (Q8).
Keep `loginErrorKey()` and the status-based fallback until they are confirmed.

## 7. Push and real time
- The backend **sends pushes itself** (an outbox with retries). It needs the Firebase service account of the same project as our `google-services.json`.
- `PUT /me/devices {pushToken, platform, locale}`; platform `android`, locale `en|fr|ar`. A push token is unique: if it already belongs to another account, the answer is 403 `DEVICE_FORBIDDEN`. So **delete the FCM token on sign-out**, and get a new one at the next sign-in.
- `pushToken` is **optional** in the login `device` (Q14 answered). We send the real token at login, or `null` if Firebase gives none within 3 s (ADR-053): still fine.
- Push data payload and hub events: §9 (Q5 answered).
- Hub `/hubs/chat` has `JoinConversation(conversationId)` and `LeaveConversation`. Event names are not documented (ours: `ReceiveMessage`, `ConversationRead`, `BadgesChanged`). The gateway forwards negotiate, GET, POST and DELETE but not CONNECT. Test WebSockets, and allow a fallback to SSE or long polling.

## 8. Questions for the backend team
**Answered 2026-12-18** in `Frontend Repos/result.md` (from the backend's `dev` code, commit `abf9088`, newer than our `APIs_INFO/`; nothing was tested on a live server). Details per card: §9.
**Closed (ADR-054):** we don't chase Q3, Q6, Q7, Q9, Q10 or Q11. What is missing stays mocked, or is dropped. Only Q2 (gateway URL and accounts) is needed, for Phase 7.

| # | Question | Blocks |
|---|---|---|
| Q1 | ✅ Answered 2026-12-18: the backend will build the 7 endpoints of §2a later, no date given. The other 6 are parked (§2b). Ask for the final shapes when they ship | C56 only |
| Q2 | Server: 🟡 `https://apex-school-backend.onrender.com` is up (checked 2026-12-18, both databases connected), but it behaves like the **API, not the gateway**: `/api/cms/config/public` answers 200, `/cms/config/public` answers 401. The first request took about 40 s (it had probably gone to sleep). Swagger is not public and we have no accounts for it. **Ask for the gateway's URL and test accounts.** Until then, test on the local backend (ADR-055, C47) | C55; C47 can start locally |
| Q3 | `subjectId`: 🟡 Confirmed missing from `GET /teachers/me/classes`. They recommend adding it to each course row; not built yet. Our mock has the same shape (ADR-052) | Live homework creation in C50 |
| Q4 | CMS config: ✅ Shape known, real content is not: §9 | P16 needs the production CMS content |
| Q5 | Push and hub payloads: ✅ §9 | – |
| Q6 | Gateway routes for `GET`/`DELETE /me/cards`, `GET /document-requests/{id}/download`: 🟡 Confirmed missing, not built yet. Cards can be listed from `savedCards` in the fees response | Card delete and document download |
| Q7 | Payment history: 🟡 Confirmed missing. They suggest a separate history endpoint, because one fee can have several payments. Not built yet | P56: old receipts |
| Q8 | Error codes: ✅ Main codes in §9. A Development API also serves its OpenAPI file at `/openapi/v1.json` (**verify** that it lists codes) | – |
| Q9 | Teacher excuse review: ✅ **No.** Office only. They say to hide the screen unless the school decides otherwise | – (P23 dropped, ADR-054) |
| Q10 | Homework edit, profile photo: ✅ Neither exists or is being built. Delete works only without hand-ins (409 `HOMEWORK_HAS_SUBMISSIONS`). Initials only | P14, P24 |
| Q11 | Payment provider and test keys: left for later. The apps use the backend's `Sandbox` provider (ADR-071); a backend bug answers 409 `PAYMENT_IN_PROGRESS` to every payment | – |
| Q12 | ✅ Done 2026-12-18: our 3 package names are in `apex-school-app` (`google-services (6).json`, ADR-048) | – |
| Q13 | Small confirmations: ✅ §9. Reset link: none exists yet, the email only holds a token | Reset link in C47 |
| Q14 | `pushToken` at login: ✅ Optional: login takes `device:{platform,locale,pushToken?}`. Confirmed in the code (`AuthenticationService.LoginAsync`, `allowMissingPushToken: true`); `PUT /me/devices` does require it | – |
| Q15 | Swap responses and the swap list hold ids and both duties but **no names** (requester, colleague). Can they add `requesterName` / `replacementName`? The cards show the duties only. Also: does `duties[]` in `swap-candidates` and the list stay in the caller's local time? | C44 swap cards |

## 9. The backend's answers, by card
Source: `Frontend Repos/result.md` (2026-12-18). Where it disagrees with §5–§7, this section wins.

### C39: push
- Data is flat, all strings: `category`, `screen`, `locale`, plus the ids below. No `target` or `params` wrapper, no `notificationId`. `studentId` is there only for some screens. `screen` can be missing.
- `category` and `locale` are not params: add them to `RESERVED` in `features/push/payload.ts`.

| `screen` | Ids | Opens (`linking.ts`) |
|---|---|---|
| `agenda` | `studentId, date, weekOf, agendaEntryId`, or `noteId, classId, date` | ok |
| `attendance` | `studentId, attendanceRecordId, decisionId, termId` | ok |
| `conduct` | `studentId, noteId` | ok |
| `grades` | `studentId, assessmentId, termId` | ok |
| `homework` | `homeworkId, studentId, submissionId?` | ok |
| `reportcards` | `studentId, reportCardId` | ok |
| `announcements` | `announcementId, scope?` | ok |
| `calendar` | `meetingEventId, bookingId, studentId?` | ok |
| `chat` | `conversationId, messageId` | ok |
| `exams` | `examId, termId` | **Teacher: should open `exams`**, now opens `examTimetable` |
| `invigilations` | `examSessionItemId, termId` | **not mapped** → teacher `examTimetable` (My invigilation) |
| `swap-requests` | `swapRequestId` | **not mapped** → teacher `examTimetable` |
| `documentRequests` | `requestId, type` | **not mapped** → parent `documents` |
| `permissionSlips` | `slipId, deadline` or `slipId, type` | **not mapped** → parent `slips` |

Feed rows (#05) carry `target {screen, params?}` for the first six and for exams, invigilations and swaps; other rows can have no target.

### C40: core
- Login: 401 `INVALID_CREDENTIALS`, 423 `ACCOUNT_LOCKED`, 403 `ACCOUNT_FORBIDDEN` (disabled **or** no role: replaces both `ACCOUNT_DISABLED` and `NO_ROLE`, one message).
- 403 `CLASS_NOT_ASSIGNED`, 403 `NOT_LINKED`, 503 `ACADEMIC_CONFIGURATION_UNAVAILABLE`. `TERM_LOCKED` is 422, but 409 on assessment writes: branch on the code.
- Errors raised by the gateway itself (401, 403, 404, upstream) may have no body: keep the status fallback.
- **P16 (C46):** the CMS returns `theme.accentColor` per requested role; it is applied after sign-in when valid, otherwise the app keeps its role colour (ADR-063). Check at C47 that the content differs per role.
- `GET /cms/config?role=&locale=`: both required. Same keys for every role; empty sections are `{}`, `sidebar` is `[]`. `quickAccess` = `{items:[{id, order, …}]}`, `sidebar` = `[{id, order, …}]` (**ours use `key`, `sortOrder`**). `academicConfig` = `{academicYear, activeTermId, terms[{termId,label,isLocked,startDate,endDate}], defaultDayStart, defaultDayEnd, bellSchedules}`. `theme` = `{accentToken: blue|violet|green|teal, accentColor: #hex}`. `school` = `{name, nameAr}`. Item labels and icons are written by the CMS editors, so fall back to our own menu when a section is empty.
- No feature flags. If needed, agree on keys under `settings`.
- Empty values: omitted, `null` and `[]` all happen. Accept the three.

### C41–C44
- `mention`: `Excellent`, `Very good`, `Good`, `Pass`, `Below pass`, or null. Conduct label: `Needs attention`, `Good`, `Very good`, `Excellent`. Report-card `conduct` and `effort`: **free text**, max 100, so show them as sent.
- `calculationStatus`: `ready`, `pendingCalculation`, `unavailable`. `paperTasks[].status`: `pending`, `awaitingReview`, `approved`, `rejected`.
- New since our docs: parent attendance `excuseDecisions[] {decisionId, attendanceRecordId, date, period, status, reviewedAt}`; teacher `rejectionReason` on rejected papers and exams.
- Uploads: 10 MB a file. JPEG, PNG, PDF (signature PNG only; exam paper and answer key PDF only). Homework hand-in: **1–5 files**. Material video MP4: 200 MB on paper, but the server may stop at 128 MB.
- `POST /payments` returns `{receiptId, referenceCode, amount, status, paidAt, receiptEmailSentTo?}`.

### C47: sign-in
- The reset email holds only a token (30 minutes), no link, and real email delivery is not set up. Plan a field to paste the code, next to our `skl-<app>://reset-password` link.

- **Checked live (C47, 2026-12-19):** login/refresh/profile/preferences/children/CMS shapes match our types. Teacher `GET /me/children` is 403. CMS `ui` and `settings` are `{}` in the seed, so the fallback menu is used. A wrong password is 401 `INVALID_CREDENTIALS`; a bad body is 400 `INVALID_FIELDS`.

- **Codes seen live (C47):** wrong current password is `INVALID_CURRENT_PASSWORD` (we had `WRONG_PASSWORD`, renamed); `FIELD_MANAGED_BY_SCHOOL` (403) on a name or email edit; `PATCH /me/profile` answers the whole profile; 4 failed logins lock the account (423).

### C51: chat
- `ReceiveMessage` = `{conversationId, id, from:{userId,name}, text, at}`: flat, **no `message` wrapper, no `isMine`** (compare `from.userId` with ours).
- `ConversationRead` = `{conversationId, readerUserId, readAt}` (ours: `userId`, `at`). `BadgesChanged` = `{reason, conversationId? | notificationId?}`.
- Call `JoinConversation` per open thread; catch up by REST. WebSockets work through the gateway over HTTP/1.1.

### C48: student (checked live, 2026-12-19)
- **Calendar `type`** is `event | homework | exam | invigilation | booking | fee | permission_slip` (not our `deadline | feeDue | meetingBooked`); holidays are `event` with `category: holiday`. Mapped in `features/calendar/normalize.ts`.
- **Attendance** `days[].status` also has `notRecorded` (no roll call that day); undocumented in `APIs_INFO/`, found in `AttendancePresentation.cs`. The app leaves those days out.
- **Report cards** `current.releaseOn` is optional (`DateOnly?`). A card is listed only when `status = released`, `version > 0` and `snapshot` is set (the seed's card had `published`/`version 0`/no snapshot, so `items` was empty until the data was completed). The snapshot JSON uses PascalCase keys. `GET /report-cards/{id}/pdf` generates the PDF but refuses to sign a link on a `.invalid` host or without HTTPS: locally it answers 503 `REPORT_CARD_PDF_UNAVAILABLE`.
- **Files** `GET /files/{id}` for a material needs `stored_files.owner_kind='Material'`, `owner_id` = the material, and `materials.s3_key` = the file's `object_key`; otherwise 403 `FORBIDDEN`.
- **Materials** `groups[].lessonId`, `period` and `lesson` can be missing; items can have no `fileId` and no `url`.
- **Homework** detail uses `maxMark` (list items `maxScore`), as our types already had. Hand-in: `POST /homework/{id}/submissions` with `{fileIds}` and `Idempotency-Key` answers 201 `{submissionId,status,late,submittedAt}`; upload `POST /files` (`purpose=submission`) answers 201 `{fileId,contentType,sizeKb}`; `GET /files/{id}` gives a signed link on `local-storage.invalid` (not fetchable locally).
- **Not on the gateway (404):** `GET /students/{id}/home`, `GET /badges`, `GET /help`: the pending/parked ones, so Home shows "Not available yet".
- **Calendar items** carry `end` as `HH:mm:ss.fffffff` on homework deadlines.
- **Local backend:** the `api` container exited once (code 134) right after a conversation was created; `docker start` brought it back (it rebuilds under `dotnet watch`, about 1.5 minutes). Not reproduced.
- `GET /conversations` for a student lists only threads that exist; `canStart` holds the teachers. A student can start a thread with their own `studentId`.
- **Revision view** (`GET /materials?view=revision`) answers `groups` by subject with `items: null`; textbooks answer a flat `items`. The app flattens revision groups (`flattenRevision`). Library = materials with `section='textbook'` or `category='textbook'`.
- **Exam timetable** needs `exam_schedule_items.visible=true` and an `exam_session_settings` row; `official[].month` must be `YYYY-MM`; the rules and official JSON use PascalCase keys.
- **Student profile** (`GET /students/{id}/profile`) sends `contacts`, `phone`, `address`, `termAverage`, `attendanceRate` and `officialExam` as null when not recorded. The screen handles each.
- **Localisation:** the app sends `Accept-Language`; the backend answers its own text in English. Ask the backend team if labels should follow it (not blocking).

### C49: parent (checked live, 2026-12-19, parent@skl.test, children Maya and Test Student)
- **16 entries flipped to live:** `agenda.sign`, `reportCards.acknowledge`, `conduct.acknowledge`, `conduct.reply`, `slips.forStudent/respond`, `meetings.forStudent/book/cancel`, `documentRequests.list/create`, `profiles.requestMedicalUpdate/addPickup/removePickup`, `fees.saveCard/receipt`. `fees.pay` stays mocked (ADR-054); `cards`, `deleteCard`, `download` stay unavailable.
- **Error codes seen:** a duplicate pickup and an open medical request are both 409 `CONFLICT` (not `PICKUP_DUPLICATE` / `MEDICAL_REVIEW_OPEN`): `profileErrorKey` reads `CONFLICT` as the one conflict the action can meet. A second agenda signature is 409 `AGENDA_ALREADY_SIGNED` (renamed from our `ALREADY_SIGNED`). Slip answered twice: 409 `ALREADY_ANSWERED`; report card twice: 409 `REPORT_CARD_ALREADY_ACKNOWLEDGED`; bad copies: 400 `INVALID_FIELDS`.
- **Conduct:** acknowledge on a positive note is 400 `INVALID_FIELDS`, a reply to one is 409 `CONFLICT` (the seed had only positive notes; a concern note per child was inserted). Acknowledge is idempotent (204 twice). The reply answers `{conversationId, messageId, acknowledged}`. Meeting cancel is idempotent (204 twice); removing a pickup twice is 404.
- **Document request status** is `pending | processing | ready | delivered | rejected` (we had `submitted | ready | collected`): type, badge tones, mock and the `documents.status.*` copy (EN/AR/FR) changed. AR/FR wording of `processing` and `rejected` needs a native check.
- **Nulls the local backend sends** (each crashed a screen): `/me/children[].avatarColor` (ChildCard, switcher), `profile.health.allergies`, `health.dateOfBirth`, `bloodType`, `medicalNotes`. Types now allow them.
- **Shapes that matched:** slips, meetings (`slotEndTime`, `wasRescheduled`, `previousSlotTime`), document requests (`id`, `typeLabel`, `feeUsd`, `hasReadyPdf`), saved card, agenda signature (`signedDates`, `remainingUnsignedCount`), pickup, medical request.
- **Not checked live:** a slip past its deadline, a document PDF download (no gateway route), card payment (mock), a second parent.

### C50: teacher (checked live, 2026-12-20, teacher@skl.test; colleague multi@skl.test; reads checked as parent@ and student@)
- **47 entries flipped to live:** every teacher entry that exists on the backend: `teacherClasses.*`, `attendance.rollCall/saveRollCall`, `gradebook.*` (except edit/delete: pending), `homework.*` teacher calls, `agenda.createEntry/addNote`, `lessonLog.list/save`, `materials.*`, `conduct.forClass/create`, `announcements.create`, `reportCards.forClass/updateComments/submit` (+ detail), `exams.*`, `invigilation.*`/swaps, `exams.uploadPaper`. Still mocked: `fees.pay` (ADR-054). `attendance.excuse` flipped live in Step 6 (2026-12-20). The 13 missing ones stay `available: false`.
- **Shapes that matched (no change):** class list/detail, roll call (`{saved}`), gradebook (`editToken` `not-created` for an empty cell), set score, publish (needs `{publish:true}`), CSV export, homework create/detail/submission/review (`{status:'marked', returnedAt}`)/redo/delete, conduct create (`{id, notificationStatus}`), announcement create, agenda note (`{id}`) and entry (`{id, lessonId, homeworkId}`), lesson save (`{lessonId, status}`), material create/update/delete/views, report card detail/comments/submit, exam create/update/detail/publish, paper upload (`awaitingReview`), swap candidates/request/colleague decision/cancel, paper tasks (`pending|awaitingReview`).
- **Drift found and fixed:**
  - **Revision material without a category answers 500** (backend bug: DB check `ck_materials_category`; a lesson or textbook post is fine, so is a revision post with any category). The app now sends `category: 'studyResource'` for revision posts (`categoryForNewMaterial`, tested). Tell the backend team.
  - **The live exam detail has `classCourseId` and no `classId`:** the type is now optional on both; `resolveExamClassId`/`useExamClassId` (Teacher `features/exams/examClass.ts`) read the class through the teacher's class list, so the edit sheet picks the right course and the gradebook link works.
- **Rules seen live:** roll call needs a period the class has on its timetable (period 2 → 403 `CLASS_NOT_ASSIGNED`), and a future period is 422 `ATTENDANCE_FUTURE_PERIOD`; an empty roster is 400 `INVALID_FIELDS`. Reminder with nobody pending is 409 `NOTHING_TO_REMIND`. Homework create needs a UUID `Idempotency-Key` and a `subjectId` (see below). Swap: the colleague must have a future duty on another day with no lesson overlap; the request needs `replacementTeacherId` too. A paper task needs `paper_author_id` on the exam item (CMS side); a file already used by an exam cannot be used again (422 `EXAM_INVALID_FILE`).
- **Q3 still open:** no teacher endpoint sends `subjectId`, so live homework creation stays off (`classHomework.liveOff`). It works by direct call with the real subject id (checked: the student's list shows it). The report-card detail does list `subjects[].subjectId` for the teacher's course: a possible source if the backend never adds it to `/teachers/me/classes`. We do not build it (ADR-052).
- **Cross-app checks (by direct calls, as the other roles):** a roll call mark → parent attendance day `absent`; homework review → student detail `marked`; a published assessment → parent grades (2 marks, average 18.50, `calculationStatus ready` after a moment); conduct note → parent conduct list (`parentNotified`); announcement → parent news; lesson log, agenda note and material → in the lists. Not checked: a push for each (C51), the student exam timetable for a newly published exam (the CMS reviews it first).
- **Not checked live:** roll call in the UI (it opens only for a period the teacher has today: Sunday has none), homework creation in the UI (Q3), gradebook edit/delete (pending endpoints), file downloads (`local-storage.invalid`), swap approval by the coordinator (CMS), exam grading (parked).

### C51: chat, push and files (checked live, 2026-12-20, student@ and teacher@skl.test)
- **Hub:** the WebSocket upgrade works through the gateway (no SSE or long-polling fallback needed; the client still negotiates, so a fallback stays possible). `ReceiveMessage` goes **only to the conversation group**: the client must call `JoinConversation(conversationId)` per open thread (`chatHub().join/leave`, ChatScreen; re-sent after a reconnect). `BadgesChanged` goes to the user group `{reason: messageReceived | conversationRead, conversationId}`. Payloads are flat (types and mock changed). A restart of the gateway container drops the socket: the client reconnects by itself, rejoins and refetches (Detox, student).
- **Conversations:** the list item id is `conversationId` (not `id`). `GET /conversations/{id}/messages` answers a page **newest first** (we assumed oldest first; it made the thread show in the wrong order, repeated day keys and hid new messages). `nextBefore` is the ISO time of the page's oldest message and is absent on the last page. `useMessages` sorts each page with `oldestFirst()`.
- **Files:** `POST /files` answers 201 `{fileId, contentType, sizeKb}`; a file over 10 MB and a wrong type are **400 with no code** and a `detail` ("File size exceeds the 10 MB limit." / "Only JPG, PNG, PDF, and MP4 files are accepted."): `errorMessageKey` reads the `detail` (MP4 is accepted by the server). `GET /files/{id}` answers 200 `{url, expiresAt (20 min), contentType, name, sizeBytes}` for the owner and a student of the class; another user's upload is 403 `FORBIDDEN`; unknown id 404. The signed link is on `local-storage.invalid`, so the viewer ends in its error state with Try again (Detox `viewer.error`). Real PDF, photo and video decoding and expiry refetch (`getFileUrl(force)`) are Jest-only; check by eye on the phone against a deployed backend.
- **Push (no console access):** routing is tested with the §9 payloads (Jest): flat data, `category`/`locale` are not params, `type` stays a param (documentRequests), Teacher `homework`/`grades`/`exams` → `homeworkReview`/`gradebook`/`exams` (`routeForTarget(target, role)`). A real push from the backend team stays open under C39.
- **Not checked live:** the parent and teacher apps' chat (same shared code; typechecked, Jest), a read tick (no UI), typing/online (none).

### C56: the 7 shipped endpoints (checked live, 2026-12-20, teacher@skl.test; code read in Apex-School-Backend)
- **Backend pull `9a58525` (2026-12-20, after the checks below): `POST /homework` now takes `{classCourseId, title, instructions, dueDate, maxMark, attachmentFileIds?}`** (no `classId`/`subjectId`; the `classCourseId` comes from `GET /teachers/me/classes?filter=all`). `CreateHomeworkRequest`, the Teacher sheets (New homework, Log lesson), the mock and tests follow. Nothing else changed in that pull (docs + `classId`/`subjectId` examples only). Not called live yet (Step 7).
- **`subjectId`** is on every `GET /teachers/me/classes` item and **`classId`** on `GET /exams/{id}`. Live homework creation (`POST /homework`) is possible (Q3 closed); the Teacher app only switches it off if a row lacks `subjectId`.
- **Home (student/parent):** probed as student@ and parent@ (Maya): as the types had it (the parent keys `kpis`, `forChild`, `recentActivity`, `feesSummary` are left out for students, not null); `kpis.attendancePct` nullable. **Home (teacher):** `termLabel`, `todaysClasses[].subject` and `.room` nullable, `needsAttention[].classId` absent for `toGrade`/`reportCardsPending` (types now nullable).
- **Badges:** student `{notifications, messages, agenda}`; parent adds `agendaUnsigned, missingHomework, newMaterials, pendingSlips, unackedReportCards, unackedConductNotes` (takes `?studentId=`); teacher `{notifications, messages, agendaUnsigned, reportCardsPending, lessonLogMissing, toGrade}`. Same as our types.
- **Class agenda** differs from what we built. Days are Monday to **Sunday** (we show Mon to Fri). Per day: `lessons[{period, lessonId, subject, teacher, topic, logged}]` (no `status`, `subjectCode`, "mine", bell times), `homework[{id, title, dateGiven, dueDate, subject}]`, `notes[{id, body, studentId, studentName}]`, `remarks[{id, studentId, studentName, type, body, author}]`, `signatures{signedCount, total, students[{id, name, signed, signedAt, parentNote, signatureImageFileId}]}` (homeroom only, also for future days). The app converts it in `features/agenda/classAgendaWire.ts`; "mine" is the subject name match, a lesson of today not yet logged reads "Later today" (no bell times).
- **Reminders:** body `{date, studentIds?}`; 200 `{queuedCount}`, **0** when everyone signed (our 409 `NOTHING_TO_REMIND`, 429 and past-days-only rule do not exist); 403 `CLASS_NOT_ASSIGNED` unless the teacher is the class's homeroom. **Not called live** (it notifies real parents); tested on the mock only.
- **Assessment PATCH/DELETE:** PATCH body `{title?, type?, maxScore?, weightPct?}` (400 `INVALID_FIELDS` if empty) answers `{id, title, type, maxScore, weightPct, status, date}`. Both 404 `ASSESSMENT_NOT_FOUND`. On the test classes (EB9 B and EB6 A have released report cards) both answered **409 `REPORT_CARD_LOCKED`**, so a successful edit/delete was **not seen live**. The draft "C56 throwaway" created in EB9 B (id 01a2946f-e9c4-730c-a606-d71f53280404) could not be deleted: please remove it, or tell us a class where drafts are editable.

