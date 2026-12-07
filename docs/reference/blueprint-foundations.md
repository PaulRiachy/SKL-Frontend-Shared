# Blueprint §1–3: planning, design foundations (tokens, type, RTL, dark mode), unification

> Extracted in C02 from `Docs/SKL Frontend Design Blueprint v1.0.pdf` (pdftotext, tables rebuilt by hand). Text marked *(inferred)* is not in the PDF. The PDF is the authority; fix this extract if it disagrees.

**Gaps for C04 Theme:** the blueprint gives no value for `onAccent`, for the `…Soft` status tints, for dark-mode accent hex values (only "lightened 8 %") or for Arabic line heights ("same sizes +1").


React Native app for Students, Parents and Teachers.
Components, folder structure and planning for the mobile app's designers and frontend developers.
Version 1.0 · 7 December 2026 · based on the Combined App & API Specification v2.0

| 67 | 79 | 3 | 3 |
|---|---|---|---|
| components | screens & sheets | role themes | languages (EN · AR · FR) |

The three source documents were designed separately and look like three different apps: the student screens in teal with a rounded geometric font, the parent screens in orange, the teacher screens in purple with Roboto. The combined spec made them one React Native app with three role navigators. This blueprint turns them into one design system: shared components, one theme per role.

In the component pages, the pink outline marks the component on a screenshot; the rest of the screen is dimmed. Screenshots come from the three source documents and the six new drawer screenshots; the loading, error, empty, offline and toast screens are examples drawn for this blueprint. The numbered orange markers and dashed boxes inside some screenshots belong to the source documents.

**Contents**
1. General planning: goals, phases, roles and responsibilities, workflow, definition of done
2. Design foundations: role themes, colour, type, spacing, icons, motion, RTL, dark mode, accessibility
3. Unifying the three source designs (what changes)
4. Screens to design (79)
5. Folder structure: Figma files and the React Native repository
6. Component index
7. Component catalogue (67 components, each highlighted on a screenshot)

## 1. General planning

### 1.1 Goals

- One design system for all three roles: the same component in every role, only the accent colour changes.
- Design and code use the same names. The Figma component `StatusBadge` is `src/components/primitives/StatusBadge` in code, with the same variants and props.
- Built for three languages, including Arabic right-to-left, and for light and dark appearance from the first component.
- Screens follow the combined spec. No screen asks for data the API does not return; decisions (phone-only edit, no report-card preview, card-only payments, teachers-only messaging) are designed in, not added later.

### 1.2 Phases (suggested; 2 designers + 2–3 React Native developers)

| Phase | When | What |
|---|---|---|
| 0 · Audit | Week 1 | Inventory the three source designs, list differences (section 3), agree on role themes. |
| 1 · Foundations | Weeks 1–2 | Tokens in Figma and in `src/theme`; fonts; icon set; RTL and dark rules. |
| 2 · Components | Weeks 2–5 | Catalogue in section 7, in priority order (1.3). Storybook story per component. |
| 3 · Screens | Weeks 3–9 | By module, in the order of 1.4, as soon as their components exist. |
| 4 · Review | Weeks 8–10 | RTL, dark, accessibility, usability with parents and teachers; fixes. |

Phases overlap: a module's screens start once the components it needs are approved.

### 1.3 Component priority

| Priority | Components | Why first |
|---|---|---|
| P1 | Text styles, Button, IconButton, TextField, Card, ListGroup + ListRow, StatusBadge, SubjectAvatar, ScreenHeader, BottomSheet, States (empty, loading, error) | Used on almost every screen. |
| P2 | HomeHero, IdentityCard, KpiTile, QuickAccessGrid, DrawerMenu, RoleCard, ChildCard, FilterChips, SegmentedControl, SectionHeader, HeroCard, Callout, Toggle | Sign-in, Home and navigation for all roles. |
| P3 | Domain components (homework, grades, agenda, materials, conduct, messaging, fees) and their inputs (AttachmentDropzone, WeekStrip, DayChips, SignaturePad, ChatComposer) | Built with the module that needs them. |
| P4 | Teacher-only: AttendanceStatusPicker, RollCallRow, score entry, gradebook table; parent-only: SlotGrid | Teacher and parent modules come later in 1.4. |

### 1.4 Screen delivery order

| # | Module | Screens (numbers from section 4) |
|---|---|---|
| 1 | Access and navigation | Sign in, Forgot password, Switch workspace, Home (3 roles), Drawer, Child switcher, Notifications |
| 2 | Daily school life | Timetable, Calendar, Agenda, Attendance, Exam timetable |
| 3 | Learning | Homework + sheet, Grades + subject marks, Report cards, Class materials, Material viewer, Library, Conduct notes |
| 4 | Communication | Messages, Chat, School news |
| 5 | Account | Profile, Edit profile, Settings, Change password, Help & support |
| 6 | Parent services | Sign agenda, Excuse, Acknowledge report card, Conduct reply, Fees + Checkout + Receipt, Permission slips, Meetings, Document requests, Child profile, Authorise a person |
| 7 | Teacher tools | My classes, Class detail, Roll call, Gradebook, Assessments, Report-card checklist and bulletin, Homework review, Class agenda, Lesson log, Materials (post, manage, seen by), Conduct, Invigilation, Exams, Reports |

### 1.5 Roles and responsibilities

| Who | Owns |
|---|---|
| Lead designer | Foundations, Figma library, component approval, consistency across roles. |
| Product designer(s) | Screens per module, flows and prototypes, RTL and dark variants of each screen. |
| Frontend lead (React Native) | Theme and tokens in code, folder structure, Storybook, review of every component against Figma. |
| Frontend developers | Components and screens, API integration with TanStack Query, tests. |
| Product owner | Approves screens against the combined spec decisions. |

### 1.6 Workflow

1. The designer builds the component in the Figma library with every variant and state from section 7, in EN and AR, light and dark.
2. Review with the frontend lead (30 min, twice a week): names, props, states. The status becomes *Ready for dev* in Figma.
3. The developer builds it in `src/components/…` with a Storybook story showing the same variants; screenshots compared side by side.
4. Screens are designed only from library components. A new pattern on a screen goes back to step 1 first.
5. Tokens change only in Figma Variables; they are exported (Tokens Studio JSON) to `src/theme/tokens.ts` by a script, never edited by hand.

### 1.7 Definition of done (component)

| # | Criterion |
|---|---|
| 1 | All variants and states listed in section 7, in light and dark, in LTR and RTL. |
| 2 | Uses tokens only (no raw hex, no magic numbers). |
| 3 | Accessible: label, role, 44 × 44 pt touch area, contrast 4.5:1 for text, works with font scaling up to 200 % and with VoiceOver / TalkBack. |
| 4 | Storybook story and a render test; Figma link in the component's header comment. |

## 2. Design foundations

### 2.1 Role themes

One theme per role. Only `accent`, `accentSoft` and `onAccent` change; every other token is shared. Users with several roles see the theme of the active workspace.

| Role | accent | accentSoft | onAccent |
|---|---|---|---|
| Student | `#0F9D8F` | `#E6F5F3` | *(not specified)* |
| Parent | `#E8663D` | `#FDEEE8` | *(not specified)* |
| Teacher | `#5B4BDB` | `#EEECFC` | *(not specified)* |

Dark mode: role accents stay the same hue, lightened 8 % in dark for contrast (2.7). The blueprint gives no explicit dark hex values for accents.

### 2.2 Colour tokens

| Token | Light | Dark | Usage |
|---|---|---|---|
| `bg` | `#F3F6F6` | `#0F1417` | Screen background *(inferred from name)* |
| `surface` | `#FFFFFF` | `#1A2126` | Cards, sheets *(inferred; Card is "white", C33)* |
| `text` | `#16202A` | `#EEF2F4` | Primary text *(inferred)* |
| `textMuted` | `#6B7680` | `#9AA6B0` | Secondary text *(inferred)* |
| `border` | `#E5EAEE` | `#2A333A` | Borders/dividers; in dark, borders replace shadows (2.4) |
| `success` | `#1F9D55` | `#3DBE75` | Status: StatusBadge tone success (C29) |
| `warning` | `#C7781A` | `#E39A3E` | Status: StatusBadge tone warning (C29) |
| `danger` | `#D64545` | `#F06A6A` | Status: StatusBadge tone danger (C29) |
| `info` | `#1D6FB8` | `#5AA2E6` | Status: StatusBadge tone info (C29) |

Each status colour also has a …Soft tint for badge backgrounds (values not specified).

Subject colours (Arabic purple, French blue, Maths teal…) come from the subject list in the CMS and are used only in SubjectAvatar, progress bars and calendar dots.

### 2.3 Typography

| Style | Size (px) | Line height (px) | Weight | Extra |
|---|---|---|---|---|
| `display` | 32 | 38 | 800 | |
| `title1` (header) | 22 | 28 | 800 | |
| `title2` (card title) | 18 | 24 | 700 | |
| `body` | 15 | 22 | 500 | |
| `bodySmall` | 13 | 18 | 500 | |
| `caption` | 12 | 16 | 500 | |
| `overline` | 11 | 14 | 700 | caps, +6 % letter spacing |

| Script | Font | Notes |
|---|---|---|
| Latin | Plus Jakarta Sans (as in the student screens) | |
| Arabic | IBM Plex Sans Arabic | same sizes +1 |

Numbers use tabular figures in grades, fees and times. Teacher screens move from Roboto to the shared fonts.

### 2.4 Spacing, radius, elevation

| Category | Values |
|---|---|
| Spacing | 4 · 8 · 12 · 16 · 20 · 24 · 32 (screen padding 16; card padding 16) |
| Radius | 8 badges · 12 inputs, small tiles · 16 buttons · 20 cards · 28 sheets |
| Elevation | card: y 2 blur 8 at 6 % · header: y 4 blur 12 at 10 % · sheet: y −4 blur 24 at 16 %. Dark: borders instead of shadows. |

| Radius token | px | Used for |
|---|---|---|
| badge | 8 | badges |
| input | 12 | inputs, small tiles |
| button | 16 | buttons |
| card | 20 | cards |
| sheet | 28 | sheets |

| Elevation | y | blur | opacity |
|---|---|---|---|
| card | 2 | 8 | 6 % |
| header | 4 | 12 | 10 % |
| sheet | −4 | 24 | 16 % |

### 2.5 Icons, imagery, motion

| Topic | Rule |
|---|---|
| Icons | One outline set at 1.75 px stroke, 24 px grid (Tabler or Lucide), rendered with `react-native-svg`. Icon keys match the CMS quick-access and drawer config, so the CMS can only choose icons the app has. |
| Avatars | Initials on a colour circle (people) or subject code on the subject colour (rounded square). Photos only for students and staff when the school provides them. |
| Motion | 200 ms ease-out for press and chips; 280 ms spring for sheets; no motion when the system "reduce motion" is on. Skeletons pulse at 1.2 s. |
| Haptics | Light impact on toggle, hand-in success, signature saved; error notification haptic on failed submit. |

### 2.6 Arabic and right-to-left

| Rule | Detail |
|---|---|
| Language switch | Language is chosen on the device (decision): switching to Arabic calls `I18nManager.forceRTL(true)` and restarts the app. |
| Logical sides | Design every screen in Arabic too: use logical sides (start / end) in Figma Auto Layout and `marginStart` / `paddingEnd` in code; never left / right. |
| Mirror | Mirror direction icons (back, chevrons, send). |
| Never mirror | Clocks, media controls, numbers, phone numbers, codes (ARZS-1041) or the checkmark. |
| Mixed text | Mixed text (Arabic lesson title on an English screen, as in the agenda screenshot) keeps its own direction inside the row. |
| French | Allow 30 % longer French labels and check two-line wrapping on tiles and buttons. |

### 2.7 Dark mode

| Rule | Detail |
|---|---|
| Setting | Appearance (Light / Dark / System) is a device setting in Settings. |
| Coverage | Every component is delivered in both. |
| Accents | Role accents stay the same hue, lightened 8 % in dark for contrast. |
| Heroes | Hero headers keep the accent fill. |
| Elevation | Dark: borders instead of shadows (2.4). |

### 2.8 Device targets

| Topic | Rule |
|---|---|
| Frames | Design at 390 × 844 (iPhone 14/15). Check 360 × 780 (small Android) and 430 × 932 (large). Tablets run the phone layout centred, max width 600. |
| Safe areas | Respect notch and home indicator; sheets add the bottom inset under the footer buttons. |
| Platforms | One design for iOS and Android; system back on Android closes sheets first, then goes back. |

## 3. Unifying the three source designs

What the designers change when they rebuild the source screens in the shared system.

| Topic | In the sources | In the blueprint |
|---|---|---|
| Look per role | Student teal, rounded geometric font; parent orange; teacher purple with Roboto and smaller type. | One component set and type scale; only the accent changes (2.1). |
| Headers | Different heights and title sizes per document. | One ScreenHeader (C01) with menu / back / subtitle / contact variants. |
| Status colours and words | "Returned" vs "Marked", "SUBMITTED_ON_TIME", Positive / Concern / Warning in different colours. | Status values from the combined spec; one StatusBadge mapping (see C29). |
| Edit profile | Name, email and phone editable (student and teacher screenshots). | Phone only; name and email shown read-only with a "managed by the school" hint. |
| Report card before release | "Preview (demo)" button. | Removed; locked card with countdown and "Notify me" (local). |
| Language and appearance | Teacher: language screen with CMS reload; student: saved on the server. | Device-only pickers in Settings; Arabic restarts the app in RTL. |
| Contacts in Messages | Parent spec lists Administration and Finance Office. | Teachers only; school contact goes to Help & support. |
| Checkout | Parent spec offers bank transfer, OMT, Whish Money, cash. | Card only, with a note: other methods are recorded by the Finance Office. |
| Homework hand-in | Replace / re-upload in places. | One hand-in; the teacher can "Return for redo" (status back to To do with the reason shown). |
| Viewer screens | Four separate student viewers. | One viewer with four renderers (C60). |
| Duplicated screens | Timetable Tuesday, scrolled Home and Settings pages, signed Agenda day. | Not drawn as separate screens; they are states of the same screen. |
| Drawer | Parent drawer has group labels; student and teacher do not. Teacher has "Inbox & announcements" and no Notifications entry. | Group labels for every role (from the CMS). Teacher: Messages, School news and Notifications. "Switch workspace" row for users with several roles (C08). |
| Loading and errors | Not shown in any source. | Skeletons, full-screen and inline errors, empty states, offline banner and toasts in one style (C47–C51). |
| Annotations | Numbered markers and dashed boxes on the parent and teacher screenshots. | Not part of the UI; use Figma Dev Mode annotations instead. |
