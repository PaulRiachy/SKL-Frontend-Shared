# Chat playbook: how we work with Claude Code

**How to use this file:** go to the card you're on in §7. Copy its **Kickoff** text into a new Claude Code chat opened in `Frontend Repos/`. Do the **You do first** items before you send it. Afterwards, check the **You check** items yourself.

---

## 1. The core idea
**One Claude Code chat = one task card from `PLAN.md`.** Every chat starts with a clean context.
- Everything a new chat needs is on disk: the CLAUDE.md files, PROGRESS.md "Now", the card, and the reference extracts.
- Nothing important lives only in a chat's history.

## 2. Lifecycle of a chat
1. **Open** a new Claude Code session in `D:\Programming\Apex Internship\School Project\Frontend Repos` (the workspace root, so the root `CLAUDE.md` loads).
2. **Paste the kickoff** from §7. It always starts with `/start-task C<nn>`. Claude then:
   - reads the PROGRESS header, the card and its SCREEN-MAP rows,
   - checks the git state,
   - enters **plan mode** and proposes an approach.
3. **Read and approve the plan.** Pick auto mode if you don't want to approve every step.
4. **Claude builds:** code, tests and the Detox flow, then verification with subagents (§4).
5. **Do the "You check" items** from the card.
6. **End:** `/end-task`. Claude runs the checks, updates PROGRESS, PLAN and DECISIONS, and **asks before committing and pushing**. Answer yes, or tell it what to change.
7. **Close the chat**, or `/clear`. The next card's kickoff is the last line `/end-task` prints.

**When to split a chat:** if context gets heavy (long build logs, many files) or the card has two independent halves, send `/end-task stop here; split the rest into C<nn>b`. Then open a new chat with the C<nn>b kickoff (§6, "Resume").

**`/compact`:** use it only to finish the *current* card, never to start a new card in the same chat.

## 3. Effort and model hints
| Kind of card | Suggested `/effort` |
|---|---|
| C02, C03, C06, C08, C09, C39, C40, C47, C51, C53, C55 (infrastructure, tricky correctness) | high |
| Contract and live modules (C41–C46, C48–C50, C56) | medium |
| Components and screen modules (C04, C05, C07, C10–C21, C23–C37) | medium (raise to high if a card fights you) |
| Hardening and audits (C22, C28, C38, C52, C54) | medium, with parallel subagents |
| Tiny fixes and questions between cards | low, in a short throwaway chat (§6) |

## 4. Subagents: when and how
Subagents keep **bulky reading out of the main context** and give independent second opinions. They are **not** for writing code that other code depends on. Keep writing in the main chat so it stays coherent.

| Subagent | Use it for |
|---|---|
| **Explore** (built-in) | Pulling one screen's markup, copy, CSS classes and inline mock data out of a 300 KB prototype file, or one section of a PDF extract. It returns a compact spec, not a file dump. |
| **design-auditor** (`.claude/agents/`) | After building screens: compare them with the prototype and the blueprint rules (tokens, RTL, a11y, the four states, testIDs) |
| **contract-checker** (`.claude/agents/`) | After a module's API layer is done: check that registry, types, mocks and hooks match `APIs_INFO/` |
| **Plan** (built-in) | A second design opinion before big infrastructure cards (C06, C08, C09) |
| Parallel Explore or auditors | Independent work only: C02 extraction, the C22/C28/C38/C52 audits split by module or app |

Rules:
- Ask a subagent for a conclusion, never a file dump.
- Run them in parallel only when their work is independent.
- Claude verifies subagent claims before acting on them.

## 5. Parallel chats (optional, for speed)
Two chats can run at the same time only if **their file sets don't overlap**. Safe pairs:
- Chat A builds the C16 screens. Chat B writes only `mocks/seed/grades.ts` and `mocks/handlers/grades.ts` for C17 (prompt in §6).
- Chat A builds components (C11). Chat B does research only.

Never run two chats that both edit `api/endpoints.ts`, `api/queryKeys.ts`, `i18n/*.json` or the same feature folder.

---

## 6. Utility prompts (between cards)
| Situation | Paste this in a new chat |
|---|---|
| **Resume a split card** | `/start-task C<nn>b`. Continue where C<nn> stopped; the PROGRESS log says what's left. |
| **Something broke** (build, Metro, emulator) | `The <Student> app won't <build/start/install>. Here is the error: <paste>. Check docs/ANDROID-SETUP.md Part F first, fix it, and add the fix to Part F if it's new. Don't start any task card.` |
| **Small fix** | `Small fix, no task card: <describe>. Read only the files involved. Run typecheck and tests, then update the PROGRESS log with one line.` |
| **Question only** | `Question only, change nothing: <question>. Use the docs in SKL-Frontend-Shared/docs and grep; don't read whole PDFs or prototype files.` |
| **Parallel mock-data helper** | `Helper chat for C<nn>, no task card: only create or edit src/mocks/seed/<module>.ts and src/mocks/handlers/<module>.ts in SKL-Frontend-Shared, from docs/reference/spec-<module>.md and docs/reference/prototype-data.md. Don't touch endpoints.ts, queryKeys.ts, i18n or features.` |
| **Where are we?** | `Read the PROGRESS.md header and PLAN.md statuses and tell me where we are, what's next and any blockers. Change nothing.` |
| **Change a decision** | `I want to change <decision>. Read DECISIONS.md, list what it affects in the docs and code, and propose the change in plan mode. Then update DECISIONS.md with a new ADR.` |
| **Phase review** (end of a phase) | `/code-review` |

---

## 7. Card-by-card guide (all cards, in order)

Format for every card:
- **Kickoff:** paste it as is. Fill in anything in `<…>`.
- **You do first:** manual steps only you can do. "Nothing" means just paste.
- **Claude does:** a summary; the full card is in PLAN.md.
- **You check:** how you confirm it worked.

### Phase 0: Workspace

#### C01: Bootstrap workspace and docs ✅ done
Created the CLAUDE.md files, the `.claude` commands and agents, `docs/*`, the Android setup guide and the memory.

#### C02: Reference extraction and screen map
- **Kickoff:**
  ```
  /start-task C02
  Use 3 parallel Explore subagents: (1) the Combined Spec PDF, (2) the Design Blueprint PDF, (3) the prototypes
  and gallery for the screen map. Extract the PDF text with pdftotext into a scratch folder, then write the split
  markdown files into docs/reference/ and build docs/SCREEN-MAP.md and docs/reference/prototype-data.md.
  ```
- **You do first:** nothing. This card doesn't need the Android setup, so you can run it while the machine setup is still going.
- **Claude does:** the per-module spec files, the blueprint files, a SCREEN-MAP row for each of the 79 screens, and the prototype data index.
- **You check:**
  - Open `docs/SCREEN-MAP.md` and spot-check 3 screens you know against the prototype.
  - The extract files exist in `docs/reference/`.

### Phase 1: Foundation (Student app + shared)

#### C03: Toolchain and Student scaffold
- **Kickoff:**
  ```
  /start-task C03
  Follow docs/ANDROID-SETUP.md. Part A is done (check with A10). Keep JAVA_HOME on 25; Gradle uses the JDK 17 toolchain.
  The shared submodule is already added to the app repos. Build and run on the emulator SKL_Pixel7_API36 and on my phone.
  Record every deviation from the guide in ANDROID-SETUP.md and the Student CLAUDE.md "Scaffold recipe".
  ```
- **You do first:**
  - Turn on Windows Hypervisor Platform (admin) and reboot, if not done yet. See ANDROID-SETUP §A5.
  - Plug in the phone with USB debugging on and accept the prompt on the phone.
- **Claude does:** creates the RN 0.88 project in the Student repo, applies the Android fixes, wires link mode, installs the core libraries, sets up the env files, and runs the app on both devices.
- **You check:**
  - The app opens on the emulator **and** on your phone.
  - Ask Claude to change the text in the shared Hello component. It should update in the app within a second or two.

#### C04: Theme and design tokens
- **Kickoff:** `/start-task C04`
- **You do first:** have Metro and the app running (Part C of the setup guide), or ask Claude to start them.
- **Claude does:** tokens, role themes, light/dark/system, fonts, the Text and Icon components, and a temporary theme gallery screen.
- **You check:** on the phone, the gallery shows the teal student colours. Switch the phone to dark mode and the app follows.

#### C05: i18n, RTL and dates
- **Kickoff:** `/start-task C05`
- **You do first:** nothing.
- **Claude does:** English, Arabic and French with the language picker, the RTL flip with an app restart, Beirut date helpers, and mark/mention/USD formatting.
- **You check:** switch to Arabic. The layout mirrors and survives closing and reopening the app. Switch back to English.

#### C06: API core
- **Kickoff:**
  ```
  /start-task C06
  Before coding, use a Plan subagent for a second opinion on the typed registry (path params from templates)
  and the single-flight refresh. Register all 112 endpoints with live:false.
  ```
- **You do first:** nothing.
- **Claude does:** the endpoint registry, `api.call`, the HTTP and mock transports, error mapping, idempotency, file upload helpers and unit tests.
- **You check:** `npm.cmd test` passes in the Student app (Claude shows the output). Open `shared/src/api/endpoints.ts` to see the single list of endpoints.

#### C07: Mock foundation and Postman export
- **Kickoff:** `/start-task C07`
- **You do first:** install the Postman desktop app if you haven't.
- **Claude does:** the mock database, the Al-Arz seed data, demo users, scenarios, handlers for auth, me, config, badges, home, help and files, and the Postman export.
- **You check:**
  - In Postman, choose File → Import and select `postman/SKL.postman_collection.json`. You should see folders per module with example responses.
  - Note the demo logins Claude lists for you.

#### C08: Auth, session and navigation shell
- **Kickoff:**
  ```
  /start-task C08
  Use a Plan subagent to review the AuthProvider bootstrap and the drawer driven by /cms/config before coding.
  ```
- **You do first:** nothing.
- **Claude does:** sign-in with the role check, secure storage of the session, logout, the drawer built from the CMS config with badges, and placeholder screens.
- **You check:**
  - Log in with the student demo user and the drawer appears.
  - Log in with the parent demo user and you get "not a student account".
  - Kill the app and reopen it: you're still logged in.
  - Log out: you're back at sign-in.

#### C09: Test harness and Storybook
- **Kickoff:** `/start-task C09`
- **You do first:** start the emulator (`emulator -avd SKL_Pixel7_API36`). Don't touch it while Detox runs.
- **Claude does:** Jest with RNTL, Detox for the emulator and the phone, the first end-to-end test (login → home → logout), and Storybook mode.
- **You check:**
  - You see the Detox test drive the emulator by itself, ending in a pass.
  - `npm.cmd run storybook` boots Storybook on the device.
  - Claude fills the Commands section of the Student `CLAUDE.md`.

### Phase 2: Component library (shared)

#### C10: Primitives
- **Kickoff:** `/start-task C10`
- **You do first:** nothing.
- **Claude does:** Button, IconButton, TextField, TextArea, Card, ListRow, StatusBadge, SubjectAvatar, Checkbox and Toggle, each with a story and a test.
- **You check:** in Storybook, flip light/dark and LTR/RTL on a few components and compare them with the prototype's look.

#### C11: Layout, overlays and feedback
- **Kickoff:** `/start-task C11`
- **You do first:** nothing.
- **Claude does:** ScreenHeader, BottomSheet, Skeleton, ErrorState, EmptyState, OfflineBanner, Toast, Callout, KeyValueCard, SectionHeader and the `Screen` wrapper.
- **You check:** in Storybook, open a bottom sheet and swipe it down. Turn on airplane mode and the OfflineBanner shows.

#### C12: Navigation and home components
- **Kickoff:** `/start-task C12`
- **You do first:** nothing.
- **Claude does:** HomeHero, KpiTile, QuickAccessGrid, the Drawer parts, ChildCard, FilterChips, SegmentedControl and HeroCard, and swaps the drawer onto them.
- **You check:** the app's drawer now looks like the prototype drawer, and badge numbers show.

### Phase 3: Student app (same pattern for every card)
**Kickoff pattern for C13–C21:**
```
/start-task C<nn>
Before building each screen, use an Explore subagent to extract that screen (markup, strings, data) from
al-arz-school/student-app.html via SCREEN-MAP. After building, run the contract-checker on the module(s)
and the design-auditor on the screens, and fix blocking findings before /end-task.
```
**You do first** (all of C13–C21): have the emulator or phone running, or let Claude start it.
**You check** (all): open each new screen on the phone next to the prototype (`al-arz-school/index.html` in a browser). Then switch to Arabic and to dark mode once.

| Card | Builds | Extra things to check |
|---|---|---|
| **C13** | Sign in, Forgot/reset, Home, Notifications | Wrong password shows a friendly error. Tapping a notification opens its screen. |
| **C14** | Timetable, Calendar | Monday shows the "Now" lesson (mock time is Mon 16 Nov 2026, 09:41). Days switch with the chips. |
| **C15** | Agenda (read-only), Attendance, Exam timetable | "Add to calendar" opens the phone calendar. |
| **C16** | Homework list and sheet, hand-in | Hand in a photo from the gallery. The status becomes Submitted, and a second hand-in is blocked. |
| **C17** | Grades, subject marks, report cards and PDF | The current term's report card shows the locked countdown. A past one opens its PDF. |
| **C18** | Class materials, viewer, library | Open a PDF and a video. "Save offline" works in airplane mode. |
| **C19** | Conduct notes, School news | Positive and concern notes look different. |
| **C20** | Messages, Chat | Send a message. A fake reply arrives about 2 s later. |
| **C21** | Profile, edit phone, settings, password, help, fees | Toggles flip instantly. Only the phone number is editable. |

#### C22: Student hardening
- **Kickoff:**
  ```
  /start-task C22
  Run design-auditor subagents in parallel (one per module group), then fix the findings here.
  Run the full Detox suite including the empty and errors scenarios. Build the mock-mode release APK.
  ```
- **You do first:** start the emulator and plug in the phone. Turn on TalkBack on the phone for a quick test if you like.
- **Claude does:** the audit and fixes, accessibility and large-font checks, the full Detox run, the APK, and `/code-review`.
- **You check:** install the APK on your phone with no PC connected (`adb install` or send the file). Use the app for 5 minutes as a student would.

### Phase 4: Parent app

#### C23: Parent foundation
- **Kickoff:**
  ```
  /start-task C23
  Scaffold SKL-Frontend-Parent with docs/ANDROID-SETUP.md Part B and the recipe in SKL-Frontend-Student/CLAUDE.md
  (package lb.edu.alarz.skl.parent). Copy configs from the Student app instead of retyping.
  ```
- **You do first:** nothing. The machine is already set up.
- **Claude does:** the Parent app scaffold, the grouped drawer, the child switcher, Parent Home, and the two-child seed.
- **You check:** the Parent app installs **next to** the Student app. Switch between Omar and Maya and Home changes.

#### C24: Parent variants of shared screens
- **Kickoff:** `/start-task C24`. Then add: `Go through every shared screen with the parent account and both children; fix shapes and studentId passing.`
- **You do first:** nothing.
- **Claude does:** wires every shared screen for the parent, handles notifications for the other child, and filters messages by child.
- **You check:** with Maya selected, a notification about Omar switches to Omar ("Now viewing Omar").

| Card | Kickoff | You do first | You check |
|---|---|---|---|
| **C25** Signing and replies | Phase 3 pattern, using `parent-app.html` | nothing | Sign the agenda with your finger and the day turns signed. Acknowledge a report card. Reply to a conduct note. |
| **C26** Fees, checkout, slips | Phase 3 pattern, plus `Payment gateway is still undecided (O-3): use the stub.` | nothing. Tell Claude if the school has picked a gateway. | Pay a fee with the test card and get a receipt. Signing a paid slip adds a fee. |
| **C27** Meetings and documents | Phase 3 pattern | nothing | Book a slot, then rebook with the same teacher (it moves) and cancel. Request a document. |

#### C28: Child profile and Parent hardening
- **Kickoff:** as C22, plus `Also build #40 Child profile and #41 Authorise a person first.`
- **You do first:** the emulator and phone.
- **You check:** the parent APK works on the phone. Add and remove an authorized pickup person.

### Phase 5: Teacher app

#### C29: Teacher foundation, home and classes
- **Kickoff:**
  ```
  /start-task C29
  Scaffold SKL-Frontend-Teacher with docs/ANDROID-SETUP.md Part B and the Student recipe
  (package lb.edu.alarz.skl.teacher). Then build Teacher Home, My classes, Class detail.
  ```
- **You do first:** nothing.
- **You check:** all three apps are installed side by side. Teacher Home shows 4 KPIs and today's classes.

**C30–C37:** use the Phase 3 kickoff pattern with `teacher-app.html`.

| Card | Builds | You check |
|---|---|---|
| **C30** | Roll call | Mark someone Late with minutes and submit. Re-opening the roll call shows it as already submitted. |
| **C31** | Gradebook, assessments, scores, publish, export | Create an assessment. Weights over 100% are refused. Enter scores and publish. |
| **C32** | Report-card checklist, bulletin editor | Write the comments and submit. You can't edit after submitting. |
| **C33** | Homework review, new homework, review submission, redo | Mark a submission. Use "Return for redo" with a reason. |
| **C34** | Class agenda, add entry, lesson log | Log a lesson with "also create homework" and the homework appears. |
| **C35** | Post, manage and hide materials, "seen by" | Post a PDF and hide it. "Seen by" lists the students. |
| **C36** | Teacher conduct notes, new announcement | Schedule an announcement. It shows under "Sent by me" as scheduled. |
| **C37** | Exams, invigilation, swap, reports, support | Request a swap. Exam grading shows "not ready" (open item O-1). |

#### C38: Teacher hardening
- **Kickoff:** as C22, for the Teacher app.
- **You check:** the teacher APK works on the phone.

### Phase 6: Push and the real contract

#### Message to send to the backend team first
Send `Frontend Repos/BACKEND-QUESTIONS.md`. Firebase is done: the file with our three ids arrived on 2026-12-18.

#### C39: Push notifications
- **Kickoff:**
  ```
  /start-task C39
  The Firebase file is Frontend Repos/google-services (6).json.
  ```
- **You do first:** ask the backend team for access to the Firebase project, or for someone who can send test pushes.
- **You check:** Firebase console → Messaging → **Send test message** to your phone's token (Claude shows you where to copy it). Tapping it opens the right screen. You need access to the project, or someone on the backend team sends it for you.

#### C40–C46: the real contract, on mock data
- **Kickoff:** `/start-task C40` (then C41 … C46, one chat each). If the backend team answered some questions, add: `Answers from the backend: Q3 = …, Q8 = …`
- **You do first:** nothing.
- **You check:**

| Card | Check on the phone (mock build) |
|---|---|
| C40 | Sign in, settings, and a wrong password still read well in all three languages |
| C41 | Student app: homework with a teacher's file, calendar, materials, agenda |
| C42 | Parent app: fees (partial and overdue), a slip, a meeting, a document request |
| C43 | Teacher app: homework with a file, a score, the CSV export, an agenda entry |
| C44 | Ask for a swap, then accept one from a colleague |
| C45 | With the missing endpoints switched off: Home opens with its tiles, Help and Reports are gone from the menu, nothing leads to a dead end |
| C46 | Splash, lessons, notification filters, announcement detail |

### Phase 7: Live integration

#### C47–C51: go live
- **Kickoff:**
  ```
  /start-task C47
  Gateway: <url>. Test accounts: student <email>, parent <email> (two children), teacher <email>. I'll type the passwords myself.
  ```
- **You do first:** get the gateway URL and the accounts (Q2). For a local backend and the phone: `adb reverse tcp:5000 tcp:5000`.
- **You check:** use the app with real data. Attach the test report to the tracker task.

### Phase 8: Testing and release

#### C52–C54: audit, security, Android versions
- **Kickoff:** `/start-task C52`, then C53, then C54.
- **You do first:** C54 needs one or two more system images (Claude gives the commands). Only one emulator runs at a time.
- **You check:** use all three apps in Arabic and dark mode for a few minutes.

#### C55: signed release and tracker close-out
- **Kickoff:** `/start-task C55`
- **You do first:** choose the keystore passwords and where to back the keystores up. A lost keystore means the app can't be updated.
- **You check:** install the three signed APKs, then go through the tracker with Claude and set every task except P76 and P79 to Complete.

---

### Waiting on the backend

#### C56: the 7 pending endpoints
- **Kickoff:** only when the backend says some are ready:
  ```
  /start-task C56
  The backend has finished: <list>. The updated docs are in APIs_INFO/.
  ```
- **You do first:** replace the files in `APIs_INFO/` with the new version.
- **You check:** Home, badges, class agenda with signatures, and editing and deleting an assessment, with a real account.

---

## 8. Memory layers (who remembers what)
| Layer | Holds | Updated by |
|---|---|---|
| `CLAUDE.md` (root, shared, each app) | Standing rules and the map | rarely, when a rule changes |
| `PLAN.md` | Cards and their status | `/end-task` |
| `PROGRESS.md` | What happened, where we are, blockers | `/end-task` (every chat) |
| `DECISIONS.md` | Why we chose X | whenever a decision is made |
| `ANDROID-SETUP.md` | How to set up, run and fix the Android toolchain | whenever a new fix is found |
| Claude auto-memory | Your preferences and how you like to work | Claude, when you give feedback |
| Git history | Exact code changes | commits |
