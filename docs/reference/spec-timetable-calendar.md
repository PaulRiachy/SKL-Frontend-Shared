# 6d. Timetable and calendar (Combined Spec v2.0 §6d)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 17 | timetable.week | GET | /timetable?studentId=&weekOf= | S P T | CHANGED | weekOf must be a Monday (else 400). S/P pass studentId ; T omits it (own timetable). {weekOf, dayStart, dayEnd, days:[{date, periods:[{type: period\|break, period, start, end, subject, code, teacher\|className, room, online?, joinUrl?, label?}]}]} . The weekly pattern ( timetable_slots ) merged with timetable_changes . Stale after 1 h. | #06 |
| 18 | calendar.range | GET | /calendar?from=&to=&studentId= | S P T | CHANGED | {items:[{date, type: deadline\|exam\|event\|meeting\|meetingBooked\|holiday\|feeDue\|invigilation, title, start?, end?, homeworkId?, bookingId?, studentId?, studentFirstName?}]} . P without studentId = all children. One list built from homework, exams, calendar_events , bookings and fees; the app filters by day. | #07 |
