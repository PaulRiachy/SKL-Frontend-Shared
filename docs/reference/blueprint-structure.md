# Blueprint §4–5: screens to design, Figma and RN folder structure

> Extracted in C02 from `Docs/SKL Frontend Design Blueprint v1.0.pdf` (pdftotext -layout). The PDF is the authority; fix this extract if it disagrees.

## 4. Screens to design (79)

```text

The 79 screens and sheets of the combined spec (section 5.4 there). Shared screens are designed once with role variants; the
roles column says which variants are needed.

# Screen                             Type    Roles       # Screen                    Type    Roles
Shared screens                                           40 Child profile            screen  P
01 Sign in                           screen  SPT         41 Authorise a person       sheet   P
02 Forgot / reset password           sheet   SPT         42 Permission slips         screen  P
03 Switch workspace                  screen  multi-role  43 Sign a permission slip   sheet   P
04 Home                              screen  SPT         44 Parent–teacher meetings  screen  P
05 Notifications                     screen  SPT         45 Book a slot              sheet   P
06 Timetable                         screen  SPT         46 Document requests        screen  P
07 Calendar                          screen  SPT         47 New document request     sheet   P
08 Messages                          screen  SPT         Teacher-only screens
09 Chat                              screen  SPT         48 My classes               screen T
10 School news                       screen  SPT         49 Class detail             screen T
11 New announcement                  sheet   T           50 Roll call                screen T
12 Homework                          screen  SP          51 Gradebook                screen T
13 Homework sheet                    sheet   SP          52 Student term breakdown   sheet T
14 Grades                            screen  SP          53 New / edit assessment    sheet T
15 Subject marks                     sheet   SP          54 Assessment detail        screen T
16 Report cards                      screen  SP          55 Edit a score             sheet T
17 Report card                       screen  SP          56 Report-card checklist    screen T
18 Acknowledge report card           sheet   P           57 Bulletin editor          screen T
19 Exam timetable                    screen  SPT         58 Homework review          screen T
20 Conduct notes                     screen  SP          59 New homework             sheet T
21 Reply to a conduct note           sheet   P           60 Homework detail          screen T
22 Agenda                            screen  SP          61 Review a submission      sheet T
23 Sign the agenda                   sheet   P           62 Class agenda             screen T
24 View signature                    sheet   P           63 Add agenda entry         sheet T
25 Attendance                        screen  SP          64 Signature detail         sheet T
26 Excuse a late arrival or absence  sheet   P           65 Lesson log               screen T
27 Class materials                   screen  SPT         66 Log lesson               sheet T
28 Material viewer                   screen  SPT         67 Post a material          sheet T
29 Library                           screen  S           68 Manage a material        sheet T
30 Fees                              screen  SP          69 Seen by students         sheet T
31 Checkout                          sheet   P           70 Conduct notes (teacher)  screen T
32 Payment history and receipt       sheet   SP          71 New conduct note         sheet T
33 Profile                           screen  SPT         72 My invigilation          screen T
34 Edit profile                      sheet   SPT         73 Upload exam paper        sheet T
35 Settings                          screen  SPT         74 Swap request             sheet T
36 Change password                   sheet   SPT         75 Exams                    screen T
37 Help & support    screen  SPT  76 Create exam              sheet T
38 Contact support   sheet   T    77 Exam detail and publish  screen T
Parent-only screens               78 Exam grading             screen T
39 Child switcher    sheet P      79 Reports                  screen T
```

## 5. Folder structure

```text

5.1 Figma

SKL Mobile · Design System (library file)            SKL Mobile · Screens         (uses the library)

├─ 00 Cover & changelog                              ├─ 01 Shared (one frame per role variant)

├─ 01 Foundations                                    ├─ 02 Student

│ ├─ Colour (Variables: light / dark × student / parent / t├e─ac0h3erP)arent

│ ├─ Typography (Latin, Arabic)                      ├─ 04 Teacher

│ ├─ Spacing · Radius · Elevation                    ├─ 05 Flows (prototypes: sign in → home,

│ ├─ Icons                                           │                        hand in, sign agenda, pay, roll call)

│ └─ Motion notes                                    ├─ 06 Arabic (RTL) versions

├─ 02 Primitives                                     ├─ 07 Dark versions

├─ 03 Navigation                                     └─ 99 Archive (source screens for reference)

├─ 04 Inputs & actions

├─ 05 Data display                                   Naming

├─ 06 Overlays & feedback                               Component: StatusBadge

├─ 07 Domain components                                 Variants: Tone=danger, Size=S

└─ 08 Patterns (lists, forms, sheets, empty states)     Screen:               P-12 Homework · Parent · Light · EN
5.2 React Native repository

skl-mobile/                                                One component

├─ app.json · package.json · tsconfig.json                 components/primitives/StatusBadge/

├─ babel.config.js · metro.config.js                       ├─ StatusBadge.tsx

├─ assets/                                                 ├─ StatusBadge.styles.ts

│ ├─ fonts/     PlusJakartaSans, IBMPlexSansArabic         ├─ StatusBadge.stories.tsx

│ ├─ icons/     svg (generated components)                 ├─ StatusBadge.test.tsx

│ └─ images/    logo, cedar, empty-state art               └─ index.ts

├─ .storybook/  React Native Storybook

├─ e2e/         Detox flows

└─ src/                                                    features/
                                                           ├─ auth/
├─ app/                                                    ├─ workspace/       sign in, forgot, reset
                                                           ├─ home/            switch, child switcher
│ ├─ App.tsx

│ ├─ providers/ Query, Theme, I18n, Auth, Push

│ └─ navigation/                                           ├─ timetable/
                                                           ├─ calendar/
│            ├─ RootNavigator.tsx                          ├─ notifications/
                                                           ├─ messaging/
│            ├─ AuthStack.tsx

│            ├─ WorkspaceSwitch.tsx                                            messages, chat

│            ├─ StudentDrawer.tsx                          ├─ news/
                                                           ├─ homework/
│            ├─ ParentDrawer.tsx                           ├─ grades/
                                                           ├─ report-cards/
│            ├─ TeacherDrawer.tsx                          ├─ exams/

│            ├─ linking.ts     push → screen

│            └─ routes.ts      typed route names                               exam timetable, invigilation,

├─ theme/                                                  │                   teacher exams
                                                           ├─ attendance/      student view, excuse, roll call
│ ├─ tokens.ts                 generated from Figma        ├─ agenda/          agenda, signature, lesson log
                                                           ├─ materials/       list, viewer, library, post
│ ├─ roleThemes.ts             student / parent / teacher  ├─ conduct/

│ ├─ typography.ts · spacing.ts · shadows.ts

│ └─ ThemeProvider.tsx useTheme()

├─ components/              shared UI (section 7)          ├─ fees/            fees, checkout, receipt
│ ├─ primitives/
│ ├─ navigation/                                           ├─ parent-services/ slips, meetings, documents
│ ├─ inputs/
                                                           ├─ profile/         profile, child profile, pickups

                                                           ├─ settings/        settings, password, help

│ ├─ data-display/                                         └─ teacher/         classes, gradebook, reports

│ ├─ overlays/

│ ├─ feedback/

│ └─ domain/                used by 2+ features            One feature

├─ features/                one folder per module          features/homework/

├─ api/                                                    ├─ screens/

│ ├─ client.ts              fetch, auth header, refresh    │ ├─ HomeworkScreen.tsx

│ ├─ generated/             types from OpenAPI             │ ├─ HomeworkSheet.tsx

│ ├─ queryKeys.ts                                          │ ├─ HomeworkReviewScreen.tsx (teacher)

│ ├─ files.ts               POST /files, signed links      │ └─ SubmissionReviewSheet.tsx (teacher)

│ └─ signalr.ts             /hubs/chat                     ├─ components/ HomeworkCard, FeedbackBlock

├─ i18n/ index.ts · en.json · ar.json · fr.json            ├─ api.ts         useHomework(), useHandIn() …

├─ store/ mmkv.ts · secureSession.ts · offlineIndex.ts ├─ types.ts

├─ hooks/ useRole · useActiveChild · useBadges · useNow └─ __tests__/

└─ utils/ dates (Asia/Beirut) · format · rtl

Rules. A component lives in features/x/components while only one feature uses it; it moves to src/components/domain
when a second feature needs it. Screens never call fetch : they use the hooks in the feature's api.ts . Shared screens
(Home, Timetable, Messages…) are one file that reads useRole() for role differences, not one file per role.
```
