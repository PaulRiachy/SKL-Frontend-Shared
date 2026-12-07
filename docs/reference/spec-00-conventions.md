# Spec §1–4: decisions, stack, API conventions, access rules

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` (pdftotext raw mode, headings added). The PDF is the authority; fix this extract if it disagrees.

## 1. Decisions (conflicts settled)

### 1.1 Decided by the product owner (6 December 2026)

Topic App shape

Conflict between the sources
Teacher spec has a Teacher + Parent workspace switch. Student and Parent specs each describe a separate app.

Decision
One React Native app with one sign-in and Student, Parent and Teacher navigators chosen by role. Accounts with several roles (e.g. Teacher + Parent) get the Switch workspace screen.

API routes

Student: /api/students/{id}/… . Teacher/Parent: /api/v1/teacher/… , /api/v1/parent/children/{id}/… .

Shared resource routes with a v1 prefix: /api/v1/students/{studentId}/grades is called by the student, a linked parent and the class teacher. The server picks the response shape by role.

Session

Teacher: 15-min token, no refresh, sign in again. Parent: revoke by jti. Student: not specified.

Access token (15 min) + rotating refresh token. The refresh token is stored hashed in Postgres and kept in SecureStore on the phone. Logout and password change revoke it.

Files

Student: POST /files + 10-min pre-signed links. Parent: per-feature /access-url (15 min, CloudFront), base64 signature in the body, PDFs streamed. Teacher: multipart per feature, /content bytes.

One pipeline. All uploads go through POST /api/v1/files → fileId . All downloads, generated PDFs and CSVs included, come back as pre-signed S3-compatible links: 10 min, video 2 h. No file bytes pass through the API on download.

Report card before release Student: no preview in v1. Parent: "Preview (demo)" PROVISIONAL bulletin. Teacher: draftwatermarked preview.

No preview for students or parents. They see a locked card with a countdown until the release date. Teachers keep the draft-watermarked PDF.

Payments Edit profile

Student: card only online; others confirmed by the school. Parent checkout: Card, Bank transfer, OMT, Whish Money, Cash with PENDING_CONFIRMATION.

Card only in the app (tokenised by the gateway SDK). Bank transfer, OMT, Whish Money and cash happen outside the app; the Finance Office records them in the CMS and the item then shows as paid.

Student: phone only for every role. Teacher: PUT name, email, phone. Parent: PATCH name, email, phone + rowVersion.

Phone only, every role. Name and email are readonly and managed by the school. PATCH /api/v1/me/profile {phone} .

Language & appearance

Student: saved on the server. Teacher/Parent: AsyncStorage + CMS reload.

Device only. Kept in MMKV/AsyncStorage with no API call. The language is sent with the device registration ( PUT /me/devices ), so push text is localised per device. Notification switches stay on the server.

Teacher "Exams" module

Teacher can create, publish and auto-grade MCQ/essay exams; no Student or Parent screen to take them.

Keep all 7 teacher actions. Teachers create and upload exams; "Publish" submits the exam to the administration, which sees it in the CMS. Students and parents do not take exams in the app. Results go into the gradebook as EXAM assessments. See open item O-1.

Homework redo

Student: "teacher returns it for redo (Teacher part)". Teacher spec: no such action.

Add "Return for redo": POST /api/v1/submissions/{id}/redo . It archives the hand-in, the student can hand in again, and the student and parents are notified.

General average

Student: coefficients (PE = 0). Teacher: PE excluded, coefficient-weighted in production. Parent: arithmetic mean.

Coefficient-weighted: Σ(subject average × coefficient) / Σ coefficient. Coefficients per class level live in the CMS; PE has coefficient 0. Subjects with no published mark are skipped.

Office chats

Parent: every child's contact list includes Administration and Finance Office. Teacher inbox: an Administration thread.

Teachers only in v1. Parents and students message teachers; teachers message students and parents. School contact goes through Help & support (phone or email). The parent "Message Administration" button is removed.

### 1.2 Standardised during the merge (no product impact)

Topic Ids

Differences in the sources
stu_1041 , u-301 , u-stu-1041 , stu-omar1041 , cls-eb9b , integer ids

Rule now
UUID v7 for every id. Human numbers ( ARZ-S1041 ) are separate fields. The examples below shorten UUIDs for readability.

Student id field

studentId , studentUserId

studentId everywhere.

Term Enum values

termId=term_2627_1 vs term=1 POSITIVE , Positive , positive , P/L/A

termId (UUID). Optional; defaults to the active term. Terms are listed in the CMS config.
lowerCamelCase strings: positive , present , boardPhoto .

Times

…Z vs +02:00

Instants are UTC ISO-8601 with Z . School dates are DateOnly and bell times are TimeOnly (Asia/Beirut local, no conversion).

Homework status

student returned , parent marked , teacher SUBMITTED_ON_TIME/RETURNED

todo | missing | submitted | marked + late flag. "Returned" now only means returned for redo.

Conduct types

teacher POSITIVE/CONCERN; parent Positive/Concern/Warning(+Detention)

positive | concern | warning | detention . Summary counts: positive, concern, warning (detentions are counted as warnings).

Message text field

text , message , body

text everywhere (messages, replies, notes).

Idempotency Paging

header Idempotency-Key vs body idempotencyKey vs clientMessageId
page/pageSize , before/nextBefore , limit/beforeId

Idempotency-Key header on hand-ins, payments, signatures and message sends.
Feeds: page, pageSize (max 50). Chat and materials: cursor before / nextBefore .

Signed-link TTL

10 min vs 15 min

10 min; video 2 h. The app asks again when a link expires.

Timetable query Calendar query

weekOf (student, teacher) vs term pattern (parent)
from/to vs month=YYYY-MM

weekOf (a Monday): the pattern merged with oneoff changes.
from/to ; the app asks for one month.

Agenda query

weekOf vs date

weekOf ; one request per week, days filtered on the phone.

Report-card "Notify me"

student: server PATCH; parent: local notification

Local notification on the phone; no request (follows the device-only preferences decision).

Badges Real-time

student: /api/badges ; parent and teacher: inside home
hub per conversation vs /hubs/chat

One GET /api/v1/badges for every role; home responses no longer carry badges.
One hub /hubs/chat , one SignalR group per conversation.

## 2. Stack and architecture

Layer Mobile
API
Real-time Database Files Documents Background jobs Admin / CMS

Choice and notes
React Native + TypeScript. React Navigation (root: Auth stack → Workspace switch → Student / Parent / Teacher drawer navigators). TanStack Query for server state (query keys per resource, invalidation on mutations and push). MMKV for preferences and the offline index, SecureStore/Keychain for tokens, biometric unlock on the device only. Libraries: react-native-pdf, react-native-video, react-native-blob-util, react-native-calendar-events, date-fns-tz (Asia/Beirut), @microsoft/signalr, FCM/APNs push.
ASP.NET Core 8/9 Web API, controllers grouped by module. ASP.NET Core Identity for users and passwords. JWT bearer + refresh tokens. Policy-based authorization (section 4). FluentValidation. ProblemDetails errors with a code extension. API versioning: /api/v1 .
SignalR hub /hubs/chat : events ReceiveMessage , ConversationRead , BadgesChanged . Push (FCM/APNs) when the user is not connected.
PostgreSQL 16 via EF Core + Npgsql. uuid keys (v7), date / time / timestamptz , jsonb for report-card snapshots, notification targets and CMS config. Optimistic concurrency with xmin where needed.
S3-compatible object storage (AWS S3 + CloudFront, or MinIO). The files table holds metadata only. Pre-signed GET/PUT. Video served with HTTP Range support. WebVTT captions as a sibling object.
QuestPDF (check the licence) with the Arabic font embedded: report cards (with-rank / no-rank variants), payment receipts, teacher reports. Rendered on a background worker and stored, then returned as a link.
Hosted services or Hangfire (Postgres storage): push and email queue, scheduled announcements, homework and agenda reminders, PDF rendering, refresh-token cleanup.
Out of scope for this document but required. School configuration, terms, coefficients, rank setting, timetables, calendar, exam sessions, report-card approval, finance records, permission slips, meeting events, document requests, excuse and medical reviews, swap approvals, review of teacher exams.

## 3. API conventions
Base URL https://api.alarz.edu.lb/api/v1 . JSON in camelCase. GET has no body. PATCH is a JSON merge patch: only the keys sent change. Auth Authorization: Bearer <access> . On 401 the app calls /auth/refresh once, then sends the user to sign-in. Errors RFC 7807 ProblemDetails: { "status": 409, "code": "ALREADY_SUBMITTED", "title": "…", "errors": {…} } . Common codes: NOT_LINKED , CLASS_NOT_ASSIGNED , TERM_LOCKED , REPORT_CARD_LOCKED , ALREADY_SUBMITTED , SLOT_TAKEN_OR_CLASH , EXCUSE_ALREADY_REVIEWED , FIELD_MANAGED_BY_SCHOOL . Omitted vs null When a field is not allowed for the caller, the key is left out, not set to null. Examples: rank / classSize for students when the rank setting is off; signature.note for students. Caching CMS config uses ETag / If-None-Match . Child profile and medical data use Cache-Control: no-store . Rate limits sign-in, forgot password, reminders (429), messages (30 per 60 s). Time zone Every "today", "now" and "due" rule is evaluated in Asia/Beirut on the server; "late" uses server UTC, never the phone's clock.
Roles in this document
S student · P parent (guardian linked to the student) · T teacher (subject teacher of the class) · H homeroom teacher of the class · any any signed-in user.

## 4. Access rules

Policy

Rule (checked in an ASP.NET Core authorization handler)

StudentAccess(studentId) The caller is that student (from the student_id claim), a parent in guardian_links , or a teacher assigned to the student's class this year. Otherwise 403 NOT_LINKED .

ClassTeacher(classId)

The caller teaches a subject in that class ( teaching_assignments ). Homeroom-only actions also require classes.homeroom_teacher_id = caller .

FileAccess(fileId)

Checked through the record that owns the file: material → class enrolment; library book → school; submission → its student, linked parents and the class teachers; signature image → student, linked parents, class teachers; excuse note → parents and the office; announcement attachment → audience; exam paper → author and admin.

Response shape by role

One query handler with role-specific response records. Example: /students/{id}/profile returns school info to the student, and adds health, emergency contacts and the pickup list for parents.

Students

No rank or classSize when the CMS setting rankVisibleToStudents is off (past report cards included); no signature.note ; no acknowledged ; no payments.

Drafts

Draft assessments, unpublished exams and hidden materials are never returned to students or parents.
