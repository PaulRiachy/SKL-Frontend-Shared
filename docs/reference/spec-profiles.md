# 6r. Profiles (Combined Spec v2.0 §6r)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 103 | profiles.student | GET | /students/{studentId}/profile | S P | CHANGED | S: {fullName, studentNo, class, homeroom, termAverage, attendanceRate, officialExam, email, phone, contacts[], address} . P adds health:{dateOfBirth, bloodType, allergies, medicalNotes} , emergencyContacts[] , authorizedPickups[] , medicalUpdateRequest? . no-store . | #33, #40 |
| 104 | profiles.requestMedicalUpdate | POST | /students/{studentId}/medical-update-requests | P | | {requestType: profileReview} → 201. 409 if a request is already open. Reviewed by the nurse in the CMS. | #40 |
| 105 | profiles.addPickup | POST | /students/{studentId}/authorized-pickups | P | | {fullName, relationship, phone} → 201 {pickupId, …} . 409 duplicate. | #41 |
| 106 | profiles.removePickup | DELETE | /students/{studentId}/authorized-pickups/{pickupId} | P | | 204; on 404 the app refreshes the list. | #41 |
