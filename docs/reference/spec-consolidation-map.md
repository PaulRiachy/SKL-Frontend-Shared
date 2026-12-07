# Spec §7: request consolidation map (old → new)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` (pdftotext raw mode, headings added). The PDF is the authority; fix this extract if it disagrees.

## 7. Request consolidation map (old → new)

Every endpoint from the three sources, and where it went. "Removed" means its job is done by another endpoint or on the phone.

### 7.1 Student blueprint v1.3 ( /api/… )

Old

New

GET /students/{id}/home

Same, under /api/v1.

GET /badges?studentId

Same; now used by every role.

GET /timetable

Same (shared with P and T).

GET /announcements

Same (replaces parent /news and teacher inbox announcements).

GET /students/{id}/homework · GET /homework/{id} · POST /homework/{id}/submissions · POST /files · GET /files/{id}

Same.

GET /students/{id}/grades · /grades/{subjectId} Same.

GET /students/{id}/report-cards · GET /report-ca Same (the student doc also wrote /reportcards/ ; corrected to

rds/{id} · /pdf

/report-cards/ ).

PATCH /me/preferences

Same, but notification keys only. "Notify me" → local notification. Locale and theme → device.

GET /exams

GET /exam-timetable (frees /exams for the teacher module).

GET /students/{id}/conduct-notes · /agenda · /ma terials · /attendance · /library · /fees · /prof ile

Same.

POST /materials/{id}/views

Same (now also parents).

GET /calendar · GET /notifications · POST /notif Same; plus POST /notifications/{id}/read . ications/read-all

GET/POST /conversations · GET/POST /conversation Same (shared with P and T; Idempotency-Key added). s/{id}/messages

PATCH /me/profile

Same (phone only, all roles).

### 7.2 Parent specification ( /api/v1/parent/… )

Old GET /cms/config

New Same.

GET /parent/home

GET /students/{id}/home (badges moved to /badges ).

GET /parent/children

GET /me/children (also returned by login).

GET …/agenda?date · POST …/agenda/sign

GET /students/{id}/agenda?weekOf · POST /students/{id}/agenda/signatures (signature as fileId ).

GET …/attendance · POST …/attendance/{rec}/excus GET /students/{id}/attendance · POST /attendance-

e

records/{id}/excuse (attachment as fileId ).

GET …/grades · …/grades/subjects/{code}
GET …/materials · …/materials/{id}/access-url · POST …/seen
GET …/report-cards · /{id} · /{id}/pdf · POST / {id}/acknowledge

GET /students/{id}/grades · /grades/{subjectId} .
GET /students/{id}/materials · GET /files/{fileId} · POST /materials/{id}/views .
/students/{id}/report-cards · /report-cards/{id} · /pdf (link, not bytes) · /acknowledge .

GET …/homework · …/homework/{id}

GET /students/{id}/homework · GET /homework/{id}? studentId .

GET …/exam-timetable

GET /exam-timetable?studentId .

GET …/timetable?term

GET /timetable?studentId&weekOf .

GET …/conduct · POST …/conduct/{id}/acknowledge · /reply

GET /students/{id}/conduct-notes · POST /conductnotes/{id}/acknowledge · /reply .

GET …/conversations · GET/POST /parent/conversat GET /conversations?studentId ·

ions/{id}/messages

/conversations/{id}/messages (office channels removed).

GET /parent/notifications · POST read-all · POST /notifications… . {id}/read

GET /parent/news

GET /announcements .

GET …/meetings · POST …/meetings/bookings · DELE TE /parent/meetings/bookings/{id}

GET /students/{id}/meetings · POST /meetings/bookings · DELETE /meetings/bookings/{id} .

GET /parent/calendar?month

GET /calendar?from&to&studentId .

GET …/permission-slips · POST …/{slip}/respond

GET /students/{id}/permission-slips · POST /permissionslips/{id}/response .

GET …/fees · POST …/fees/payments · GET /parent/ payments/{id}/pdf

GET /students/{id}/fees · POST /students/{id}/payments (card only) · GET /payments/{id}/receipt (link). Plus POST /me/cards .

GET/POST /parent/document-requests

/document-requests .

GET/PATCH /parent/profile · POST /auth/logout

GET/PATCH /me/profile (phone only) · /auth/logout .

GET …/profile · POST medical-update-requests · P /students/{id}/profile and sub-resources. OST/DELETE authorized-pickups

PUT /parent/settings/notifications

PATCH /me/preferences (merge patch, no rowVersion).

POST /auth/change-password · GET /parent/help

Same · GET /help .

### 7.3 Teacher specification ( /api/v1/teacher/… )

Old POST /auth/login · forgot-password · reset-passw ord · change-password · logout
GET /teacher/home · GET /cms/config

New Same; plus /auth/refresh and PUT /me/devices .
GET /teachers/me/home (badges → /badges ) · same.

GET /teacher/notifications

GET /notifications .

GET/PUT /teacher/profile · GET /teacher/settings GET/PATCH /me/profile (phone only) · removed (profile +

· PATCH /teacher/settings/notifications

preferences) · PATCH /me/preferences .

GET /teacher/classes · /classes/{id}

GET /teachers/me/classes · GET /classes/{id} .

GET /teacher/gradebook/classes

Removed: merged into /teachers/me/classes .

GET /teacher/classes/{id}/attendance

GET /classes/{id}/attendance ; plus the new PUT to save roll call.

GET …/gradebook · POST …/assessments · GET/PATC H/DELETE /assessments/{id} · PUT …/grades/{stude nt} · POST …/publish · GET …/export

/classes/{id}/gradebook , /classes/{id}/assessments , /assessments/{id} , /assessments/{id}/scores/{studentId} , /publish , /export (link).

GET …/report-cards · GET /report-cards/{id} · PA TCH …/comments · POST …/submit · GET …/preview-p df

/classes/{id}/report-cards · /report-cards/{id} · /comments (+ conduct, effort) · /submit (no body) · preview-pdf removed → /report-cards/{id}/pdf (draft watermark).

GET /teacher/homework · POST · GET /{id} · GET / {id}/students/{s} · PUT …/submissions/{sub}/revi ew · POST /{id}/reminders

/classes/{id}/homework · POST /homework · /homework/{id} · /homework/{id}/students/{studentId} · /submissions/{id}/review · /homework/{id}/reminders ; plus /submissions/{id}/redo .

GET /teacher/agenda?date · POST /agenda/entries · GET …/signatures/{s}/image · POST /agenda/remi nders

GET /classes/{id}/agenda?weekOf · entries removed (split into lessons, homework, agenda notes, conduct notes) · GET /files/{imageFileId} · /classes/{id}/agenda/reminders .

GET /teacher/lesson-log · PUT /lesson-log/{clas s}/{date}/{period}

/teachers/me/lesson-log · PUT /classes/{id}/lessons/{date}/{period} .

GET /teacher/materials · POST (multipart) · GET /{id}/content · GET /{id}/seen · PATCH · DELETE

/classes/{id}/materials · POST /materials (fileId) · GET /files/{fileId} · GET /materials/{id}/views · same · same.

GET/POST /teacher/conduct

/conduct-notes .

GET /teacher/exam-timetable · /invigilations · P OST …/paper · swap-candidates · swap-requests · PUT swap

/exam-timetable · /teachers/me/invigilations · /examtimetable/{id}/paper (fileIds) · same · same · PUT /swaprequests/{id} .

GET/POST /teacher/exams · GET /{id} · POST publi Kept as /exams… ; "publish" = submit to the administration. sh · POST auto-grade · GET submissions

GET /teacher/timetable · GET /teacher/calendar

/timetable · /calendar (shared).

GET /teacher/reports · /reports/export

/teachers/me/reports · /export (link).

GET /teacher/inbox

Removed: split into GET /conversations + GET /announcements? mine=true .

GET/POST /teacher/conversations/{id}/messages · POST /teacher/announcements (multipart)

/conversations/{id}/messages · POST /announcements (attachmentFileIds).

GET /teacher/support · POST /support/requests

GET /help · POST /support-requests .
