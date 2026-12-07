# Spec §5: app structure, screen catalogue and §5.4 screen by screen (#01–#79)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` (pdftotext raw mode, headings added). The PDF is the authority; fix this extract if it disagrees.

## 5. App structure and screen catalogue

After sign-in the app reads user.roles . One role opens its navigator directly; several roles open Switch workspace (also reachable from the drawer). The drawer and Home quick-access tiles come from GET /cms/config?role=… (labels, icons, order, visibility). Routes stay in app code.

### 5.1 Shared screens (written once, adapted by role)

Screen Sign in · Forgot · Reset password Switch workspace Home

Roles SPT

Role differences Same screens for all roles.

multi-role Only for accounts with more than one role.

SPT

S: now/next, average, cards. P: child card, KPIs, "For {child}", activity, fees banner. T: KPIs, today's classes, needs attention. Quick access paged from CMS.

Replaces (source screens)
Teacher §01; Student and Parent "reviewed with sign in"
Teacher §02-5
Student Home 1/2; Parent §01, §02, §03 (one scrolling, paged screen); Teacher §02

Child switcher (sheet)

P

Opened from Home, Fees, Child profile and the

Parent §04

drawer.

Timetable

SPT

One week request; Mon–Fri chips filter on the phone. Student Timetable Mon + Tue;

T shows the class per period.

Parent §20; Teacher §12

Calendar

SPT

Month grid + upcoming. P: booked meetings and fee due dates. T: staff events, invigilation, own meeting bookings.

Student Calendar; Parent §29; Teacher §16

Notifications

SPT

P: feed across all children, tapping switches child.

Student Notifications; Parent §25; Teacher §02-6

Messages · Chat

SPT

S: teachers of the class. P: teachers of the active child. T: students and parents of their classes.

Student Messages + Chat; Parent §23, §24; Teacher §15 (conversations part)

School news

SPT

T adds "New announcement" (sheet) and a "Sent by me" tab with scheduled posts.

Student School news; Parent §26; Teacher §15 (announcements tab) + Announce tile

Homework · Homework sheet S P

S: attach and hand in. P: read only + "Message teacher".

Student Homework + sheet; Parent §17, §18

Grades · Subject sheet

SP

Report cards · Report card

SP

Rank hidden for S when the setting is off.
One screen with the PDF button at the end. P: Acknowledge sheet.

Student My grades + Subject marks; Parent §10, §11
Student Report cards, Report card, Report card end; Parent §14, §15, §16

Exam timetable

SPT

S/P: seat, syllabus, rules, Brevet, completed. T: classes, "You invigilate", My invigilation tab, paper upload, swap sheet.

Student Exam timetable; Parent §19; Teacher §10 + "Exam dates" tile

Conduct notes

SP

P: Acknowledge, Reply sheet.

Student Conduct; Parent §21, §22

Agenda

SP

Week strip + day. P: Sign sheet (single or bulk), View Student Agenda + Agenda

signature sheet. S: sees who signed, not the note.

signed day; Parent §05, §06, §07

Attendance

SP

P: pending alert + Excuse sheet.

Student Attendance; Parent §08, §09

Class materials (Lessons · Revision · Textbooks)

SPT

S/P: missed-lesson card, Save offline. T: post sheet, hide, move, rename, delete, Seen by.

Student Materials, Revision, Textbooks; Parent §12; Teacher §13

Material viewer (photo · PDF · S P T slides · video)

Fees

SP

Profile

SPT

Edit profile (sheet) Settings Change password (sheet) Help & support

SPT SPT SPT SPT

One viewer with four renderers; "Next attachment".
S: read only ("managed by a parent account"). P: Checkout sheet (card), Receipt sheet. S: own school profile. P: My profile + Child profile (health, contacts, pickups) + Authorise person sheet. T: profile card in Settings. Phone only; name and email greyed out.
Notification switches by role; language, appearance and Face ID are device only. Same for all. School contacts and FAQs; T also gets "Contact support".

Student Board photo, PDF reader, Video, Slides; Parent §13; Teacher preview
Student Fees; Parent §32, §33, §34
Student Profile; Parent §37, §39, §40; Teacher §02-7
Student Edit profile; Parent §38; Teacher §17-3/4
Student Settings + Settings scrolled; Parent §41; Teacher §17
Parent §42; Teacher §17-9/10
Parent §43; Teacher §18

### 5.2 Role-specific screens

Role

Screens

Student

Library · Digital books (reader = Material viewer).

Parent

Permission slips + Sign slip sheet · Parent–teacher meetings + Slot sheet (book / move / cancel) · Document requests + New request sheet.

Teacher

My classes (filters) · Class detail (roster) · Roll call · Gradebook (assessments / students tabs) + Assessment detail + Score sheet + New/Edit assessment sheet + Student breakdown sheet · Report-card checklist + Bulletin editor (comments, conduct, effort, submit, draft PDF) · Homework review (list, assignment detail, student submission with Return / Return for redo, New homework sheet) · Agenda (class, week, day; Add entry sheet; Signature detail) · Lesson log (+ Log lesson sheet) · Conduct notes + New note sheet · Exams (list, create, detail) · Reports.

### 5.3 Screens removed as duplicates

Removed Student "Timetable · Tuesday"

Now Same Timetable screen; day chip.

Student "Agenda · signed day"

Same Agenda screen; previous week.

Student "Report card · Download PDF"

End of the Report card screen.

Student "Settings · preferences and security"

Same Settings screen, scrolled.

Student Board photo / PDF reader / Video lesson / Slides

One Material viewer.

Student Revision, Textbooks (separate pages)

Tabs of Class materials.

Parent Home quick access page 2, Home "For Omar" Same Home screen (pager + scroll). (scrolled)

Teacher Home tile "Attendance"

My classes → Roll call (it already used the same route).

Teacher Gradebook "Select class"

My classes with gradebook columns.

Teacher "Announce" tile and Inbox "Announcements" tab

School news → New announcement / Sent by me.

Teacher "Exam dates" tile

Exam timetable.

Teacher Settings → Language (CMS reload)

Device-only language picker in shared Settings.

Parent Help "Message Administration"

Removed (no office chats in v1).

Student/Parent report-card "Preview (demo)"

Removed (no preview in v1).


## 5.4 Screen by screen


Each screen or sheet has its own page: the screenshots from the source documents on the left (numbered markers are the source's), what the merged screen does by role on the right, and the requests it makes. Every request is described in full the first time it appears; later screens link back to it. Section 6 is the compact index of all endpoints.

79 pages · screenshots from Student blueprint v1.3, Parent specification and Teacher specification.

Shared screens 01 · Sign in (screen, S P T) 02 · Forgot / reset password (sheet, S P T) 03 · Switch workspace (screen, multi-role) 04 · Home (screen, S P T) 05 · Notifications (screen, S P T) 06 · Timetable (screen, S P T) 07 · Calendar (screen, S P T) 08 · Messages (screen, S P T) 09 · Chat (screen, S P T) 10 · School news (screen, S P T) 11 · New announcement (sheet, T) 12 · Homework (screen, S P) 13 · Homework sheet (sheet, S P) 14 · Grades (screen, S P) 15 · Subject marks (sheet, S P) 16 · Report cards (screen, S P) 17 · Report card (screen, S P) 18 · Acknowledge report card (sheet, P) 19 · Exam timetable (screen, S P T) 20 · Conduct notes (screen, S P) 21 · Reply to a conduct note (sheet, P) 22 · Agenda (screen, S P) 23 · Sign the agenda (sheet, P) 24 · View signature (sheet, P) 25 · Attendance (screen, S P) 26 · Excuse a late arrival or absence (sheet, P)

27 · Class materials (screen, S P T) 28 · Material viewer (screen, S P T) 29 · Library (screen, S) 30 · Fees (screen, S P) 31 · Checkout (sheet, P) 32 · Payment history and receipt (sheet, S P) 33 · Profile (screen, S P T) 34 · Edit profile (sheet, S P T) 35 · Settings (screen, S P T) 36 · Change password (sheet, S P T) 37 · Help & support (screen, S P T) 38 · Contact support (sheet, T) Parent-only screens 39 · Child switcher (sheet, P) 40 · Child profile (screen, P) 41 · Authorise a person (sheet, P) 42 · Permission slips (screen, P) 43 · Sign a permission slip (sheet, P) 44 · Parent–teacher meetings (screen, P) 45 · Book a slot (sheet, P) 46 · Document requests (screen, P) 47 · New document request (sheet, P) Teacher-only screens 48 · My classes (screen, T) 49 · Class detail (screen, T) 50 · Roll call (screen, T) 51 · Gradebook (screen, T) 52 · Student term breakdown (sheet, T)

53 · New / edit assessment (sheet, T) 54 · Assessment detail (screen, T) 55 · Edit a score (sheet, T) 56 · Report-card checklist (screen, T) 57 · Bulletin editor (screen, T) 58 · Homework review (screen, T) 59 · New homework (sheet, T) 60 · Homework detail (screen, T) 61 · Review a submission (sheet, T) 62 · Class agenda (screen, T) 63 · Add agenda entry (sheet, T) 64 · Signature detail (sheet, T) 65 · Lesson log (screen, T) 66 · Log lesson (sheet, T) 67 · Post a material (sheet, T) 68 · Manage a material (sheet, T) 69 · Seen by students (sheet, T) 70 · Conduct notes (teacher) (screen, T) 71 · New conduct note (sheet, T) 72 · My invigilation (screen, T) 73 · Upload exam paper (sheet, T) 74 · Swap request (sheet, T) 75 · Exams (screen, T) 76 · Create exam (sheet, T) 77 · Exam detail and publish (screen, T) 78 · Exam grading (screen, T) 79 · Reports (screen, T)

Teacher §01


## #01 Sign in
Student · Parent · Teacher One sign-in screen for every role. The response carries user.roles : one role opens its navigator, several open Switch workspace. After sign-in the app registers the device for push with its language ( PUT /me/devices ). Replaces Teacher §01; Student and Parent sign-in
### Requests


#### POST /api/v1/auth/login Sign in; returns tokens, roles and linked children Body

anon

{"email": "d.khoury@alarz.edu.lb", "password": "••••••", "device": {"pushToken": "fcm_9x8a", "platform": "ios", "locale": "en"}}

Response

200 {"accessToken": "eyJ…", "expiresIn": 900, "refreshToken": "rt_…", "user": {"id": "u-101", "fullName": "Ms. Dana Khoury", "roles": ["teacher", "parent"], "homeroomClassId": "cls-eb9b", "children": [{"studentId": "stu-1041", "fullName": "Omar Haddad", "className": "EB9 B"}]}}

Errors 400 invalid fields · 401 bad credentials · 403 disabled / no role · 423 locked · 429 too many attempts Rule One role opens its navigator; several roles open Switch workspace. App Access token in memory, refresh token in SecureStore.


#### POST /api/v1/auth/refresh NEW Exchange a refresh token for a new pair Body
{"refreshToken": "rt_…"}
Response 200 {"accessToken": "eyJ…", "expiresIn": 900, "refreshToken": "rt_new…"}
Errors 401 expired or revoked → sign in .NET Rotation: each refresh token works once; reuse revokes the whole family. App Called automatically once on a 401, then the request is retried.

anon


#### PUT /api/v1/me/devices NEW

any

Register this device for push, with its language

Body

{"pushToken": "fcm_9x8a", "platform": "android", "locale": "ar"}

Response

204 No Content

Decided Language is device-only; push and email text for this device use this locale.


## #02 Forgot / reset password
Student · Parent · Teacher Email field → same confirmation for known and unknown emails. The emailed link opens the app on the reset form. Replaces Teacher §01 password recovery
### Requests

#### POST /api/v1/auth/forgot-password Send a reset link Body
{"email": "d.khoury@alarz.edu.lb", "locale": "en"} Response
202 {"message": "If an active account exists…", "expiresInMinutes": 30} Errors 400 invalid email · 429 limit Rule Same answer for unknown emails.

#### POST /api/v1/auth/reset-password Set a new password from the emailed link Body
{"email": "…", "token": "CfDJ8N…", "newPassword": "••••••"} Response
204 No Content Errors 400 invalid / expired token · 422 password policy

anon anon

Teacher §01 · recovery


## #03 Switch workspace
Users with several roles Shown only for accounts with more than one role (for example a teacher who is also a parent). Also reachable from the drawer. No request: roles come from sign-in; the chosen role's labels come from GET /cms/config?role=… . Replaces Teacher §02-5
### Requests


#### GET /api/v1/cms/config?role=student&locale=en Labels, theme, quick access, drawer, terms and school settings Request header If-None-Match: "cms-v42" Response

SPT

200 {"cmsVersion": 42, "direction": "ltr", "academicConfig": {"academicYear": "2026-2027", "activeTermId": "term-1", "terms": [{"termId": "term-1", "label": "1st term", "reportCardReleaseAt": "2026-12-11", "isLocked": false}]}, "settings": {"rankVisibleToStudents": false}, "theme": {"accent": "#0f9d8f"}, "quickAccess": {"columns": 4, "rowsPerPage": 2, "items": [{"key": "materials", "icon": "book", "label": "Class materials", "sortOrder": 1, "isEnabled": true}]}, "sidebar": [ … ]}

Errors 304 unchanged · 400 role/locale App Cached in MMKV; reloaded when the language changes on the device.

Teacher §02 · switch workspace

Student · Home

Parent §01

Teacher §02


## #04 Home
Student · Parent · Teacher Student: now / next period, term average, homework due, cards (new materials, agenda, attendance, positive note).
Parent: child card with Switch, KPIs, "For {child}" list, recent activity and fees banner. Teacher: KPIs, today's classes, needs attention. Quick access is paged (4 × 2 per page) from the CMS. Page 2 and the scrolled part are the same screen. Counters come from /badges . Replaces Student Home 1/2 + 2/2; Parent §01, §02, §03; Teacher §02 (home, quick access page 2, today's classes)

### Requests

#### GET /api/v1/cms/config?role=student&locale=en — Labels, theme, quick access, drawer, terms and school settings · detailed on screen 03


#### GET /api/v1/badges?studentId=stu-1041 CHANGED Counters for the drawer and quick-access tiles Response

SPT

200 S {"agenda": 1, "notifications": 2, "messages": 4} · P {"notifications": 3, "messages": 2, "agendaUnsigned": 2, "missingHomework": 1, "newMaterials": 3, "pendingSlips": 1, "unackedReportCards": 1, "unackedConductNotes": 2} · T {"notifications": 2, "messages": 2, "reportCardsPending": 3, "agendaUnsigned": 7, "lessonLogMissing": 1, "toGrade": 28}

Errors 403 studentId not yours / not linked Rule One endpoint for every role; home responses no longer carry badges. App Query key ['badges', studentId]; invalidated on push, BadgesChanged (SignalR) and after reading. No polling.


#### GET /api/v1/students/{studentId}/home CHANGED

SP

Home for one student (shape by role)

Response

200 S {"student": {"id": "stu-1041", "fullName": "Omar Haddad", "class": "EB9 B"}, "termAverage": 15.6, "homeworkDue": 2, "nextExam": {"subject": "French", "date": "2026-11-26", "start": "08:00"}, "cards": [{"type": "newMaterials", "count": 3}, {"type": "agenda", "homeworkToDo": 2, "lastUnsigned": "2026-11-13"}, {"type": "attendance", "rate": 97, "late": 1, "excused": 1}, {"type": "positiveNote", "by": "Mr. Nehme", "text": "…"}]} · P adds {"kpis": {"attendancePct": 97, "termAverage": 15.6}, "forChild": [{"type": "nextExam", …}, {"type": "agendaUnsigned", …}, {"type": "missingHomework", …}], "recentActivity": [{"type": "checkIn", "title": "Checked in · 07:41"}], "feesSummary": {"totalDue": 1770, "nextDueDate": "2026-1130"}}

Errors 403 NOT_LINKED · 404 no active term .NET Stored numbers only (term-average table); one SQL round trip. Rule "Now" and "Rest of today" come from the timetable query; badges from /badges.


#### GET /api/v1/teachers/me/home?date=2026-11-16

T

Teacher home: KPIs, today's classes, needs attention

Response

200 {"termLabel": "1st term", "kpis": {"classesToday": 3, "totalStudents": 78, "toGrade": 28, "newMessages": 2}, "todaysClasses": [{"classId": "cls-eb9b", "subject": "Mathematics", "group": "EB9 B", "period": "P2", "time": "08:40", "room": "204", "attendanceSubmitted": false}], "needsAttention": [{"type": "lessonLogMissing", "title": "Lesson log missing · EB9 B P2", "classId": "clseb9b"}]}

Errors 403 not a teacher · 404 no active term

Student · Notifications

Parent §25

Teacher §02 · notifications


## #05 Notifications
Student · Parent · Teacher One feed. Parents see all children; tapping an item for another child switches child first ("Now viewing Maya"). Replaces Student Notifications; Parent §25; Teacher §02-6
### Requests


#### GET /api/v1/notifications?page=1&pageSize=20 Notification centre Response

SPT

200 {"unread": 2, "items": [{"id": "ntf-1", "type": "grade", "title": "New grade posted", "text": "Mathematics · Quiz — Radicals · 18/20", "studentId": "stu-1041", "studentFirstName": "Omar", "target": {"screen": "Grades"}, "read": false, "at": "2026-11-16T07:00:00Z"}], "hasMore": false}

Postgres One row per recipient, written when the push is sent. Index (user_id, created_at desc).


#### POST /api/v1/notifications/{id}/read Mark one as read Response

SPT

204 No Content

App P: if studentId is not the active child, switch child ("Now viewing Maya") before opening target.


#### POST /api/v1/notifications/read-all Mark all as read Response
204 No Content
App Invalidate notifications and badges.

SPT

Student · Timetable

Parent §20

Teacher §12


## #06 Timetable
Student · Parent · Teacher One week per request; Mon–Fri chips filter on the phone. Teachers see the class per period instead of the teacher. Replaces Student Timetable Monday + Tuesday; Parent §20; Teacher §12
### Requests


#### GET /api/v1/timetable?studentId=stu-1041&weekOf=2026-11-16 One week of periods (pattern + one-off changes) Response

CHANGED SPT

200 {"weekOf": "2026-11-16", "dayStart": "07:50", "dayEnd": "14:20", "days": [{"date": "2026-11-16", "periods": [{"type": "period", "period": 2, "start": "08:40", "end": "09:30", "subject": "Mathematics", "code": "M", "teacher": "Ms. Khoury", "room": "204"}, {"type": "break", "label": "Break", "start": "10:20", "end": "10:40"}, {"type": "period", "period": 4, "subject": "Life & Earth Sciences", "online": true, "joinUrl": "https://meet.alarz.edu.lb/eb9b-bio"}]}]}

Errors 400 weekOf is not a Monday · 403 NOT_LINKED Rule Teachers omit studentId and get className instead of teacher per period. Postgres timetable_slots (weekly pattern per term) merged with timetable_changes. App Whole week cached 1 h; day chips filter on the phone; "Now" computed in Asia/Beirut.

Student · Calendar

Parent §29

Teacher §16


## #07 Calendar
Student · Parent · Teacher Month grid and upcoming list from one request per month. Parents also see booked meetings and fee due dates; teachers see staff events, invigilation and their meeting bookings. Replaces Student Calendar; Parent §29; Teacher §16
### Requests


#### GET /api/v1/calendar?studentId=stu-1041&from=2026-11-01&to=2026-11-3

0 CHANGED

SPT

One list: deadlines, exams, events, meetings, holidays, fee dues

Response

200 {"items": [{"date": "2026-11-18", "type": "deadline", "title": "Maths — Thales worksheet due", "homeworkId": "hw-412"}, {"date": "2026-11-18", "type": "meetingBooked", "title": "Ms. Khoury · 15:20", "bookingId": "bkg-401", "studentFirstName": "Omar"}, {"date": "2026-11-22", "type": "holiday", "title": "Independence Day"}, {"date": "2026-11-30", "type": "feeDue", "title": "School bus — 1st term"}]}

Errors 400 bad range · 403 NOT_LINKED Rule P without studentId = all children. T gets staff events, invigilation and own meeting bookings. App One request per month; tapping a day filters on the phone.

Student · Messages

Parent §23

Teacher §15


## #08 Messages
Student · Parent · Teacher Conversations plus "start a conversation" list. Student: teachers of the class. Parent: teachers of the active child. Teacher: students and parents of their classes. Decided: teachers only in v1, no office channels. Replaces Student Messages; Parent §23; Teacher §15 (conversations)

### Requests


#### GET /api/v1/conversations?studentId=stu-1041 Conversations and people you can start one with Response

CHANGED

SPT

200 {"items": [{"conversationId": "cnv-88", "with": {"userId": "u-101", "name": "Ms. Khoury", "role": "teacher", "detail": "Mathematics"}, "about": {"studentId": "stu-1041", "name": "Omar Haddad"}, "last": {"text": "By Monday. Keep it up!", "at": "2026-11-16T07:12:00Z", "isMine": false}, "unread": 1}], "canStart": [{"userId": "u-itani", "name": "Mr. Itani", "subject": "Arabic"}], "total": 3}

Decided Teachers only in v1: no Administration / Finance Office channels. Rule P: filtered to the active child. T: their threads with students and parents.


#### POST /api/v1/conversations

SPT

Start a conversation

Body

{"withUserId": "u-itani", "studentId": "stu-1041", "text": "Bonjour Mr. Itani"}

Response

201 {"conversationId": "cnv-93"}

Errors 403 not a teacher of the class / not linked Rule S → teacher of own class. P → teacher of the child (studentId required). T → student of their class or a linked parent (studentId required). Returns the existing thread if there is one.

Student · Chat

Parent §24

Teacher §15 · send message


## #09 Chat
Student · Parent · Teacher Live with SignalR ( /hubs/chat ) while open; older messages load with the before cursor. Replaces Student Chat; Parent §24; Teacher §15 send message
### Requests


#### GET /api/v1/conversations/{id}/messages?before=&limit=50 Messages (live with SignalR while open) Response

member

200 {"items": [{"id": "msg-1", "from": {"userId": "u-101", "name": "Ms. Khoury"}, "isMine": false, "text": "Great work on the radicals quiz, 18/20!", "at": "2026-1116T07:10:00Z"}], "nextBefore": null}

Errors 403 not a participant .NET Opening sets last_read_at and emits ConversationRead on /hubs/chat (one group per conversation).


#### POST /api/v1/conversations/{id}/messages Send a message Request header Idempotency-Key: <uuid> Body
{"text": "Merci Miss! When are corrections due?"}
Response 201 {"id": "msg-3", "at": "2026-11-16T07:20:00Z"}
Errors 400 empty / > 2000 chars · 403 · 429 > 30 per minute .NET Store, broadcast ReceiveMessage, push to members who are offline.

member

Student · School news

Parent §26

Teacher §15 · announcements


## #10 School news
Student · Parent · Teacher School and class announcements. Teachers get a "New announcement" button and a "Sent by me" tab ( mine=true ) with scheduled posts. Replaces Student School news; Parent §26; Teacher §15 announcements tab + Announce tile
### Requests


#### GET /api/v1/announcements?studentId=stu-1041&page=1&pageSize=20
CHANGED School and class announcements (School news) Response

SPT

200 {"items": [{"id": "ann-31", "by": {"name": "Ms. Khoury", "detail": "Maths EB9 B"}, "scope": "class", "tag": null, "badge": null, "isHighlighted": false, "title": "Radicals quiz results are in", "body": "Class average 14.3/20. Corrections due Monday.", "attachments": [], "cta": null, "status": "published", "at": "2026-1116T07:00:00Z"}], "total": 14}

Rule S: school + own class. P: union over all children. T: school + their classes; mine=true lists their own posts incl. scheduled. Postgres Index announcements (class_id, published_at desc).

Teacher §15 · new announcement


## #11 New announcement
Teacher Audience = the teacher's classes, students and / or parents. Publish now or schedule. Attachments go through POST /files first. Replaces Teacher §15 new announcement

### Requests


#### POST /api/v1/files

any

Upload one file; returns an id used by other requests

Body

multipart/form-data: file=<binary>, purpose=submission | material | signature | excuse | announcement | examPaper | answerKey

Response

201 {"fileId": "fil-p1", "contentType": "image/jpeg", "sizeKb": 812}

Errors 413 > 10 MB (video 200 MB) · 415 type not allowed (jpg, png, pdf, mp4) Decided One upload pipeline for every feature. PowerPoint is refused: slides are uploaded as PDF. App Compress photos to about 2 MB first. .NET Unreferenced files are deleted after 24 h.


#### POST /api/v1/announcements CHANGED

T

Publish now or schedule an announcement

Body

{"title": "Radicals quiz results are in", "body": "Bravo EB9 B — class average 14.3/20.", "audience": {"classIds": ["cls-eb9b"], "includeStudents": true, "includeParents": true}, "attachmentFileIds": ["fil-77"], "scheduledAt": null}

Response 201 {"id": "ann-101", "status": "published", "recipientCount": 34, "publishedAt": "2026-11-16T07:45:00Z"}

Errors 400 missing fields / bad schedule · 403 audience not assigned Rule Attachments are uploaded first with POST /files (PDF, JPG, PNG). .NET Scheduled posts are published by a background job.

Student · Homework

Parent §17


## #12 Homework
Student · Parent Chips: To do · Missing · Submitted · Marked, filtered on the phone. Parents read only. Replaces Student Homework; Parent §17

### Requests


#### GET /api/v1/students/{studentId}/homework?termId= CHANGED

SP

Homework with status for one student

Response

200 {"counts": {"todo": 2, "missing": 1, "submitted": 0, "marked": 3}, "items": [{"homeworkId": "hw-377", "title": "Map exercise — Lebanon's regions", "subject": "History & Geography", "teacher": "Ms. Salameh", "teacherUserId": "u-sal", "dueAt": "2026-11-10T05:40:00Z", "status": "missing", "reminderSentAt": "202611-11T15:00:00Z"}, {"homeworkId": "hw-398", "title": "Exercises p.84 — Radicals", "status": "marked", "submittedAt": "2026-11-12T05:10:00Z", "late": false, "score": 9, "maxScore": 10, "feedback": "Very clean work."}]}

.NET Status calculated in one SQL CASE: none + past due → missing; none → todo; submitted; marked. App Load the term once; the chips filter on the phone.

Student · Homework sheet

Parent §18


## #13 Homework sheet
Student · Parent Student: attach a photo or PDF and hand in once. If the teacher returns it for redo, the status goes back to To do. Parent: read only, with "Message teacher". Replaces Student Homework sheet; Parent §18

### Requests


#### GET /api/v1/homework/{homeworkId}?studentId= CHANGED One homework (student view, or teacher review summary) Response

SPT

200 S/P {"id": "hw-377", "title": "Map exercise — Lebanon's regions", "teacher": "Ms. Salameh", "dueAt": "2026-11-10T05:40:00Z", "status": "missing", "reminderSentAt": "…", "instructions": "On the blank map, label…", "submission": null, "mark": null, "feedback": null, "redo": null} · T {"id": "hw-398", "totalStudents": 28, "submittedCount": 22, "lateCount": 2, "notSubmittedCount": 4, "markedCount": 4, "students": [{"studentId": "stu-302", "fullName": "Karim Mansour", "submissionId": "sub-1", "status": "submitted", "late": false, "mark": null}]}

Errors 403 not this class / not linked · 404 deleted Rule Opened from Homework, Home, Agenda and push.


#### POST /api/v1/files — Upload one file; returns an id used by other requests · detailed on screen 11


#### POST /api/v1/homework/{homeworkId}/submissions

S

Hand in work (photo or PDF)

Request header Idempotency-Key: <uuid per hand-in>

Body

{"fileIds": ["fil-p1"]}

Response

201 {"submissionId": "sub-5521", "status": "submitted", "late": false, "submittedAt": "2026-1117T15:02:00Z"}

Errors 400 no file / not your file · 409 ALREADY_SUBMITTED · 413 Decided One hand-in; no replacing. If the wrong file was sent the teacher uses Return for redo. Postgres UNIQUE (homework_id, student_id) WHERE archived_at IS NULL. .NET late = server UTC now > due_at; the teacher is pushed when late.


#### GET /api/v1/files/{fileId} Short-lived pre-signed link to a file Response

FileAccess

200 {"url": "https://files.alarz.edu.lb/fil-9a0?sig=…&exp=600", "expiresAt": "2026-11-16T07:10:00Z", "contentType": "image/jpeg", "name": "board-thales.jpg", "sizeBytes": 412000, "captionsUrl": null}

Errors 403 may not see this file · 404 deleted Decided Files never pass through the API. Links last 10 min (video 2 h); the app asks again when one expires. .NET Access is checked through the owning record: material → class; submission → student, parents, class teachers; signature → student, parents, class teachers.

Student · My grades

Parent §10


## #14 Grades
Student · Parent Coefficient-weighted general average, mention, rank (hidden for students when the setting is off), trend and subject list. Replaces Student My grades; Parent §10
### Requests


#### GET /api/v1/students/{studentId}/grades?termId= General average, mention, rank and subject averages Response

SPT

200 {"generalAverage": 15.6, "mention": "Very good", "rank": 4, "classSize": 28, "deltaFromLastTerm": 0.9, "trend": [{"term": "EB8 T3", "average": 14.7}], "subjects": [{"subjectId": "sub-math", "name": "Mathematics", "code": "M", "teacher": "Ms. Khoury", "average": 17.9, "mention": "Excellent", "marks": 3, "coefficient": 4}, {"subjectId": "sub-pe", "name": "Physical Education", "average": 16.0, "coefficient": 0}]}

Errors 403 NOT_LINKED Decided General average is coefficient-weighted; PE coefficient 0. Rank and classSize are left out for students when the CMS setting is off. Postgres Read from subject_term_averages / term_averages written on publish; rank via RANK() OVER (PARTITION BY class_id, term_id ORDER BY average DESC).

Student · Subject sheet

Parent §11


## #15 Subject marks
Student · Parent Published assessments of one subject with weight and mark out of 20. Replaces Student Subject sheet; Parent §11

### Requests


#### GET /api/v1/students/{studentId}/grades/{subjectId}?termId= Published assessments of one subject Response

SPT

200 {"subject": "Mathematics", "teacher": "Ms. Khoury", "average": 17.9, "mention": "Excellent", "assessments": [{"assessmentId": "asm-88", "name": "Quiz — Radicals & real numbers", "type": "quiz", "weightPct": 15, "date": "2026-11-05", "score": 18, "max": 20, "outOf20": 18}]}

Errors 404 subject not taught to this class Rule Published only; drafts never reach students or parents.

Student · Report cards

Parent §14


## #16 Report cards
Student · Parent Current term shown locked until its release date; released cards listed by term. Decided: no preview in v1. Replaces Student Report cards; Parent §14

### Requests


#### GET /api/v1/students/{studentId}/report-cards

SP

Report cards: the locked current term and released ones

Response

200 {"current": {"termId": "term-1", "term": "1st term 2026–2027", "locked": true, "releaseOn": "2026-1211"}, "items": [{"reportCardId": "rc-1041-eb8-t3", "term": "3rd term", "year": "2025–2026", "class": "EB8 B", "average": 14.7, "mention": "Very good", "rank": 6, "classSize": 27, "conduct": "Very good", "acknowledged": false}]}

Decided No preview in v1: a report card opens only after its release date. Rule acknowledged only for parents; rank left out for students when the setting is off.

Student · Report card

Parent §15


## #17 Report card
Student · Parent The released snapshot with the PDF button at the end of the same screen. Parents get Acknowledge. Replaces Student Report card + Report card end; Parent §15

### Requests


#### GET /api/v1/report-cards/{reportCardId} CHANGED

SPT

One report card (released snapshot, or the teacher's working bulletin) Response

200 {"id": "rc-1041-eb8-t3", "school": {"name": "Al-Arz School", "nameAr": "‫}"مدرسة الأرز‬, "student": {"fullName": "Omar Haddad", "studentNo": "ARZ-S-1041"}, "term": "3rd term", "class": "EB8 B", "version": 1, "subjects": [{"name": "Mathematics", "teacher": "Ms. Khoury", "mark": 16.0, "classAverage": 13.6, "comment": "Great progress in geometry."}], "generalAverage": 14.7, "rank": 6, "classSize": 27, "mention": "Very good", "attendance": "38 of 39 days · 1 excused", "conduct": "Very good", "effort": "Very good", "homeroom": {"name": "Mr. Karim Aoun", "comment": "…"}, "coordinator": "Mrs. Nada Frem", "acknowledged": false}

Errors 403 NOT_LINKED · 403 REPORT_CARD_LOCKED (students and parents, before release) Postgres Frozen as jsonb in report_cards.snapshot on release; a correction issues version 2. Rule T gets status, isHomeroom, subjects[].counted, subjectComment, homeroomComment.


#### GET /api/v1/report-cards/{reportCardId}/pdf CHANGED

SPT

Pre-signed link to the PDF (official, or draft for teachers) Response

200 {"url": "https://files…/rc-1041-eb8-t3_v1_norank.pdf?sig=…&exp=600", "expiresAt": "…", "name": "ARZS-1041 EB8 T3.pdf", "sizeBytes": 184000}

Errors 403 REPORT_CARD_LOCKED · 503 rendering timed out (retry) .NET QuestPDF with the Arabic font; two files per version: rank (parents, teachers) and norank (students when the setting is off). Rule Teachers get a DRAFT-watermarked PDF until approval (replaces teacher preview-pdf).


## #18 Acknowledge report card
Parent Typed name and "I have read" check box. Replaces Parent §16

### Requests


#### POST /api/v1/report-cards/{reportCardId}/acknowledge

P

Parent signs that they read the report card

Body

{"signerName": "Fadi Haddad", "confirmedRead": true}

Response

200 {"acknowledged": true, "acknowledgedBy": "Fadi Haddad", "acknowledgedAt": "2026-11-16T17:50:00Z"}

Errors 400 blank name / not confirmed · 409 already acknowledged · 422 not released

Parent §16

Student · Exam timetable

Parent §19

Teacher §10


## #19 Exam timetable
Student · Parent · Teacher Student / Parent: countdown, seat, syllabus, rules, completed exams, official exams. Teacher: classes per exam, "You invigilate" and a My invigilation tab. Add to calendar and Remind me are local. Replaces Student Exam timetable; Parent §19; Teacher §10 + Exam dates tile

### Requests


#### GET /api/v1/exam-timetable?studentId=stu-1041&termId= Exam timetable for a term Response

CHANGED

SPT

200 S/P {"session": "1st term exams", "from": "2026-11-26", "to": "2026-12-04", "nextExam": {"subject": "French", "date": "2026-11-26"}, "items": [{"id": "ex-freb9", "subject": "French", "date": "2026-11-26", "start": "08:00", "end": "10:00", "room": "Hall A", "seat": "B-14", "syllabus": "Compréhension de texte…"}], "completed": [{"name": "Mathematics — Test 1", "result": "35/40", "outOf20": 17.5}], "rules": [{"title": "Arrive by 07:40"}], "official": [{"name": "Official Brevet exams (MEHE)", "month": "2027-06"}]} · T {"items": [{"id": "ex-fr", "subject": "French", "date": "2026-11-26", "classes": ["EB9 A", "EB9 B"], "room": "Hall A", "isInvigilator": true}]}

App Add to calendar (react-native-calendar-events) and Remind me are local: no request.

Student · Conduct

Parent §21


## #20 Conduct notes
Student · Parent Term conduct grade, counts and notes. Parents acknowledge concerns, warnings and detentions. Replaces Student Conduct; Parent §21

### Requests


#### GET /api/v1/students/{studentId}/conduct-notes?termId=

SP

Conduct grade and notes

Response

200 {"term": "1st term 2026–2027", "grade": "Very good", "gradeBy": "Ms. Khoury (homeroom)", "summary": {"positive": 2, "concern": 2, "warning": 0}, "items": [{"id": "cn-802", "type": "concern", "category": "Homework", "text": "Map exercise not handed in.", "by": {"name": "Ms. Salameh", "role": "teacher"}, "date": "2026-11-11", "parentNotified": true, "acknowledged": false, "replySent": false}]}

Rule Types: positive, concern, warning, detention (detentions count as warnings). acknowledged/replySent for parents only. App Chips filter on the phone; the summary covers the whole term.


#### POST /api/v1/conduct-notes/{id}/acknowledge

P

Acknowledge a concern, warning or detention

Response

204 No Content

Errors 400 positive notes need no acknowledgement


## #21 Reply to a conduct note
Parent Posts into the conversation with the teacher who wrote the note and acknowledges it. Replaces Parent §22

### Requests


#### POST /api/v1/conduct-notes/{id}/reply

P

Reply to the teacher who wrote the note

Body

{"text": "Thank you for letting us know. Omar will bring it tomorrow."}

Response

201 {"conversationId": "cnv-77", "messageId": "msg-9421", "acknowledged": true}

Errors 400 empty / > 1000 · 409 positive or archived note Rule Posts into the conversation with the author about this child and acknowledges the note. Only offered when the author is a teacher.

Parent §22

Student · Agenda

Parent §05


## #22 Agenda
Student · Parent Week strip and the selected day: lessons, homework given and due, notes, remarks, signature. Students see who signed but not the parent's note. Parents sign one day or several. Replaces Student Agenda + Agenda signed day; Parent §05
### Requests


#### GET /api/v1/students/{studentId}/agenda?weekOf=2026-11-16 CHANGED

SP

The student's agenda week with signatures

Response

200 {"unsignedDates": ["2026-11-13"], "days": [{"date": "2026-11-10", "status": "signed", "periods": [{"period": 3, "subject": "Mathematics", "teacher": "Ms. Khoury", "topic": "Ch.3 Radicals", "lessonId": "les-71", "materials": 1}], "homeworkGiven": [{"homeworkId": "hw-371", "title": "Exercises p.84", "due": "2026-11-12", "status": "submitted"}], "homeworkDue": [], "notes": ["Bring the geometry set on Thursday"], "remarks": [{"by": "Ms. Salameh", "type": "concern", "text": "Map exercise not handed in."}], "signature": {"signer": "Fadi Haddad", "signedAt": "2026-11-10T17:50:00Z", "imageFileId": "fil-sig-331", "note": "Omar will hand in the map tomorrow."}}]}

Decided signature.note is left out for students. .NET Assembled from lessons, homework, agenda notes, conduct notes and signatures; one query per source, grouped by date. App Prefetch the previous week; a lesson with materials opens Class materials at that lesson.

Parent §06


## #23 Sign the agenda
Parent Signature pad, typed name, optional note to the teacher. The signature PNG is uploaded with POST /files . Replaces Parent §06
Requests POST /api/v1/files — Upload one file; returns an id used by other requests · detailed on screen 11


#### POST /api/v1/students/{studentId}/agenda/signatures CHANGED

P

Sign one or several agenda days

Request header Idempotency-Key: <uuid>

Body

{"dates": ["2026-11-13", "2026-11-16"], "signatureFileId": "fil-sig-401", "signerName": "Fadi Haddad", "noteToTeacher": "Omar finished all exercises.", "confirmedRead": true}

Response

200 {"signedDates": ["2026-11-13", "2026-11-16"], "signedAt": "…", "remainingUnsignedCount": 0}

Errors 400 · 409 already signed · 422 future date / no entries Decided The signature PNG is uploaded with POST /files (purpose signature), not sent as base64.


## #24 View signature
Parent Shows the signature image, signer, time and note. Replaces Parent §07
Requests GET /api/v1/files/{fileId} — Short-lived pre-signed link to a file · detailed on screen 13
Parent §07

Student · Attendance

Parent §08


## #25 Attendance
Student · Parent Term rate, counts and recent days. Parents also see pending late / absence alerts. Replaces Student Attendance; Parent §08

### Requests


#### GET /api/v1/students/{studentId}/attendance?termId= Term rate, counts, pending alerts and recent days Response

SPT

200 {"daysAttended": 32, "schoolDays": 33, "rate": 97, "late": 1, "absent": 0, "excused": 1, "pendingAlerts": [{"attendanceRecordId": "att-8841", "date": "2026-11-12", "status": "late", "period": 1, "subject": "Arabic", "minutesLate": 12, "excuseStatus": "pending"}], "days": [{"date": "2026-11-16", "status": "present"}, {"date": "2026-11-12", "status": "late", "note": "arrived 08:05"}]}

Rule pendingAlerts for parents only. Statuses: present, late, absent, excused. Postgres From attendance_records per period: absent = absent every period; late = late in period 1; excused = accepted by the office.


## #26 Excuse a late arrival or absence
Parent Reason chips, optional note and doctor's note. Replaces Parent §09
Requests POST /api/v1/files — Upload one file; returns an id used by other requests · detailed on screen 11


#### POST /api/v1/attendance-records/{id}/excuse CHANGED

P

Explain a late arrival or absence

Body

{"reasonCode": "trafficTransportDelay", "note": "Heavy traffic near Jounieh.", "fileId": "fil-note"}

Response 200 {"attendanceRecordId": "att-8841", "excuseStatus": "submitted"}

Errors 400 nothing given / note > 500 · 409 EXCUSE_ALREADY_REVIEWED Rule Preset chips send reasonCode alone; a doctor's note is uploaded first with POST /files (purpose excuse).

Parent §09

Student · Class materials

Parent §12

Teacher §13


## #27 Class materials
Student · Parent · Teacher Tabs: Lessons · Revision · Textbooks (the separate student Revision and Textbooks pages became tabs). Student / Parent: missed-lesson card, Save offline. Teacher: Post, hide, move, rename, delete, Seen by. Replaces Student Materials, Revision, Textbooks; Parent §12; Teacher §13
### Requests


#### GET /api/v1/students/{studentId}/materials?view=lessons&subjectId=&b

efore= CHANGED

SP

Materials: by lesson, revision or textbooks

Response

200 {"missed": [{"date": "2026-11-06", "reason": "excused", "lessons": ["Mathematics · Ch.3 Radicals"]}], "availableSubjects": [{"subjectId": "sub-math", "name": "Mathematics"}], "groups": [{"lessonId": "les-88", "date": "2026-11-16", "period": 2, "subject": "Mathematics", "teacher": "Ms. Khoury", "lesson": "Ch.4 Thales' theorem — converse", "absent": false, "items": [{"materialId": "mat-501", "fileId": "fil-9a0", "title": "Board — converse of Thales", "kind": "boardPhoto", "category": "lesson", "contentType": "image/jpeg", "sizeBytes": 412000, "isNew": true}, {"materialId": "mat-520", "title": "CRDP interactive map", "kind": "link", "url": "https://www.crdp.org/maps", "isNew": false}]}], "nextBefore": "2026-11-12"}

Rule view = lessons | revision | textbooks; 20 lessons per page. isNew is per viewer (a parent's views are separate). App "Saved offline" is phone state (MMKV index of fileId → path).


#### GET /api/v1/classes/{classId}/materials

T

All materials of a class (three sections)

Response

200 {"items": [{"id": "mat-101", "title": "Thales exercises", "kind": "pdf", "section": "lesson", "lessonId": "les-88", "date": "2026-11-16", "period": 2, "fileId": "fil-ex", "hidden": false, "seenCount": 12, "totalStudents": 28}]}

App Tabs filter on the phone.

Student · Board photo

Student · PDF reader

Parent §13


## #28 Material viewer
Student · Parent · Teacher One viewer with four renderers: photo, PDF, slides (as PDF) and video. "Next attachment" moves through the lesson. Opening records a view for students and parents; teacher previews are not counted. Replaces Student Board photo, PDF reader, Video lesson, Slides; Parent §13; Teacher material preview
### Requests

#### GET /api/v1/files/{fileId} — Short-lived pre-signed link to a file · detailed on screen 13


#### POST /api/v1/materials/{materialId}/views

SP

Record that the caller opened a material

Response

204 No Content

Postgres INSERT … ON CONFLICT (material_id, user_id) DO NOTHING. App Fire and forget: on open (video: on play; link: on tap; offline copy: when back online). Teacher previews are not recorded.


## #29 Library
Student Digital books only in v1; they open in the Material viewer. Replaces Student Library

### Requests


#### GET /api/v1/students/{studentId}/library

S

Digital shelf

Response

200 {"digital": [{"bookId": "bk-3", "title": "Mathematics EB9", "author": "CRDP · official textbook", "fileId": "fil-bk-3"}, {"bookId": "bk-7", "title": "Le Petit Prince", "author": "Antoine de Saint-Exupéry", "fileId": "fil-bk-7"}]}

Decided Digital books only in v1: no Borrowed tab, no Renew.

Student · Library

Student · Fees

Parent §32


## #30 Fees
Student · Parent Balance, unpaid and paid items in USD. Students read only ("managed by a parent account"). Replaces Student Fees; Parent §32

### Requests


#### GET /api/v1/students/{studentId}/fees

SP

Balance, unpaid and paid items (USD)

Response

200 {"currency": "USD", "outstanding": 1770, "outstandingCount": 2, "nextDue": "2026-11-30", "items": [{"feeId": "fee-0", "category": "tuition", "title": "Tuition — 2nd instalment", "detail": "2026–2027", "amount": 1450, "dueDate": "2026-12-15", "status": "unpaid"}, {"feeId": "fee-2", "title": "Tuition — 1st instalment", "amount": 1450, "status": "paid", "paidOn": "2026-10-05", "receiptId": "rcpt-1074", "method": "card"}], "savedCards": [{"savedCardId": "card-4242", "brand": "visa", "last4": "4242", "isDefault": true}]}

Errors 403 NOT_LINKED Rule Read only for students; savedCards for parents only.

Parent §33


## #31 Checkout
Parent Card only in the app. A new card is tokenised by the gateway SDK and saved with POST /me/cards . Replaces Parent §33

### Requests


#### POST /api/v1/me/cards NEW

P

Save a card tokenised by the payment gateway SDK

Body

{"gatewayToken": "tok_…"}

Response

201 {"savedCardId": "card-5511", "brand": "mastercard", "last4": "5511"}

Rule Card number and CVC never reach the API.


#### POST /api/v1/students/{studentId}/payments CHANGED

P

Pay selected fee items by card

Request header Idempotency-Key: <uuid>

Body

{"feeIds": ["fee-0", "fee-1"], "savedCardId": "card-4242"}

Response

201 {"receiptId": "rcpt-1112", "referenceCode": "ARZ-FO-1112", "amount": 1770, "status": "paid", "paidAt": "…", "receiptEmailSentTo": "haddad.family@gmail.com"}

Errors 402 declined / 3DS failed · 409 already paid Decided Card only in the app. Bank transfer, OMT, Whish Money and cash are recorded by the Finance Office in the CMS. .NET Total recalculated on the server from feeIds.


## #32 Payment history and receipt
Student · Parent Receipt PDF as a short-lived link, also for payments recorded by the Finance Office. Replaces Parent §34

### Requests


#### GET /api/v1/payments/{receiptId}/receipt CHANGED

SP

Receipt PDF as a link

Response

200 {"url": "https://files…/AlArz_Receipt_ARZ-FO-1074.pdf?sig=…", "expiresAt": "…", "name": "AlArz_Receipt_ARZ-FO-1074.pdf"}

Rule Also for payments the Finance Office recorded.

Parent §34

Student · Profile

Parent §37


## #33 Profile
Student · Parent · Teacher Student: own school profile. Parent: My profile and the children list. Teacher: profile card in Settings. Replaces Student Profile; Parent §37; Teacher §02-7

### Requests


#### GET /api/v1/me/profile

SPT

The signed-in user's identity Response

200 {"userId": "u-201", "fullName": "Fadi Haddad", "displayName": "Mr. Fadi Haddad", "email": "haddad.family@gmail.com", "phone": "+9613445908", "roles": ["parent"], "schoolName": "Al-Arz School", "children": [{"studentId": "stu-1041", "fullName": "Omar Haddad", "className": "EB9 B"}]}


#### GET /api/v1/students/{studentId}/profile CHANGED

SP

Student profile (health and pickups for parents)

Response

200 S {"fullName": "Omar Haddad", "studentNo": "ARZ-S-1041", "class": "EB9 B · Brevet class", "homeroom": "Ms. Khoury", "termAverage": 15.6, "attendanceRate": 97, "officialExam": "Brevet · June 2027", "email": "o.haddad@alarz.edu.lb", "phone": "+961 70 204 041", "contacts": [ … ]} · P adds {"health": {"dateOfBirth": "2012-03-14", "bloodType": "O+", "allergies": [], "medicalNotes": "Mild asthma…"}, "emergencyContacts": [ … ], "authorizedPickups": [{"pickupId": "pk-1", "fullName": "Rania Haddad", "relationship": "Mother", "phone": "+9613552781"}], "medicalUpdateRequest": null}

.NET One handler, two response records by role. Cache-Control: no-store.

Student · Edit profile

Parent §38

Teacher §17


## #34 Edit profile
Student · Parent · Teacher Decided: phone only for every role. Name and email are greyed out and managed by the school. Replaces Student Edit profile; Parent §38; Teacher §17 edit profile
### Requests


#### PATCH /api/v1/me/profile Change the phone number (the only editable field) Body

SPT

{"phone": "+961 70 204 041"}

Response

200 {"fullName": "Omar Haddad", "email": "o.haddad@alarz.edu.lb", "phone": "+96170204041"}

Errors 400 invalid phone · 403 FIELD_MANAGED_BY_SCHOOL (name, email) Decided Phone only, every role. Name and email are read-only and managed by the school.

Student · Settings

Parent §41

Teacher §17


## #35 Settings
Student · Parent · Teacher Notification switches by role (server). Language, appearance and Face ID are device-only. Sign out at the end. Replaces Student Settings + Settings scrolled; Parent §41; Teacher §17 + language
### Requests


#### GET /api/v1/me/preferences

SPT

Notification switches Response

200 {"notify": {"push": true, "email": false, "grades": true, "homework": true, "announcements": true, "messages": true}}


#### PATCH /api/v1/me/preferences CHANGED Change a notification switch (merge patch) Body

SPT

{"notify": {"grades": false}}

Response

200 {"notify": {"push": true, "email": false, "grades": false, "homework": true, "announcements": true, "messages": true}}

Errors 400 key not allowed for the role Rule Keys · S: push, email, grades, homework, announcements, messages · P: push, email, attendance, grades, fees, announcements, messages · T: push, email, messages, submissions, announcements. Decided Language, appearance and Face ID stay on the device: no request.


#### POST /api/v1/auth/logout

any

Sign out this device

Body

{"refreshToken": "rt_…"}

Response 204 No Content

Errors 401 already expired: clear the session anyway App Clear tokens, query cache and SignalR connection; language and appearance stay on the device.

Parent §42


## #36 Change password
Student · Parent · Teacher Current, new and confirm; on success every device signs out. Replaces Parent §42; Teacher §17 change password

### Requests


#### POST /api/v1/auth/change-password

any

Change password while signed in

Body

{"currentPassword": "••••", "newPassword": "••••"}

Response

204 No Content

Errors 400 wrong current password · 422 policy · 429 Rule Confirmation field is checked on the phone only. .NET Security stamp changes and all refresh tokens are revoked: the app returns to sign-in.

Teacher §17

Parent §43


## #37 Help & support
Student · Parent · Teacher School contacts and FAQs. Teachers also get Contact support. Replaces Parent §43; Teacher §18

### Requests


#### GET /api/v1/help CHANGED School contacts and FAQs Request header Accept-Language: en Response

SPT

200 {"school": {"name": "Al-Arz School", "location": "Achrafieh, Beirut", "officeHours": "Mon–Fri 07:30– 14:30", "phone": "+9611200450", "email": "info@alarz.edu.lb"}, "faqs": [{"id": "pay-fees", "question": "How do I pay tuition and bus fees?", "answer": "Open Fees & payments…"}], "supportCategories": ["account", "technical", "other"]}

Rule supportCategories for teachers only.

Teacher §18


## #38 Contact support
Teacher Category, subject and text. Replaces Teacher §18 contact support

### Requests


#### POST /api/v1/support-requests

T

Contact support

Body

{"category": "technical", "subject": "Cannot open material", "text": "The PDF preview does not load."}

Response

201 {"id": "sup-101", "status": "open"}

Errors 400 · 429

Teacher §18


## #39 Child switcher
Parent Opened from Home, Fees, Child profile and the drawer. Switching resets child-specific detail screens to their list. Replaces Parent §04

### Requests


#### GET /api/v1/me/children

P

Linked children for the child switcher

Response

200 [{"studentId": "stu-1041", "fullName": "Omar Haddad", "className": "EB9 B", "studentNumber": "ARZ-S-1041", "avatarColor": "#0f9d8f", "attendanceToday": "present", "termAverage": 15.6, "isPrimary": true}, {"studentId": "stu-3188", "fullName": "Maya Haddad", "className": "EB6 A", …}]

App Active child kept in MMKV; switching resets child-specific detail screens to their list.

Parent §04


## #40 Child profile
Parent Health, emergency contacts and authorised pickups. "Ask the nurse to review" sends a request. Replaces Parent §39

### Requests


#### POST /api/v1/students/{studentId}/medical-update-requests

P

Ask the school nurse to review health data

Body

{"requestType": "profileReview"}

Response

201 {"requestId": "med-001", "status": "submitted"}

Errors 409 a request is already open

Parent §39


## #41 Authorise a person
Parent Add or remove a person allowed to pick the child up. Replaces Parent §40

### Requests


#### POST /api/v1/students/{studentId}/authorized-pickups

P

Authorise a person to pick up the child

Body

{"fullName": "Joanna Haddad", "relationship": "Aunt", "phone": "+96170987654"}

Response

201 {"pickupId": "pk-3", "fullName": "Joanna Haddad"}

Errors 400 · 409 duplicate Rule Staff check ID at pickup.


#### DELETE /api/v1/students/{studentId}/authorized-pickups/{pickupId}

P

Remove an authorised person

Response

204 No Content

Errors 404 already removed (refresh the list)

Parent §40


## #42 Permission slips
Parent Pending and answered slips per child. Replaces Parent §30

### Requests


#### GET /api/v1/students/{studentId}/permission-slips

P

Permission slips for a child Response

200 {"pendingCount": 2, "items": [{"slipId": "slip-s1", "title": "EB9 field trip — National Museum of Beirut", "eventWindow": "Wed 9 Dec · 08:30–13:30", "details": "…", "fee": 15, "deadline": "2026-12-04", "status": "pending"}]}

Parent §30


## #43 Sign a permission slip
Parent Sign or decline; a paid slip creates its fee item. Replaces Parent §31

### Requests


#### POST /api/v1/permission-slips/{slipId}/response?studentId=stu-1041

P

Sign or decline a slip

Body

{"decision": "signed", "signerName": "Fadi Haddad", "confirmedConsent": true}

Response

200 {"status": "signed", "signedAt": "…", "createdFee": {"feeId": "fee-trip-s1", "amount": 15, "dueDate": "2026-12-04", "status": "unpaid"}}

Errors 400 · 409 already answered · 422 past deadline Rule Decline sends {"decision": "declined"}. Signing a paid slip creates the fee item in the same transaction.

Parent §31


## #44 Parent–teacher meetings
Parent Meeting event and the child's teachers with their 10-minute slots. Replaces Parent §27

### Requests


#### GET /api/v1/students/{studentId}/meetings

P

Parent–teacher meeting event and slots

Response

200 {"meetingEvent": {"id": "mtg-t1", "title": "Term 1 Parent–Teacher Meetings", "date": "2026-11-18", "start": "15:00", "end": "18:00", "slotMinutes": 10, "location": "Main building", "isBookingOpen": true}, "bookedCount": 1, "totalTeachers": 7, "teachers": [{"teacherId": "u-101", "name": "Ms. Khoury", "subject": "Mathematics", "currentBooking": {"bookingId": "bkg-401", "slotTime": "15:20"}, "slots": [{"time": "15:00", "status": "available"}, {"time": "15:10", "status": "clash"}]}]}

Rule Slot status: available, taken, clash (another booking of this parent, any child), mine.

Parent §27

Parent §28


## #45 Book a slot
Parent Book, move or cancel. Clashes across children are blocked. Replaces Parent §28

### Requests


#### POST /api/v1/meetings/bookings

P

Book or move a 10-minute slot

Body

{"meetingEventId": "mtg-t1", "teacherId": "u-101", "studentId": "stu-1041", "slotTime": "15:00"}

Response

201 {"bookingId": "bkg-401", "slotTime": "15:00", "slotEndTime": "15:10", "wasRescheduled": true, "previousSlotTime": "15:20"}

Errors 409 SLOT_TAKEN_OR_CLASH / booking closed Rule The booking shows on the teacher's calendar as meetingBooked.


#### DELETE /api/v1/meetings/bookings/{bookingId}

P

Cancel a booking

Response

204 No Content

Errors 409 event started


## #46 Document requests
Parent Requests for all children and pickup hours. Replaces Parent §35

### Requests


#### GET /api/v1/document-requests

P

Registrar requests for all children, and the document types Response

200 {"pickupHours": "Mon–Fri 07:30–14:00", "documentTypes": [{"type": "schoolCertificate", "titleEn": "School certificate", "titleAr": "‫"إفادة مدرسية‬, "feePerCopy": 0}, {"type": "transcript", "feePerCopy": 5}], "requests": [{"requestId": "doc-002", "studentName": "Maya Haddad", "type": "schoolCertificate", "language": "ar", "copies": 1, "status": "submitted", "requestedDate": "2026-11-12"}]}

Parent §35


## #47 New document request
Parent Type, language, purpose and copies. Replaces Parent §36

### Requests


#### POST /api/v1/document-requests

P

Request a document

Body

{"studentId": "stu-1041", "type": "embassyLetter", "language": "fr", "purpose": "Visa application — French embassy", "copies": 2}

Response

201 {"requestId": "doc-003", "status": "submitted", "feePerCopy": 0}

Errors 400 type / language / copies 1–10

Parent §36


## #48 My classes
Teacher Today / All / grade filters. Also shows gradebook columns, so the separate Gradebook class list was removed. Replaces Teacher §03 list; §04 select class

### Requests


#### GET /api/v1/teachers/me/classes?filter=today&termId= CHANGED

T

My classes (with gradebook columns)

Response

200 {"termLabel": "1st term 2026-2027", "totalAssigned": 3, "classes": [{"classId": "cls-eb9b", "subjectCode": "M", "subjectName": "Mathematics", "group": "EB9 B", "room": "204", "nextTime": "08:40", "nextPeriod": "P2", "studentsCount": 28, "isHomeroom": true, "publishedAssessments": 3, "classAvg": 13.9, "mention": "Good"}]}

Rule filter = today | all | {gradeCode}. Replaces the separate gradebook class list.

Teacher §03


## #49 Class detail
Teacher Stats and roster with today's attendance. The roster also feeds the note and reminder pickers. Replaces Teacher §03 details

### Requests


#### GET /api/v1/classes/{classId}?date=2026-11-16

T

Class detail and roster

Response

200 {"classId": "cls-eb9b", "subjectName": "Mathematics", "group": "EB9 B", "room": "204", "stats": {"classAvg": 13.9, "attendanceRate": 96, "assignmentsCount": 4}, "students": [{"studentId": "stu-301", "fullName": "Aya Hassan", "rollNumber": 1, "todayAttendance": "present"}]}

Errors 403 CLASS_NOT_ASSIGNED App The roster also feeds New conduct note and the reminder pickers.

Teacher §03 · details


## #50 Roll call
Teacher Present / late / absent per student for one period. Saving was missing from the teacher spec and is added. Replaces Teacher §03 attendance; Attendance tile

### Requests


#### GET /api/v1/classes/{classId}/attendance?date=2026-11-16&period=2

T

Roll call for one period

Response

200 {"alreadySubmitted": false, "entries": [{"studentId": "stu-301", "fullName": "Aya Hassan", "rollNumber": 1, "status": null}]}

Errors 403 CLASS_NOT_ASSIGNED


#### PUT /api/v1/classes/{classId}/attendance?date=2026-11-16&period=2 NEW

T

Save roll call

Body

{"entries": [{"studentId": "stu-301", "status": "present"}, {"studentId": "stu-303", "status": "late", "minutesLate": 6}, {"studentId": "stu-304", "status": "absent"}]}

Response

200 {"saved": 28}

Errors 422 future period · 403 CLASS_NOT_ASSIGNED Rule Added: the teacher spec could load the roll call but not save it. Absent and late raise the parent alert.

Teacher §03 · attendance


## #51 Gradebook
Teacher Assessments and Students tabs from one response. Replaces Teacher §04 assessments + students; §03 assessments

### Requests


#### GET /api/v1/classes/{classId}/gradebook?termId=

T

Class gradebook: assessments and students

Response

200 {"isTermLocked": false, "classAvg": 13.9, "mention": "Good", "publishedCount": 3, "totalCount": 4, "assessments": [{"id": "asm-q4", "title": "Quiz — Radicals", "type": "quiz", "maxScore": 20, "weightPct": 15, "status": "published", "avg": 14.3, "source": "manual"}], "students": [{"studentId": "stu-301", "fullName": "Aya Hassan", "termAvg": 17.1, "mention": "Excellent", "breakdown": [{"assessmentId": "asmq4", "score": 17.5, "maxScore": 20}]}]}

Errors 403 CLASS_NOT_ASSIGNED App Both tabs and the student breakdown sheet use this one response.

Teacher §04 · assessments

Teacher §04 · students


## #52 Student term breakdown
Teacher Built from the gradebook response; no request. Replaces Teacher §04 student term breakdown
Requests No request on this screen.
Teacher §04

Teacher §04 · create

Teacher §04 · edit


## #53 New / edit assessment
Teacher Title, type, max score and weight. Drafts can be deleted. Replaces Teacher §03 new assessment; §04 create, edit / delete

### Requests


#### POST /api/v1/classes/{classId}/assessments

T

New assessment (draft)

Body

{"title": "Quiz — Pythagoras", "type": "quiz", "termId": "term-1", "maxScore": 20, "weightPct": 10}

Response

201 {"id": "asm-new", "status": "draft"}

Errors 409 TERM_LOCKED / duplicate title · 422 total weight > 100%


#### PATCH /api/v1/assessments/{id}

T

Edit assessment fields

Body

{"title": "Quiz 2 — Radicals", "weightPct": 15}

Response

200 {"id": "asm-q4", "title": "Quiz 2 — Radicals", "weightPct": 15}

Errors 422 max below an existing score / weight > 100% · 409 locked


#### DELETE /api/v1/assessments/{id}

T

Delete a draft assessment

Response

204 No Content

Errors 409 published or locked

Teacher §04 · details


## #54 Assessment detail
Teacher Scores, publish / unpublish and CSV export. Replaces Teacher §04 details

### Requests


#### GET /api/v1/assessments/{id}

T

Assessment detail with scores Response

200 {"id": "asm-q4", "title": "Quiz — Radicals", "status": "published", "classAverage": 14.3, "gradedCount": 28, "totalStudents": 28, "scores": [{"studentId": "stu-301", "fullName": "Aya Hassan", "score": 17.5, "isAbsent": false, "feedback": "Very clean steps."}]}


#### POST /api/v1/assessments/{id}/publish

T

Publish or unpublish

Body

{"publish": true}

Response 200 {"status": "published", "publishedAt": "2026-11-16T08:30:00Z", "notificationsQueued": 56}

Errors 422 no scores · 409 report cards locked .NET Triggers the averages job and "Grades posted" pushes.


#### GET /api/v1/assessments/{id}/export?format=csv CHANGED

T

CSV export as a link

Response

200 {"url": "https://files…/EB9B_Quiz_Radicals.csv?sig=…", "expiresAt": "…", "name": "EB9B_Quiz_Radicals.csv"}

Decided Pre-signed link, not streamed bytes.


## #55 Edit a score
Teacher Score, absent and feedback. Replaces Teacher §04 edit student score

### Requests


#### PUT /api/v1/assessments/{id}/scores/{studentId}

T

Save one student's score

Body

{"score": 17.5, "isAbsent": false, "feedback": "Very clean proof on Q3."}

Response

200 {"updatedAssessmentAvg": 14.4, "updatedStudentTermAvg": 17.2, "mention": "Excellent"}

Errors 422 out of range · 409 locked / concurrent edit Rule Empty score = not marked; absent is not 0.

Teacher §04


## #56 Report-card checklist
Teacher Status per student for a class and term. Replaces Teacher §05 list

### Requests


#### GET /api/v1/classes/{classId}/report-cards?termId=

T

Report-card checklist for a class

Response

200 {"isHomeroom": true, "commentsDueAt": "2026-12-04", "releaseAt": "2026-12-11", "summary": {"draft": 2, "commented": 1, "submitted": 2, "approved": 3, "total": 8}, "students": [{"reportCardId": "rc-05", "studentId": "stu-1041", "fullName": "Omar Haddad", "generalAvg": 15.6, "rank": 4, "classSize": 28, "mention": "Very good", "status": "commented"}]}

Errors 403 CLASS_NOT_ASSIGNED

Teacher §05

Teacher §05 · details

Teacher §05 · comments


## #57 Bulletin editor
Teacher Subject comment; homeroom also writes the general comment, conduct and effort, then submits. The draft PDF is watermarked. Replaces Teacher §05 details, comments & approval, preview
### Requests


#### PATCH /api/v1/report-cards/{reportCardId}/comments CHANGED

TH

Save comments (and, for homeroom, conduct and effort)

Body

{"subjectId": "sub-math", "subjectComment": "Good progress this term.", "homeroomComment": "Stay focused in the Brevet year.", "conduct": "Very good", "effort": "Good"}

Response

200 {"id": "rc-05", "status": "commented", "updatedAt": "…"}

Errors 403 homeroom fields from a subject teacher · 409 already submitted / approved Rule conduct and effort were added: no source let the homeroom teacher set them.


#### POST /api/v1/report-cards/{reportCardId}/submit CHANGED

TH

Submit to the coordinator (locks edits)

Response

200 {"status": "submitted", "submittedAt": "…", "coordinatorNotified": true}

Errors 422 blank comment / subject without published marks · 409 already submitted Rule No body: the comments are already saved with PATCH …/comments.


## #58 Homework review
Teacher Homework set for a class with hand-in counts. Replaces Teacher §06 list

### Requests


#### GET /api/v1/classes/{classId}/homework

T

Homework set for a class

Response

200 {"items": [{"id": "hw-412", "title": "Thales' theorem worksheet", "dueDate": "2026-11-18", "maxMark": 10, "submittedCount": 22, "markedCount": 0, "totalStudents": 28}]}

Errors 403 CLASS_NOT_ASSIGNED

Teacher §06


## #59 New homework
Teacher Title, instructions, due date and maximum mark. Replaces Teacher §06 create

### Requests


#### POST /api/v1/homework

T

Set homework

Body

{"classId": "cls-eb9b", "title": "CRDP book p. 88, ex. 3–7", "instructions": "Show all steps.", "dueDate": "2026-11-19", "maxMark": 10}

Response

201 {"id": "hw-430", "status": "open", "submittedCount": 0, "totalStudents": 28}

Errors 400 empty title / bad date · 403 CLASS_NOT_ASSIGNED Rule Also called after Log lesson when "also create homework" is on (due in 3 school days, worked out on the phone).

Teacher §06 · create


## #60 Homework detail
Teacher Per-student status and reminders to students and parents. Replaces Teacher §06 details, individual reminder

### Requests


#### POST /api/v1/homework/{homeworkId}/reminders

T

Remind students who have not handed in, and parents

Body

{"studentIds": ["stu-304"], "notifyStudent": true, "notifyParent": true}

Response

202 {"studentCount": 1, "status": "queued"}

Errors 409 nothing pending / already submitted · 429 limit Rule Omit studentIds = everyone pending. Sets reminderSentAt ("Reminder sent to your parent").

Teacher §06 · details

Teacher §06 · reminder

Teacher §06 · review


## #61 Review a submission
Teacher Mark and return, or Return for redo (decided: added). Replaces Teacher §06 review and return

### Requests


#### GET /api/v1/homework/{homeworkId}/students/{studentId}

T

One student's hand-in for review

Response

200 {"submissionId": "sub-1", "status": "submitted", "late": false, "maxMark": 10, "mark": null, "feedback": null, "files": [{"fileId": "fil-km", "name": "karim_mansour_p84.jpg", "contentType": "image/jpeg"}], "history": []}

App Attachment thumbnail opens the file with GET /files/{fileId}.


#### PUT /api/v1/submissions/{submissionId}/review

T

Mark and return (or update the mark)

Body

{"mark": 8.5, "feedback": "Show all your steps."}

Response

200 {"submissionId": "sub-1", "status": "marked", "mark": 8.5, "returnedAt": "2026-11-16T08:30:00Z"}

Errors 400 mark out of range · 409 no longer available Rule Student and parents are notified.


#### POST /api/v1/submissions/{submissionId}/redo NEW

T

Return for redo (student hands in again) Body

{"reason": "Wrong file — please upload page 84."}

Response 200 {"submissionId": "sub-1", "archivedAt": "2026-11-16T08:31:00Z", "studentStatus": "todo"}

Errors 409 already marked or archived Decided Added so the one-hand-in rule has a way out. Postgres Sets archived_at and redo_reason; kept in history.

Teacher §07

Teacher §07 · signatures


## #62 Class agenda
Teacher Week and day for a class. The homeroom teacher sees parent signatures and can remind. Replaces Teacher §07 list, parent signatures

### Requests


#### GET /api/v1/classes/{classId}/agenda?weekOf=2026-11-16 CHANGED

T

Class agenda week (homeroom sees signatures)

Response

200 {"isHomeroom": true, "days": [{"date": "2026-11-16", "status": "warn", "entries": [{"period": "P2", "subject": "Mathematics", "topic": "Thales' theorem", "status": "notLogged"}], "homework": [{"id": "hw412", "title": "Geometry worksheet", "dueDate": "2026-11-18"}], "notes": ["Bring the geometry set."], "remarks": [], "signatures": {"signedCount": 5, "total": 28, "items": [{"studentId": "stu-1041", "studentName": "Omar Haddad", "signed": true, "signedAt": "…", "note": null, "imageFileId": "fil-sig1"}]}}]}

Errors 403 CLASS_NOT_ASSIGNED Rule Subject teachers see their subject only; signatures for the homeroom teacher.


#### POST /api/v1/classes/{classId}/agenda/reminders

H

Remind parents who have not signed a past day Body

{"date": "2026-11-13", "studentIds": ["stu-304"]}

Response 202 {"queuedCount": 1}

Errors 403 not homeroom · 409 nothing to remind · 429 Rule Omit studentIds = all unsigned. Past days only.


## #63 Add agenda entry
Teacher Calls only the requests for the parts filled in: lesson, homework, note for parents, conduct note. Replaces Teacher §07 create (composite request removed)

### Requests


#### POST /api/v1/classes/{classId}/agenda/notes NEW

T

Add a note for parents to a day

Body

{"date": "2026-11-16", "text": "Bring the geometry set.", "notifyParents": true}

Response

201 {"id": "an-12"}

Rule Replaces the composite POST /agenda/entries: the Add entry sheet calls lesson, homework, note and conduct endpoints only for the parts filled in.

Teacher §07 · create


## #64 Signature detail
Teacher Signature image through the file link. Replaces Teacher §07 signature detail
Requests No request on this screen.
Teacher §07


## #65 Lesson log
Teacher Lessons in a date range, missing ones first. Replaces Teacher §08 list

### Requests


#### GET /api/v1/teachers/me/lesson-log?from=2026-11-09&to=2026-11-16

T

My lessons and which are not logged Response

200 {"missingCount": 1, "items": [{"lessonId": null, "classId": "cls-eb9b", "date": "2026-11-16", "period": 2, "chapter": "Thales' theorem", "covered": null, "status": "notLogged", "reviewed": false, "materialsCount": 0}]}

Teacher §08


## #66 Log lesson
Teacher Chapter and content. "Also create homework" calls POST /homework next. Replaces Teacher §07 log lesson; §08 log lesson; §13 log lesson

### Requests


#### PUT /api/v1/classes/{classId}/lessons/{date}/{period} CHANGED

T

Log a lesson (upsert)

Body

{"chapter": "Ch.4 Thales' theorem", "covered": "Converse and examples"}

Response

200 {"lessonId": "les-88", "status": "logged"}

Errors 400 missing chapter / content · 422 lesson not finished / term locked Rule Body no longer repeats class, date and period; alsoCreateHomework removed — the app calls POST /homework.

Teacher §08 · log lesson


## #67 Post a material
Teacher Lesson, Revision or Textbooks; file or link. Replaces Teacher §08 attach materials; §13 post to class

### Requests


#### POST /api/v1/materials CHANGED

T

Post a material to a lesson, Revision or Textbooks

Body

{"classId": "cls-eb9b", "date": "2026-11-16", "period": 2, "section": "lesson", "kind": "pdf", "category": "lesson", "title": "Thales exercises", "fileId": "fil-ex", "url": null, "notify": true}

Response

201 {"id": "mat-101", "notificationStatus": "queued"}

Errors 400 missing title / file / bad URL · 403 lesson not assigned Decided JSON with a fileId from POST /files (no multipart here).

Teacher §13 · post

Teacher §08 · attach

Teacher §13 · manage


## #68 Manage a material
Teacher Rename, move to Revision, hide / show, delete. Replaces Teacher §13 manage, rename / delete

### Requests


#### PATCH /api/v1/materials/{materialId}

T

Rename, move to Revision, hide / show

Body

{"section": "revision"} · {"hidden": true} · {"title": "Thales revision exercises"}

Response

200 {"id": "mat-101", "section": "revision"}

Errors 403 not owner · 404


#### DELETE /api/v1/materials/{materialId}

T

Delete a material

Response

204 No Content

Rule Students and parents lose access.

Teacher §13 · rename


## #69 Seen by students
Teacher Student views only. Replaces Teacher §13 seen by students

### Requests


#### GET /api/v1/materials/{materialId}/views CHANGED

T

Seen by students

Response

200 {"seenCount": 1, "totalStudents": 28, "students": [{"studentId": "stu-1041", "name": "Omar Haddad", "seen": true, "firstSeenAt": "…"}]}

Rule Only student views count.

Teacher §13


## #70 Conduct notes (teacher)
Teacher Own notes, plus all staff notes for homeroom students. Replaces Teacher §09 list

### Requests


#### GET /api/v1/conduct-notes?classId=cls-eb9b&termId= CHANGED

T

Notes the teacher can see

Response

200 {"summary": {"positive": 4, "concern": 6}, "items": [{"id": "cn-1", "studentId": "stu-306", "studentName": "Rana Saad", "type": "positive", "category": "Participation", "text": "Solved the Thales problem at the board.", "date": "2026-11-16", "by": {"name": "Ms. Khoury", "role": "teacher"}, "parentNotified": false, "acknowledged": false}]}

Rule Own notes, plus every staff note for homeroom students.

Teacher §09


## #71 New conduct note
Teacher Student, type, category, text, notify parent. Replaces Teacher §09 new conduct note

### Requests


#### POST /api/v1/conduct-notes CHANGED

T

Write a conduct note

Body

{"studentId": "stu-305", "type": "concern", "category": "Homework", "text": "Exercises not submitted.", "notifyParent": true}

Response

201 {"id": "cn-101", "notificationStatus": "queued"}

Errors 400 missing text / bad type · 403 student not assigned Rule notifyParent defaults off for positive and on for the other types.

Teacher §09 · new


## #72 My invigilation
Teacher Duties and exam-paper tasks. Replaces Teacher §10 my invigilation

### Requests


#### GET /api/v1/teachers/me/invigilations?termId=

T

My invigilation duties and exam-paper tasks Response

200 {"paperTasks": [{"examSessionItemId": "ex-105", "title": "Maths EB9 exam paper", "dueDate": "2026-11-23", "status": "pending", "reviewer": "Mrs. Nada Frem"}], "duties": [{"dutyId": "d1", "date": "2026-11-26", "start": "08:00", "end": "10:00", "exam": "EB9 French", "room": "Hall A", "coInvigilator": "Ms. Lara Zein", "swap": null}]}

Teacher §10


## #73 Upload exam paper
Teacher Paper and answer key as PDFs. Replaces Teacher §10 upload exam paper

### Requests


#### POST /api/v1/exam-timetable/{itemId}/paper CHANGED

T

Hand in the exam paper and answer key

Body

{"paperFileId": "fil-ppr", "answerKeyFileId": "fil-key"}

Response

201 {"status": "awaitingReview"}

Errors 403 not the author · 409 already submitted Rule Both PDFs are uploaded first with POST /files.

Teacher §10


## #74 Swap request
Teacher Pick a free colleague and give a reason; edit while pending. Replaces Teacher §10 swap request

### Requests


#### GET /api/v1/invigilations/{dutyId}/swap-candidates

T

Colleagues free for this duty Response

200 {"items": [{"teacherId": "t-201", "name": "Mr. Karim Aoun"}]}


#### POST /api/v1/invigilations/{dutyId}/swap-requests

T

Ask a colleague to swap Body

{"replacementTeacherId": "t-201", "reason": "Medical appointment that morning"}

Response 201 {"id": "sw-101", "status": "pending", "colleagueApproval": "pending", "coordinatorApproval": "pending"}

Errors 409 pending request / clash


#### PUT /api/v1/swap-requests/{id}

T

Edit a pending swap request

Body

{"replacementTeacherId": "t-202", "reason": "Appointment rescheduled"}

Response

200 {"id": "sw-101", "status": "pending"}

Errors 409 already decided Rule Both approvals reset to pending.

Teacher §10


## #75 Exams
Teacher Decided: teachers upload exams; the administration sees them in the CMS. Replaces Teacher §11 list

### Requests


#### GET /api/v1/exams?termId=

T

Teacher exams (uploaded for the administration) Response

200 {"items": [{"id": "e1", "className": "EB9 B", "title": "Quiz — Radicals", "type": "mcq", "questionCount": 10, "status": "graded", "date": "2026-11-05"}]}

Teacher §11


## #76 Create exam
Teacher Class, title, type, number of questions, files. Replaces Teacher §11 create

### Requests


#### POST /api/v1/exams

T

Create an exam (draft)

Body

{"classId": "cls-eb9b", "title": "Brevet mock exam", "type": "mcq", "questionCount": 10, "termId": "term-1", "fileIds": ["fil-exam"]}

Response

201 {"id": "e-new", "status": "draft"}

Errors 400 title / type / count · 403 CLASS_NOT_ASSIGNED

Teacher §11 · create


## #77 Exam detail and publish
Teacher Submit to the administration. Replaces Teacher §11 publish

### Requests


#### GET /api/v1/exams/{id}

T

Exam detail Response

200 {"id": "e3", "className": "EB9 B", "title": "1st term exam", "type": "mixed", "questionCount": 20, "status": "draft", "date": "202611-30", "gradingMode": "autoAndManual", "files": [ … ]}


#### POST /api/v1/exams/{id}/publish

T

Submit the exam to the administration

Response

200 {"id": "e3", "status": "published"}

Errors 409 not draft · 422 missing questions or answer key Decided Kept: teachers upload exams and the administration sees them in the CMS. Students do not take exams in the app.

Teacher §11 · publish


## #78 Exam grading
Teacher Kept as decided. Open item O-1: no screen collects student answers yet. Replaces Teacher §11 grading and results

### Requests


#### POST /api/v1/exams/{id}/auto-grade

T

Mark an MCQ exam from stored answers

Response

200 {"examId": "e2", "status": "graded", "gradingMode": "auto"}

Errors 409 not ready · 422 non-MCQ Open O-1: the source of student answers is not defined yet.


#### GET /api/v1/exams/{id}/submissions

T

Student answers for manual marking

Response

200 {"submissions": [{"id": "sub-101", "studentId": "stu-301", "status": "submitted", "answers": [{"questionId": "q-1", "answer": "…", "maxScore": 5, "score": null}]}]}

Open O-1: see Open items.

Teacher §11 · grading


## #79 Reports
Teacher Attendance by class, grade distribution, ranking, PDF export. Replaces Teacher §14

### Requests


#### GET /api/v1/teachers/me/reports?termId=&classId=cls-eb9b

T

Attendance by class, grade distribution, ranking

Response

200 {"attendanceByClass": [{"classId": "cls-eb9b", "className": "EB9 B", "attendanceRate": 88}], "gradeDistribution": [{"range": "16– 20", "count": 3}], "studentPerformance": [{"studentId": "stu-306", "fullName": "Rana Saad", "average": 18.5, "mention": "Excellent", "rank": 1}]}

Open O-7: how late and excused count in the rate.


#### GET /api/v1/teachers/me/reports/export?termId=&classId=cls-eb9b CHANGED

T

Class report PDF as a link Response

200 {"url": "https://files…/teacher-report.pdf?sig=…", "expiresAt": "…"}

Teacher §14
