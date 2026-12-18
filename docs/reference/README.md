# Reference extracts

Made in **C02**: markdown extracts of the source PDFs and prototypes, split so that a chat reads only what it needs.
The PDFs remain the authority for screens and design. If an extract looks wrong, check the PDF and fix the extract.
**For endpoints, payloads and error codes, `APIs_INFO/` wins over every `spec-*.md` here** (ADR-047): see `../API-DRIFT.md`.
Text marked *(inferred)* is our reading, not the source's.

## Combined Specification v2.0 (`Docs/SKL Combined Specification v2.0.pdf`)
| File | Covers |
|---|---|
| `spec-00-conventions.md` | §1 decisions, §2 stack, §3 API conventions (errors, codes, time zone), §4 access rules |
| `spec-screens.md` | §5.1–5.3 catalogue, and §5.4 screen by screen `## #NN` with full request/response examples |
| `spec-<module>.md` ×20 | §6a–6t endpoint tables: registry key, method, path, roles, tag, rules (verbatim), screens |
| `spec-consolidation-map.md` | §7 old source endpoints → new (for sample values from the old catalogues) |
| `spec-data-model.md` | §8 PostgreSQL tables |
| `spec-open-items.md` | §9 open items O-1…O-8 |

Module files: auth (6a) · config-me (6b) · home (6c) · timetable-calendar (6d) · announcements-notifications (6e) · messaging (6f) · files (6g) · homework (6h) · grades (6i) · report-cards (6j) · exams (6k) · attendance (6l) · agenda-lessons (6m) · materials-library (6n) · conduct (6o) · fees (6p) · parent-services (6q) · profiles (6r) · teacher-classes-reports (6s) · help (6t).
**112 endpoints**, numbered 1–112 in the `#` column across the module files. Use `grep -h "^| [0-9]" spec-*.md` to list them all.

## Frontend Design Blueprint v1.0 (`Docs/SKL Frontend Design Blueprint v1.0.pdf`)
| File | Covers |
|---|---|
| `blueprint-foundations.md` | §1 planning, §2 tokens (colour, type, spacing, motion, RTL, dark mode), §3 unification. Lists the token values that are still missing. |
| `blueprint-structure.md` | §4 the 79 screens to design, §5 Figma and RN folder structure (layout text) |
| `blueprint-components.md` | §6–7: C01–C67 with group, path, used on, props, variants and states |

## Prototypes (`al-arz-school/`)
| File | Covers |
|---|---|
| `prototype-data.md` | Every inline demo dataset (variable, file, line, shape, screens) and the demo identities. Feeds `src/mocks/seed/`. |
| `../SCREEN-MAP.md` | #01–#79 → prototype key/line, gallery shots, registry keys, components, cards |
