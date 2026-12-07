# Screen map: #01–#79

One row per screen or sheet of Combined Spec §5.4. Built in C02 by merging three extracts:
- **Prototype / gallery:** greps of `al-arz-school/{student,parent,teacher}-app.html` and `design/index.html`. `@n` is a line number in that file. Sheets are functions that call `openSheet(...)` (S @838, P @1338, T @655). Gallery shots are `<div id="shot-…">` blocks: `s-` student, `p-` parent, `t-` teacher, `l-` language variants.
- **Registry keys:** our proposed `endpoints.<module>.<name>` keys. Rules and payloads are in `reference/spec-<module>.md`, and full examples are under the screen in `reference/spec-screens.md`.
- **Components:** from the blueprint "Used on" column (`reference/blueprint-components.md`). Items marked *(inferred)* are not stated in the blueprint. Every screen also uses the global set: C01 ScreenHeader (except #04, #28), C03, C29, C33, C47 Skeleton, C48 ErrorState, C50 OfflineBanner, C51 Toast. Sheets use C43 BottomSheet and C13 Button.
- **Cards:** from the `**Screens:**` lines in `PLAN.md`.

## Known gaps (check these when the card is built)
- **#03 Switch workspace:** not built (ADR-001: three separate apps).
- **#02 Forgot password:** in every prototype it's an inert "Forgot?" span. Design it from the spec only.
- **Teacher prototype:** has no #05 Notifications, #10 School news (only an Announcements tab in `inbox`), #37 Help or #38 Contact support. Teacher #11 is a full screen (`announce`), not a sheet.
- **Student prototype:** #37 Help is a `soon()` stub. It has a pay sheet (`payFeeS`), but student fees are read-only (C21). Don't build it.
- **#58 / #60:** teacher `homework` @2010 (the per-class list) is mapped to #58. `hwreview` @2023 (one assignment's submissions; titled "Homework review") is mapped to #60. Confirm this in C33.
- **#73 / #77 / #78:** in the prototype these are direct actions or sheets, not screens. #78 grading is blocked by O-1 (it shows "not ready").
- **Cards:** the parent variants of #10 and #33–#37 appear in no card (C24 lists #05–#09, #12–#17, #19, #20, #22, #25, #27, #28, #30). Teacher #28 isn't named in C35. Fix this when you reach C24 and C35.
- **#52 and #64 make no request.** #52 is built from the gradebook response. #64 shows the signature image through the file link already loaded by #62.
- **Tags:** §5.4 marks `homework.forStudent`, `conduct.forClass` and `conduct.create` as CHANGED, but §6 doesn't. The module files follow §6.

| # | Name | Type | Apps | Prototype (file → `SCREENS` key @line; sheet fn @line) | Gallery shots (`design/index.html`) | Registry keys | Components | Cards |
|---|---|---|---|---|---|---|---|---|
| 01 | Sign in | screen | SPT | student → `login` @1700; parent → `login` @2570; teacher → `login` @1634 (doLogin: S @2039, P @3122, T @2163) | shot-t-login | `auth.login`, `auth.refresh`, `auth.registerDevice` | C14 | C13 |
| 02 | Forgot/reset password | sheet | SPT | — (inert "Forgot?" span inside login: student @1706, parent @2576, teacher @1643; no handler) | — | `auth.forgotPassword`, `auth.resetPassword` | C43, C13 *(no component names this screen; generic sheet)* | C13 |
| 03 | Switch workspace (multi-role) | screen | — | **not built** (DROPPED, ADR-001); not in any prototype | — | `config.cms` | C06 | — |
| 04 | Home | screen | SPT | student → `home` @1710; parent → `home` @2580; teacher → `home` @1647 (refreshHome @2312, needsAttention @2304) | shot-s-home; shot-p-home, shot-p-home-agenda, shot-l-p-home-fr; shot-t-home, shot-t-home-attention, shot-l-t-home-ar, shot-l-t-qpage2-ar, shot-l-t-home-fr | `config.cms`, `config.badges`, `home.student`, `home.teacher` | C02, C04, C05, C27, C32, C03, C40 *(teacher "today's classes", inferred)* | C13 (S), C23 (P), C29 (T) |
| 05 | Notifications | screen | SPT | student → `notifs` @1969 (markNotifs @2108); parent → `notifs` @2829 (openNotif @3094, readAll @3093); teacher → — | shot-p-notifs | `notifications.list`, `notifications.markRead`, `notifications.markAllRead` | C61, C21, C49, C03 (mark all read) | C13, C24, C29 |
| 06 | Timetable | screen | SPT | student → `timetable` @1765 (ttPick @873); parent → `timetable` @2821 (ttPick @3090); teacher → `timetable` @1894 (ttPick @2271) | shot-s-timetable, shot-s-timetable-tue, shot-l-s-timetable-ar, shot-l-s-timetable-fr; shot-p-timetable | `timetable.week` | C23, C40, C41, C30 | C14, C24, C29 |
| 07 | Calendar | screen | SPT | student → `calendar` @1958 (calGrid @2151, pickDay @2152); parent → `calendar` @2939 (calGrid @3212); teacher → `calendar` @1934 (calGrid @2484) | — | `calendar.range` | C38, C39 | C14, C24, C29 |
| 08 | Messages | screen | SPT | student → `chats` @1974; parent → `chat` @2691; teacher → `inbox` @1825 (inboxTab @2223: Messages/Announcements) | shot-p-chat | `messaging.conversations`, `messaging.startConversation` | C62, C31, C49 | C20, C24, C29 |
| 09 | Chat | screen | SPT | student → `chatroom` @1979 (openChat @2109, sendMsg @2110); parent → `thread` @2699 (openThread @3040, sendChat @3181); teacher → `chat` @1837 (sendChat @2233) | shot-p-thread | `messaging.messages`, `messaging.send` | C63, C20, C15 (multiline composer), C01 (contact variant) | C20, C24, C29 |
| 10 | School news | screen | SPT | student → `news` @1809; parent → `news` @2873; teacher → — (only the Announcements tab in `inbox`, inboxTab @2223) | — | `announcements.list` | C33 (example card, s034) | C19 (S), C36 (T) |
| 11 | New announcement | sheet | T | teacher → `announce` @1849 (a SCREENS key, not a sheet; opened from inbox "+") | — | `files.upload`, `announcements.create` | — (none named) | C36 |
| 12 | Homework | screen | SP | student → `homework` @1776 (setHwFilter @2058); parent → `homework` @2752 (setHw @3052) | shot-s-homework; shot-p-homework | `homework.forStudent` | C52, C21, C28, C32, C30, C49, C53 (marked homework) | C16, C24 |
| 13 | Homework sheet | sheet | SP | student → openHw @2059 / renderHwSheet @2060 (pickHwFile @2070, submitHw @2071); parent → hwDetail @3053 | — | `homework.detail`, `files.upload`, `homework.handIn`, `files.get` | C43, C44, C19, C13 (Submit), C53 *(inferred, marked)* | C16, C24 |
| 14 | Grades | screen | SP | student → `grades` @1791; parent → `grades` @2680 | shot-s-grades, shot-l-s-grades-ar | `grades.forStudent` | C35, C36, C37, C32, C30 | C17, C24 |
| 15 | Subject marks | sheet | SP | student → subjectBreakdown @932; parent → subjectBreakdown @1426 | — | `grades.subject` | C43 | C17, C24 |
| 16 | Report cards | screen | SP | student → `reportcards` @1847; parent → `reportcards` @2711 | shot-s-reportcards; shot-p-reportcards | `reportCards.forStudent` | C54, C46, C45 (report card locked), C31 | C17, C24 |
| 17 | Report card | screen | SP | student → `reportcard` @1861 (openRC @2076); parent → `bulletin` @2727 (openBulletin @3043) | shot-s-reportcard; shot-p-bulletin, shot-l-p-bulletin-ar | `reportCards.detail`, `reportCards.pdf` | — (none named) | C17, C24 |
| 18 | Acknowledge report card | sheet | P | parent → ackReport @3044 / confirmAck @3049 | — | `reportCards.acknowledge` | C17, C43 *(inferred)* | C25 |
| 19 | Exam timetable | screen | SPT | student → `exams` @1832 (examTab @2095, examInfo sheet @2096); parent → `examtt` @2783; teacher → `examtt` @2095 (tab 'sched', openExamTT @2404) | shot-s-exams, shot-l-s-exams-fr; shot-p-examtt; shot-t-examsched | `exams.timetable` | C42, C22, C34 (next exam), C30, C39 *(exam list, inferred)* | C15, C24, C37 |
| 20 | Conduct notes | screen | SP | student → `conduct` @1887 (setConductFilter @2077); parent → `conduct` @2768 | shot-s-conduct | `conduct.forStudent`, `conduct.acknowledge` | C55, C21, C28, C34 (conduct grade), C53 (conduct note detail) | C19, C24 |
| 21 | Reply to a conduct note | sheet | P | parent → replyNote @3062 / sendNoteReply @3065 (ackNote @3061) | — | `conduct.reply` | C15, C43 *(inferred)* | C25 |
| 22 | Agenda | screen | SP | student → `agenda` @1936 (openAgenda @1047, agPick @1048); parent → `agenda` @2632 (openAgenda @1710, agPick @1707) | shot-s-agenda, shot-s-agenda-signed, shot-l-s-agenda-ar; shot-p-agenda, shot-p-agsigned, shot-p-agenda-maya, shot-p-agenda-notes, shot-p-agenda-allsigned, shot-l-p-agenda-ar | `agenda.forStudent` | C24, C56, C45 (signature state), C30, C59, C01 (with subtitle variant) | C15, C24 |
| 23 | Sign the agenda | sheet | P | parent → agSign @1719 (agPadInit @1734, agClear @1746, agConfirm @1748) | shot-p-agsign, shot-p-agsignall, shot-l-p-agsign-ar | `files.upload`, `agenda.sign` | C43, C16, C17, C15 (note to the teacher, inferred from p018), C13 (Sign) | C25 |
| 24 | View signature | sheet | P | parent → agView @1713 | shot-p-agview | `files.get` | — (none named) | C25 |
| 25 | Attendance | screen | SP | student → `attendance` @1946; parent → `attendance` @2665 | — | `attendance.forStudent` | C65, C28, C34 (attendance rate), C31 (attendance days) | C15, C24 |
| 26 | Excuse a late arrival or absence | sheet | P | parent → addReason @3127 / submitReason @3135 | — | `files.upload`, `attendance.excuse` | C43, C14, C15, C19 (doctor's note) | C25 |
| 27 | Class materials | screen | SPT | student → `materials` @1928 (setMatTab @1331); parent → `materials` @2624 (openMaterials @2170); teacher → `materials` @1908 (cmPickTab @901) | shot-s-materials, shot-s-revision, shot-s-textbooks, shot-l-s-materials-ar; shot-p-materials, shot-p-materials-maya, shot-p-mat-revision, shot-p-mat-textbooks, shot-l-p-materials-ar; shot-t-materials, shot-t-mat-revision, shot-t-mat-s1b, shot-l-t-materials-fr | `materials.forStudent`, `materials.forClass` | C22, C21, C57, C58, C59, C45 (missed-class card), C30, C49; T variant: C59 (teacher materials, inferred) | C18, C24, C35 |
| 28 | Material viewer | screen | SPT | student → openViewer @1499 (openItem @1346, openPdf @1513, openSlides @1527, openVideo @1602, openBoard @1453, openLinkItem @1544); parent → openViewer @2302 (openItem @2178, openPdf @2312, openSlides @2326, openVideo @2396, openBoard @2545, openLinkItem @2189); teacher → openViewer @1207 (openPdf @1221, openSlides @1235, openVideo @1311, openBoard @1076, openLinkItem @1252) | shot-s-board, shot-s-pdf, shot-s-video, shot-s-slides, shot-l-s-board-ar; shot-p-board, shot-p-pdf, shot-p-video; shot-t-board, shot-t-video | `files.get`, `materials.markViewed` | C60 | C18, C24 |
| 29 | Library | screen | S | student → `library` @1984 (libTab @2115) | — | `library.forStudent` | — (none named) | C18 |
| 30 | Fees | screen | SP | student → `fees` @1990 (payFeeS sheet @2116, pickPayS @2120, confirmPayS @2121); parent → `fees` @2883 (feesList @3136, feesTab @3146) | shot-p-fees | `fees.forStudent` | C64, C31, C34 (outstanding balance), C45 (fees managed by a parent) | C21, C24, C26 |
| 31 | Checkout | sheet | P | parent → payFees @3147 (pickM @3166, addCard @3167, confirmPay @3171) | — | `fees.saveCard`, `fees.pay` | C43, C64 (selection checkbox), C13 (Pay now) | C26 |
| 32 | Payment history and receipt | sheet | SP | student → — (paid rows inline in `fees` @1990, no receipt sheet); parent → viewReceipt @3177 | — | `fees.receipt` | C44 | C21, C26 |
| 33 | Profile | screen | SPT | student → `profile` @1819; parent → `profile` @2899; teacher → `profile` @1858 | — | `config.profile`, `profiles.student` | — (none named) | C21 (S), C29 (T) |
| 34 | Edit profile | sheet | SPT | student → editProfile @2144; parent → editProfile @3205; teacher → editProfile @2264 | — | `config.updateProfile` | C43, C14 (phone editable; name/email read-only), C13 (Save changes) | C21, C29 |
| 35 | Settings | screen | SPT | student → `settings` @1898; parent → `settings` @2908; teacher → `settings` @1865 (all three: pickLanguage/pickAppearance/openLangActions) | shot-l-actsheet (language action sheet) | `config.preferences`, `config.updatePreferences`, `auth.logout` | C66, C18, C31, C04 (Settings header) | C21, C29 |
| 36 | Change password | sheet | SPT | student → changePassword @2139; parent → changePassword @3200; teacher → changePassword @2259 | — | `auth.changePassword` | C14 *(password variant, inferred)*, C43 | C21, C29 |
| 37 | Help & support | screen | SPT | student → — (drawer `soon('Help & support')` @513; settings row @1922); parent → `help` @2859; teacher → — (drawer `soon()` @547; settings row @1888) | shot-p-help | `help.get` | — (none named; ErrorState links to it) | C21, C29 |
| 38 | Contact support | sheet | T | — | — | `help.contactSupport` | C19 (report a support issue) | C37 |
| 39 | Child switcher | sheet | P | parent → switchChild @3124 / pickChild @3126 | — | `config.children` | C07, C43 | C23 |
| 40 | Child profile | screen | P | parent → `child` @2845 | shot-p-child | `profiles.student`, `profiles.requestMedicalUpdate` | — (none named) | C28 |
| 41 | Authorise a person | sheet | P | parent → addPickup @3110 / savePickup @3116 (removePickup @3117) | — | `profiles.addPickup`, `profiles.removePickup` | — (none named) | C28 |
| 42 | Permission slips | screen | P | parent → `slips` @2810 | shot-p-slips | `slips.forStudent` | C49 | C26 |
| 43 | Sign a permission slip | sheet | P | parent → signSlip @3080 / confirmSlip @3086 (declineSlip @3087) | — | `slips.respond` | C16, C17 (consent), C14 (slip name), C13 (Sign), C43 | C26 |
| 44 | Parent–teacher meetings | screen | P | parent → `meetings` @2799 | shot-p-meetings | `meetings.forStudent` | — (none named) | C27 |
| 45 | Book a slot | sheet | P | parent → openSlots @3068 / renderSlots @3069 (choose @3075, bookSlot @3076, cancelBooking @3077) | shot-p-slots | `meetings.book`, `meetings.cancel` | C25, C43 | C27 |
| 46 | Document requests | screen | P | parent → `documents` @2836 | shot-p-documents | `documentRequests.list` | C44 (document request detail) | C27 |
| 47 | New document request | sheet | P | parent → newDocReq @3098 / renderDocForm @3099 (docSet @3106, submitDocReq @3107) | — | `documentRequests.create` | C14, C43 | C27 |
| 48 | My classes | screen | T | teacher → `classes` @1704 | — | `teacherClasses.list` | — | C29 |
| 49 | Class detail | screen | T | teacher → `class` @1724 (openClass @2165; student sheet studentProfileT @2291) | — | `teacherClasses.detail` | — | C29 |
| 50 | Roll call | screen | T | teacher → `attendance` @1746 (openAttendance @2166, setAtt @2168, markAll @2169, submitAttendance @2170) | shot-t-attendance | `attendance.rollCall`, `attendance.saveRollCall` | C26, C67, C65 (roll call header) | C30 |
| 51 | Gradebook | screen | T | teacher → `gradebook` @1787 (openGradebook @2167, gbTab @2180, gbList @2181); class picker `grades` @1772 | shot-t-gradebook | `gradebook.forClass` | C22 (tabs) | C31 |
| 52 | Student term breakdown | sheet | T | teacher → studentGrade @2196 | — | no request | — | C31 |
| 53 | New/edit assessment | sheet | T | teacher → newAssessment @2207 / addAssessment @2212 | — | `gradebook.createAssessment`, `gradebook.updateAssessment`, `gradebook.deleteAssessment` | — | C31 |
| 54 | Assessment detail | screen | T | teacher → `assess` @1804 (openAssessment @2194, togglePublish @2195) | — | `gradebook.assessment`, `gradebook.publish`, `gradebook.export` | — | C31 |
| 55 | Edit a score | sheet | T | teacher → editScore @2200 (quickScore @2205, saveScore @2206) | — | `gradebook.setScore` | — | C31 |
| 56 | Report-card checklist | screen | T | teacher → `reportcards` @1945 (openReportCards @2398) | shot-t-reportcards | `reportCards.forClass` | — | C32 |
| 57 | Bulletin editor | screen | T | teacher → `reportcard` @1962 (openReportCard @2399, rcAdd @2407, rcSave @2408) | shot-t-reportcard, shot-l-t-reportcard-ar-dark | `reportCards.updateComments`, `reportCards.submit` | — | C32 |
| 58 | Homework review | screen | T | teacher → `homework` @2010 (openHomework @2400); see #60 | — (see #60) | `homework.forClass` | — | C33 |
| 59 | New homework | sheet | T | teacher → newAssignment @2214 / addHomework @2220 | — | `homework.create` | — | C33 |
| 60 | Homework detail | screen | T | teacher → `hwreview` @2023 (openHwReview @2401; title "Homework review") | shot-t-hwreview | `homework.detail`, `homework.remind` | — | C33 |
| 61 | Review a submission | sheet | T | teacher → hwSub @2417 (hwQuick @2429, hwReturn @2430, hwRemind @2433) | — | `homework.studentSubmission`, `homework.review`, `homework.requestRedo` | — | C33 |
| 62 | Class agenda | screen | T | teacher → `agenda` @2071 (openAgenda @2342, agRemind @2348, agRemindOne @2358) | shot-t-agenda-today, shot-t-agenda-notes, shot-t-agenda-eb9a, shot-t-agenda, shot-l-t-agenda-fr, shot-l-t-agenda-ar | `agenda.forClass`, `agenda.remind` | — | C34 |
| 63 | Add agenda entry | sheet | T | teacher → agAdd @2360 / agSave @2382 (agPrefill @2379, agPickTone @2381) | shot-t-agadd | `agenda.addNote` | — | C34 |
| 64 | Signature detail | sheet | T | teacher → agSigSheet @2349 | shot-t-agsig | no request | — | C34 |
| 65 | Lesson log | screen | T | teacher → `lessonlog` @2053 (openLessonLog @2403) | shot-t-lessonlog | `lessonLog.list` | — | C34 |
| 66 | Log lesson | sheet | T | teacher → logLesson @2454 / saveLesson @2466 (llChips @2465) | — | `lessonLog.save` | — | C34 |
| 67 | Post a material | sheet | T | teacher → openPost @979 / cmPostGo @1006 | shot-t-post, shot-l-t-post-ar | `materials.create` | C59 *(teacher materials, "hidden (teacher)" state, inferred)* | C35 |
| 68 | Manage a material | sheet | T | teacher → attMenu @950 (attHide @958, attToRev @959, attRename @962, attDelete @964) | shot-t-attmenu | `materials.update`, `materials.remove` | C59 *(teacher materials, "hidden (teacher)" state, inferred)* | C35 |
| 69 | Seen by students | sheet | T | teacher → openSeen @937 | shot-t-seen | `materials.views` | — | C35 |
| 70 | Conduct notes (teacher) | screen | T | teacher → `conduct` @2039 (openConduct @2402, cdSetFilter @2436) | shot-t-conduct | `conduct.forClass` | C55, C21 *(conduct filter, inferred)* | C36 |
| 71 | New conduct note | sheet | T | teacher → newConduct @2437 / saveConduct @2447 (cdPickType @2446) | — | `conduct.create` | — | C36 |
| 72 | My invigilation | screen | T | teacher → `examtt` @2095, tab 'my' (tab buttons @2097; openExamTT('my') @2404) | shot-t-invig | `invigilation.mine` | — | C37 |
| 73 | Upload exam paper | sheet | T | teacher → uploadPaper @2475 (direct action, no sheet; sets paperStatus) | — | `exams.uploadPaper` | — | C37 |
| 74 | Swap request | sheet | T | teacher → swapDuty @2476 / sendSwap @2481 | — | `invigilation.swapCandidates`, `invigilation.requestSwap`, `invigilation.updateSwap` | — | C37 |
| 75 | Exams | screen | T | teacher → `exams` @1901 | — | `exams.list` | — | C37 |
| 76 | Create exam | sheet | T | teacher → createExam @2275 / addExam @2284 (pickExType @2283) | — | `exams.create` | — | C37 |
| 77 | Exam detail and publish | screen | T | teacher → openExamT @2285 (a sheet in the prototype) / publishExam @2289 | — | `exams.detail`, `exams.publish` | — | C37 |
| 78 | Exam grading | screen | T | teacher → gradeExam @2290 (toast-only action, no screen) | — | `exams.autoGrade`, `exams.submissions` | — | C37 |
| 79 | Reports | screen | T | teacher → `reports` @1916 (repClass @2272) | — | `reports.teacher`, `reports.export` | — | C37 |
