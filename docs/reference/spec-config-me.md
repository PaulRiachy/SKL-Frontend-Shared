# 6b. Config, badges and me (Combined Spec v2.0 §6b)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 8 | config.cms | GET | /cms/config?role=&locale= | S P T | | ETag; 304 when unchanged. {cmsVersion, direction, academicConfig:{academicYear, activeTermId, terms: [{termId, number, label, startDate, endDate, gradesDueAt, reportCardReleaseAt, isLocked}]}, settings: {rankVisibleToStudents}, theme, labels, quickAccess: {columns, rowsPerPage, alignment, items[]}, sidebar[], links:{privacyPolicy}} . Now also used by the student app. | #03, #04 |
| 9 | config.badges | GET | /badges?studentId= | S P T | CHANGED | Counters for the drawer and tiles. S: {agenda, notifications, messages} . P (per child): {notifications, messages, agendaUnsigned, missingHomework, newMaterials, pendingSlips, unackedReportCards, unackedConductNotes} . T: {notifications, messages, reportCardsPending, agendaUnsigned, lessonLogMissing, toGrade} . Invalidated by push and the SignalR BadgesChanged event; no polling. | #04 |
| 10 | config.profile | GET | /me/profile | S P T | | {userId, fullName, displayName, email, phone, roles[], schoolName, children?[]} . | #33 |
| 11 | config.updateProfile | PATCH | /me/profile | S P T | | {phone} (E.164) → profile. Sending name or email gets 403 FIELD_MANAGED_BY_SCHOOL . | #34 |
| 12 | config.preferences | GET | /me/preferences | S P T | | {notify:{…}} ; the keys depend on the role (below). | #35 |
| 13 | config.updatePreferences | PATCH | /me/preferences | S P T | CHANGED | Merge patch, e.g. {"notify":{"grades":false}} . Keys: S push, email, grades, homework, announcements, messages · P push, email, attendance, grades, fees, announcements, messages · T push, email, messages, submissions, announcements . A key not allowed for the role gets 400. Stored as jsonb on the user. No locale or theme (device only). | #35 |
| 14 | config.children | GET | /me/children | P | | [{studentId, fullName, firstName, className, studentNumber, avatarColor, attendanceToday: present\|absent\|late\|null, termAverage, isPrimary}] . Child switcher. | #39 |
