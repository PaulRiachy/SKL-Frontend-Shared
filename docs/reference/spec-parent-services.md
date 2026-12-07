# 6q. Permission slips, meetings and document requests (parent) (Combined Spec v2.0 §6q)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 96 | slips.forStudent | GET | /students/{studentId}/permission-slips | P | | {pendingCount, items:[{slipId, title, eventWindow, details, fee, deadline, status: pending\|signed\|declined, signedAt?, signedBy?, feeId?}]} . | #42 |
| 97 | slips.respond | POST | /permission-slips/{slipId}/response?studentId= | P | | {decision: signed\|declined, signerName?, confirmedConsent?} → {status, createdFee?} . Signing a paid slip creates an unpaid fee item in the same transaction. 409 already answered; 422 past deadline. | #43 |
| 98 | meetings.forStudent | GET | /students/{studentId}/meetings | P | | {meetingEvent:{id, title, date, start, end, slotMinutes, location, isBookingOpen}, bookedCount, totalTeachers, myBookings[], teachers:[{teacherId, name, subject, currentBooking?, slots:[{time, status: available\|taken\|clash\|mine}]}]} . Clashes are worked out across all the parent's children. | #44 |
| 99 | meetings.book | POST | /meetings/bookings | P | | {meetingEventId, teacherId, studentId, slotTime} → 201 booking. Moves an existing booking with the same teacher and child ( wasRescheduled ). 409 SLOT_TAKEN_OR_CLASH or booking closed. The booking appears on the teacher's calendar as meetingBooked . | #45 |
| 100 | meetings.cancel | DELETE | /meetings/bookings/{bookingId} | P | | 204. 409 once the event has started. | #45 |
| 101 | documentRequests.list | GET | /document-requests | P | | {pickupHours, processingNote, documentTypes:[{type, titleEn, titleAr, feePerCopy}], requests:[{requestId, studentId, studentName, className, type, language, copies, purpose, feePerCopy, status: submitted\|ready\|collected, requestedDate}]} . All children. | #46 |
| 102 | documentRequests.create | POST | /document-requests | P | | {studentId, type: schoolCertificate\|transcript\|embassyLetter\|transferCertificate, language: ar\|fr\|en, purpose?, copies 1–10} → 201. The fee is set by the server and paid at pickup. | #47 |
