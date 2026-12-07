# 6m. Agenda and lesson log (Combined Spec v2.0 §6m)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 72 | agenda.forStudent | GET | /students/{studentId}/agenda?weekOf= | S P | | {unsignedDates[], days:[{date, status: signed\|unsigned\|upcoming, periods:[{period, subject, teacher, topic, lessonId, materials, laterToday}], homeworkGiven[], homeworkDue[], notes[], remarks:[{by, type, text}], signature?:{signer, signedAt, imageFileId, note? (P only)}}]} . Assembled from lessons, homework, agenda notes, conduct notes and signatures. Prefetch the previous week. | #22 |
| 73 | agenda.sign | POST | /students/{studentId}/agenda/signatures | P | CHANGED | Header Idempotency-Key ; {dates[], signatureFileId, signerName, noteToTeacher?, confirmedRead: true} → {signedDates, signedAt, remainingUnsignedCount} . The signature PNG is uploaded first ( purpose=signature ) instead of base64. 409 already signed; 422 future date or no entries. | #23 |
| 74 | agenda.forClass | GET | /classes/{classId}/agenda?weekOf= | T | CHANGED | {isHomeroom, days:[{date, status, entries:[{period, subject, topic, status: logged\|notLogged}], homework[], notes[], remarks[], signatures? (H):{signedCount, total, items:[{studentId, studentName, signed, signedAt, note, imageFileId}]}}]} . Subject teachers see their subject only. | #62 |
| 75 | agenda.addNote | POST | /classes/{classId}/agenda/notes | T | NEW | {date, text, notifyParents} → 201. "Notes for parents". Together with the lesson, homework and conduct endpoints this replaces the teacher's composite POST /agenda/entries : the Add entry sheet calls only the parts that are filled in. | #63 |
| 76 | agenda.remind | POST | /classes/{classId}/agenda/reminders | H | | {date, studentIds?} (omit = all unsigned) → 202 {queuedCount} . Past days only. 409 nothing to remind; 429. | #62 |
| 77 | lessonLog.list | GET | /teachers/me/lesson-log?from=&to= | T | | {missingCount, items:[{lessonId?, classId, date, period, chapter, covered, status: logged\|notLogged, reviewed, materialsCount}]} . | #65 |
| 78 | lessonLog.save | PUT | /classes/{classId}/lessons/{date}/{period} | T | CHANGED | {chapter, covered} → {lessonId, status: logged} . Upsert, used by both Lesson log and Agenda. The body no longer repeats class, date and period; alsoCreateHomework is removed (the app calls POST /homework ). 422 lesson not finished or term locked. | #66 |
