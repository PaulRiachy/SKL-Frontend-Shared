# 6g. Files (Combined Spec v2.0 §6g)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 28 | files.upload | POST | /files | any | | multipart file , purpose = submission \| material \| signature \| excuse \| announcement \| examPaper \| answerKey → 201 {fileId, contentType, sizeKb} . Limits: 10 MB; video 200 MB (material only). Types: jpg, png, pdf, mp4; no PowerPoint (slides are uploaded as PDF). Photos are compressed to about 2 MB on the phone. A file is "unused" until a record references it; unused files are deleted after 24 h. | #11, #13, #23, #26 |
| 29 | files.get | GET | /files/{fileId} | FileAccess | | {url, expiresAt, contentType, name, sizeBytes, captionsUrl?} . Pre-signed link, 10 min (video 2 h). Used by every viewer, download, offline save, signature image, submission attachment, book reader and announcement attachment. | #13, #24, #28 |
