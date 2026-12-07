# Spec §9: open items

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` (pdftotext raw mode, headings added). The PDF is the authority; fix this extract if it disagrees.

## 9. Open items

#

Item

O-1

Teacher exams: source of student answers. The 7 endpoints are kept, but no screen lets students answer. auto-grade

and /submissions need answers from somewhere, e.g. answer sheets scanned or keyed in by the administration in the

CMS. Until that is decided, both endpoints return 409 "not ready".

O-2

Admin / CMS web app is required and not specified here: report-card approval, finance records, slips, meeting events,

document requests, excuse and medical reviews, swap approvals, exam review, timetables, calendar, coefficients, the rank

setting, FAQs.

O-3

Payment gateway for USD cards in Lebanon (tokenisation SDK, 3DS, webhooks) still needs to be chosen.

O-4

Object storage: AWS S3 + CloudFront (as the Parent spec assumed) or self-hosted MinIO. The API only uses the S3 API, so

either works.

O-5

QuestPDF licence: the community licence depends on revenue; confirm before release.

O-6

Conduct notes written by the administration cannot be replied to in the app (no office chats). Parents can acknowledge

them, and Help gives the school phone and email.

O-7

Teacher reports: how late and excused absences count in the attendance rate (the Teacher spec asked for confirmation).

This document counts late as attended and leaves excused absences out of the rate.

O-8

Support requests are teacher-only (as in the source). Opening them to parents and students is a one-line policy change.
