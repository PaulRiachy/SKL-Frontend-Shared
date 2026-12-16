# Conventions and definition of done

## Naming
- TypeScript strict, `.ts`/`.tsx`. Components are PascalCase folders. Hooks are `useX`. Screens are `XScreen.tsx` and sheets are `XSheet.tsx`.
- Component names match the blueprint catalogue exactly (C01–C67). Put the id in a header comment: `// Blueprint C29 StatusBadge`.
- Feature folder: `features/<module>/{screens,components,api.ts,types.ts,__tests__}`.
- A component used by one feature lives in `features/<x>/components`. It moves to `components/domain/` once a second feature needs it.
- Route names are typed in `navigation/routes.ts` and use PascalCase (`HomeworkList`, `HomeworkSheet`).
- i18n keys are `<feature>.<screen>.<element>` (e.g. `homework.list.emptyTitle`). Shared words go under `common.*`, errors under `errors.<CODE>`.
- testIDs are `<screen>.<element>[.<id>]` (e.g. `login.submit`, `homework.card.hw_123`).
- API enums follow the spec: lowerCamelCase strings (`boardPhoto`, `present`). IDs are UUID strings. Always `studentId`, never `studentUserId`.

## Styling
- **Tokens only:** `theme.colors.*`, `theme.space[n]`, `theme.radius.*`, `theme.type.*`. No raw hex values and no magic numbers. Lint rule: `no-restricted-syntax` on hex literals outside `theme/`.
- **Logical props only:** `marginStart`/`paddingEnd`/`start`/`end`/`borderStartWidth`. Never `left`/`right`.
- Mirror direction icons (back, chevrons, send) in RTL. Never mirror clocks, media controls, numbers, phone numbers, codes such as `ARZ-S-1041`, or the checkmark.
- Wrap LTR fragments inside Arabic text with `isoLTR()`. Numbers that line up in columns (grades, fees, times) use tabular figures.
- Leave room for French labels about 30% longer than English, and check two-line wrapping.
- Touch targets are at least 44×44. Text contrast is at least 4.5:1. Layouts must work at 200% font scale.
- Motion: 200 ms ease-out for presses, a 280 ms spring for sheets, and none at all when "reduce motion" is on.
- Haptics: light on toggle, hand-in success and signature saved. Error haptic on a failed submit.

## Screens: the four states, always
| State | Rule |
|---|---|
| Loading | Skeleton, shown only after 300 ms. **Never a full-screen spinner.** Pull-to-refresh keeps the old content. |
| Empty | EmptyState with a translated title, body and optional action. |
| Error | ErrorState (inline or full screen) mapped from AppError. Raw codes never go in the title. Show the traceId as the reference for 5xx. |
| Offline | OfflineBanner with cached TanStack data still visible. |

## Data rules
- Screens never call fetch or `api.call` directly. They use hooks only.
- No polling. Refresh by invalidating on mutation, push and SignalR.
- Never compute badges, averages, ranks, statuses or "late" on the phone. Display what the API returns.
  - Exceptions, as the spec allows: filtering by chips, "Now" in the timetable, and the homework default due date (+3 school days).
- Dates: instants arrive as UTC `Z` strings and are displayed in Asia/Beirut. School dates (`YYYY-MM-DD`) and bell times (`HH:mm`) are shown as they are, with no conversion.
- Mutations that need idempotency (hand-in, payment, agenda signature, chat send) use the registry's `idempotent` flag.

## Testing
- Every component has a Storybook story (light/dark × LTR/RTL) and a render test.
  - Story: `Name.stories.tsx` next to the component (CSF, `title: '<Group>/<Name>'`); the global decorator gives the
    providers and the Light/Dark + EN/FR/AR bar. Pattern: `components/primitives/Text/Text.stories.tsx`.
  - Render test: RNTL v14 through `renderWithProviders` (`src/test-utils/`), always `await`ed; query by role/text
    first, `testID` last; decorative (hidden) elements need `{ includeHiddenElements: true }`.
    Pattern: `components/primitives/Text/Text.test.tsx`, `Icon/Icon.test.tsx`.
- Every hook has a Jest test against the mock transport.
- Every module has a Detox flow in each app that uses it (`e2e/<module>.e2e.ts`), running against the `default` scenario plus one of `empty` or `errors`.
  Use `e2e/helpers.ts` (`launch({ scenario, language, resetDb })`, `signIn`, `openDrawer`, `logout`); every test relaunches
  with `resetDb` so it starts signed out on a fresh db. Pattern: `e2e/auth.e2e.ts` in the Student app.
- **Teacher phase (test only what the card adds):** run the Jest files the card adds or changes, typecheck + lint on
  touched files, and the card's own Detox spec(s). No full Jest/Detox suite per card. If the card changes shared code,
  also run the Jest tests of the shared modules it touched. One full Detox run on all three apps at the end of the phase.

## Definition of done (task card)
- [ ] Screens match the prototype and the blueprint, checked by the design-auditor subagent (no blocking findings left).
- [ ] The API layer matches the spec, checked by the contract-checker subagent.
- [ ] All four states work, in EN/AR/FR and light/dark.
- [ ] `npm run typecheck`, `npm run lint` and `npm test` pass in the active app (Teacher phase: only the card's own files, see Testing).
- [ ] The module's Detox flow passes on the emulator (Teacher phase: only the card's own spec(s)).
- [ ] PROGRESS.md entry written, PLAN.md card ticked, ADR added if a decision was made.

## Git
- Branch per card: `c16-homework`. You can also commit straight to `main` while working solo (your call, record it in DECISIONS).
- Commit style: `feat(homework): hand-in sheet with upload` / `fix(api): …` / `docs: …` / `chore: …`.
- Shared first: commit and push shared, then `npm run shared:sync` in the app, then commit the app.
- Never commit `.env.live` secrets. `.env.*.example` files are committed.
