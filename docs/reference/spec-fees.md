# 6p. Fees and payments (Combined Spec v2.0 §6p)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 92 | fees.forStudent | GET | /students/{studentId}/fees | S P | | {currency: "USD", outstanding, outstandingCount, nextDue, items:[{feeId, category, title, detail, amount, dueDate, status: unpaid\|paid, paidOn?, receiptId?, method?}], savedCards? (P):[{savedCardId, brand, last4, expiryMonth, expiryYear, isDefault}]} . Read only for students. | #30 |
| 93 | fees.saveCard | POST | /me/cards | P | NEW | {gatewayToken} (from the gateway SDK; card number and CVC never reach the API) → 201 {savedCardId, brand, last4} . | #31 |
| 94 | fees.pay | POST | /students/{studentId}/payments | P | CHANGED | Header Idempotency-Key ; {feeIds[], savedCardId} → 201 {receiptId, referenceCode, amount, status: paid, paidAt, receiptEmailSentTo} . Card only. The server recalculates the total. 402 declined/3DS failed; 409 already paid. | #31 |
| 95 | fees.receipt | GET | /payments/{receiptId}/receipt | S P | CHANGED | → {url, expiresAt, name} (receipt PDF link). Also covers payments the Finance Office recorded. | #32 |
