# 6t. Help and support (Combined Spec v2.0 §6t)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 111 | help.get | GET | /help | S P T | CHANGED | Accept-Language . {school:{name, location, officeHours[], phone, email}, faqs:[{id, question, answer, sortOrder}], supportCategories? (T)} . Call and email open native apps. | #37 |
| 112 | help.contactSupport | POST | /support-requests | T | | {category: account\|technical\|other, subject, text} → 201 {id, status: open} . 429. | #38 |
