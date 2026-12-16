# Blueprint §6–7: component library C01–C67

> Extracted in C02 from `Docs/SKL Frontend Design Blueprint v1.0.pdf` (pdftotext, tables rebuilt by hand). Text marked *(inferred)* is not in the PDF. The PDF is the authority; fix this extract if it disagrees.


All components are built in Phase 2 · Components (weeks 2–5), in the priority order of §1.3. "Priority" values marked *(inferred)* are not named in §1.3 and were assigned from the component's folder or a related component.

Catalogue intro: Each component is outlined in pink on a source screenshot. The table lists where it is used, the variants and states to design, and the props the developer will implement. Some screenshots show the source's old behaviour; where a decision changes it, the Notes row says so.

Coverage check: all 67 ids (C01–C67) are in both the §6 index and the §7 catalogue. C26 and C53 are present in both; the layout text only splits their index rows.

## Navigation & layout

### C01 ScreenHeader
- **Group:** Navigation & layout · **Path:** src/components/navigation/ScreenHeader/ · **Priority:** P1
- **Used on:** Every screen except Home and the material viewer
- **Props:** `title`, `subtitle?`, `leading: 'menu' | 'back'`, `actions?: IconButton[]`, `avatar?`
- **Variants:** menu (drawer root) · back (stack screens) · with subtitle (Agenda: class and week) · contact (Chat: avatar + name + role)
- **States:** default · scrolled (shadow) · RTL (icons mirrored)
- **Behaviour / a11y / RTL notes:** Colour = role accent (student teal, parent orange, teacher purple). Rounded bottom corners 20 px.
- **Source screenshot:** Student blueprint · image s006

### C02 HomeHero
- **Group:** Navigation & layout · **Path:** src/components/navigation/HomeHero/ · **Priority:** P2
- **Used on:** Home (all roles)
- **Props:** `date`, `greeting`, `identity: IdentityCard`, `kpis: KpiTile[]`, `onLanguage`, `onBell`, `badge`
- **Variants:** student · parent (child card with Switch) · teacher (4 KPIs)
- **States:** default · loading (skeleton KPIs)
- **Behaviour / a11y / RTL notes:** Decorative cedar shape in the background; keep it under 10 % opacity so the text keeps 4.5:1 contrast.
- **Source screenshot:** Student blueprint · image s004

### C03 IconButton
- **Group:** Navigation & layout · **Path:** src/components/primitives/IconButton/ · **Priority:** P1
- **Used on:** Headers (menu, language, bell, search, add, calendar, mark all read)
- **Props:** `icon`, `label?`, `badge?: number`, `onPress`, `accessibilityLabel` (required)
- **Variants:** filled-translucent (on accent) · outline (on white) · pill with label (language 'EN')
- **States:** default · pressed · disabled · with badge (1–99, '99+')
- **Behaviour / a11y / RTL notes:** Hit area at least 44 × 44 pt even when the icon is smaller.
- **Source screenshot:** Student blueprint · image s004

### C04 IdentityCard
- **Group:** Navigation & layout · **Path:** src/components/navigation/IdentityCard/ · **Priority:** P2
- **Used on:** Home hero (student, parent), Settings header
- **Props:** `initials | photo`, `name`, `line2`, `actionLabel`, `onAction`
- **Variants:** student (Profile button) · parent (Switch button) · teacher (Profile)
- **States:** default · pressed
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s004

### C05 QuickAccessGrid
- **Group:** Navigation & layout · **Path:** src/components/navigation/QuickAccessGrid/ · **Priority:** P2
- **Used on:** Home (all roles)
- **Props:** `items: {key, icon, label, badge?}[]` (from CMS), `onPress(key)`
- **Variants:** 4 columns × 2 rows per page, horizontal pager with dots
- **States:** default · tile pressed · tile with badge · loading
- **Behaviour / a11y / RTL notes:** Order, labels and visibility come from `GET /cms/config`; never hard-code the list.
- **Source screenshot:** Student blueprint · image s004

### C06 RoleCard
- **Group:** Navigation & layout · **Path:** src/components/navigation/RoleCard/ · **Priority:** P2
- **Used on:** Switch workspace
- **Props:** `role`, `title`, `subtitle`, `active`, `onPress`
- **Variants:** active (green chip) · inactive (chevron)
- **States:** default · pressed · active
- **Behaviour / a11y / RTL notes:** Avatar colour = the role's accent.
- **Source screenshot:** Teacher spec · image t008

### C07 ChildCard
- **Group:** Navigation & layout · **Path:** src/components/navigation/ChildCard/ · **Priority:** P2
- **Used on:** Child switcher sheet (parent)
- **Props:** `child: {name, class, number, attendanceToday, average}`, `selected`, `onPress`
- **Variants:** selected · not selected
- **States:** default · selected · pressed
- **Behaviour / a11y / RTL notes:** Selected uses the parent accent tint; the other children are neutral.
- **Source screenshot:** Parent spec · image p014

### C08 DrawerMenu
- **Group:** Navigation & layout · **Path:** src/components/navigation/DrawerMenu/ · **Priority:** P2
- **Used on:** All roles (opened from the header menu button; Android back closes it)
- **Props:** `groups: {label?, items: {key, icon, label, badgeKey?}[]}[]` (from `GET /cms/config` sidebar), `activeKey`, `badges`, `onSelect`
- **Variants:** student · parent · teacher (role accent in the header and the active item); scrolls when the list is longer than the screen
- **States:** open · closing · scrolled (header stays fixed)
- **Behaviour / a11y / RTL notes:** Unify: the parent drawer has group labels (Academics, Communication, School life, Account), the student and teacher drawers do not. Use group labels for every role, driven by the CMS. Teacher 'Inbox & announcements' becomes Messages and School news (decision: inbox split), and Notifications is added. Multi-role users get a 'Switch workspace' row above Settings.
- **Source screenshot:** Teacher-Drawer-One.png · Student-Drawer-One.png · Parent-Drawer-One.png

### C09 DrawerHeader
- **Group:** Navigation & layout · **Path:** src/components/navigation/DrawerHeader/ · **Priority:** P2 *(inferred, part of DrawerMenu)*
- **Used on:** Top of the drawer (all roles)
- **Props:** `initials | photo`, `name`, `line2`
- **Variants:** student (class · school) · parent (Parent · n children · school) · teacher (subject · school)
- **States:** default
- **Behaviour / a11y / RTL notes:** Accent fill with the cedar watermark, like the Home hero.
- **Source screenshot:** Parent-Drawer-One.png

### C10 DrawerItem
- **Group:** Navigation & layout · **Path:** src/components/navigation/DrawerItem/ · **Priority:** P2 *(inferred, part of DrawerMenu)*
- **Used on:** Drawer rows
- **Props:** `icon`, `label`, `badge?`, `active?`, `onPress`
- **Variants:** default · active (accent-soft fill, accent icon and text) · with badge (count, accent) · destructive (Log out)
- **States:** default · pressed · active
- **Behaviour / a11y / RTL notes:** Badge counts come from `GET /badges` (agenda, messages, notifications, slips…), never computed on the phone.
- **Source screenshot:** Parent-Drawer-One.png

### C11 DrawerSection
- **Group:** Navigation & layout · **Path:** src/components/navigation/DrawerSection/ · **Priority:** P2 *(inferred, part of DrawerMenu)*
- **Used on:** Groups inside the drawer
- **Props:** `label?`, `children`
- **Variants:** with label (caps overline) · divider only (before Settings / Help)
- **States:** —
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Parent-Drawer-Two.png

### C12 DrawerFooter (Log out)
- **Group:** Navigation & layout · **Path:** src/components/navigation/DrawerFooter/ · **Priority:** P2 *(inferred, part of DrawerMenu)*
- **Used on:** Bottom of the drawer (all roles)
- **Props:** `onLogout`
- **Variants:** Log out in danger colour, above the safe area
- **States:** default · pressed · confirming (dialog)
- **Behaviour / a11y / RTL notes:** Log out asks for confirmation, then calls `POST /auth/logout` and clears local data; language and appearance stay on the device.
- **Source screenshot:** Student-Drawer-Two.png

## Inputs & actions

### C13 Button
- **Group:** Inputs & actions · **Path:** src/components/primitives/Button/ · **Priority:** P1
- **Used on:** Sheets and forms (Submit, Save changes, Sign, Pay now, Cancel)
- **Props:** `label`, `variant`, `icon?`, `loading?`, `disabled?`, `onPress`
- **Variants:** primary (accent fill) · secondary (grey) · inverse (white on accent hero) · destructive (red text) · full width
- **States:** default · pressed · disabled · loading (spinner, label kept)
- **Behaviour / a11y / RTL notes:** Height 56 pt, radius 16. One primary button per screen or sheet.
- **Source screenshot:** Student blueprint · image s009

### C14 TextField
- **Group:** Inputs & actions · **Path:** src/components/primitives/TextField/ · **Priority:** P1
- **Used on:** Edit profile, sign in, excuse note, slip name, document request
- **Props:** `label`, `value`, `onChange`, `placeholder?`, `error?`, `helper?`, `readOnly?`
- **Variants:** text · email · phone · password (show/hide) · read-only
- **States:** default · focused · error · read-only (grey fill, lock icon)
- **Behaviour / a11y / RTL notes:** Decision: in Edit profile only the phone is editable; name and email use the read-only variant (the source screenshot shows them editable).
- **Source screenshot:** Student blueprint · image s038

### C15 TextArea
- **Group:** Inputs & actions · **Path:** src/components/primitives/TextArea/ · **Priority:** P1/P3 *(inferred; not named in 1.3)*
- **Used on:** Note to the teacher, excuse note, conduct reply, chat composer (multiline)
- **Props:** `label`, `value`, `maxLength` (500 / 1000), `placeholder`
- **Variants:** optional · required · with counter
- **States:** default · focused · error · counter near limit
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Parent spec · image p018

### C16 SignaturePad
- **Group:** Inputs & actions · **Path:** src/components/inputs/SignaturePad/ · **Priority:** P3
- **Used on:** Sign the agenda, sign a permission slip
- **Props:** `onChange(pngFile)`, `onClear`, `height`
- **Variants:** empty (placeholder line) · drawn · cleared
- **States:** empty · drawing · filled · disabled
- **Behaviour / a11y / RTL notes:** Exports a PNG uploaded with `POST /files` (purpose signature). Haptic: light impact on signature saved (2.5).
- **Source screenshot:** Parent spec · image p018

### C17 Checkbox
- **Group:** Inputs & actions · **Path:** src/components/primitives/Checkbox/ · **Priority:** P3 *(inferred; not named in 1.3)*
- **Used on:** I have read today's agenda, consent on slips and report-card acknowledgement
- **Props:** `checked`, `label`, `onChange`
- **Variants:** single with label
- **States:** unchecked · checked · disabled
- **Behaviour / a11y / RTL notes:** Checkmark is never mirrored in RTL (2.6).
- **Source screenshot:** Parent spec · image p018

### C18 Toggle
- **Group:** Inputs & actions · **Path:** src/components/primitives/Toggle/ · **Priority:** P2
- **Used on:** Settings (notification switches, Face ID)
- **Props:** `value`, `onChange`, `disabled`
- **Variants:** inside a SettingsRow
- **States:** on · off · disabled · saving
- **Behaviour / a11y / RTL notes:** Optimistic: flips at once, flips back with a toast if `PATCH /me/preferences` fails. Haptic: light impact on toggle (2.5).
- **Source screenshot:** Student blueprint · image s036

### C19 AttachmentDropzone
- **Group:** Inputs & actions · **Path:** src/components/inputs/AttachmentDropzone/ · **Priority:** P3
- **Used on:** Hand in homework, excuse (doctor's note), report a support issue
- **Props:** `accept: image | pdf`, `maxFiles`, `onPick` (camera, photos, files)
- **Variants:** empty · with files (thumbnails + remove) · uploading (progress) · error
- **States:** empty · uploading · done · too large (10 MB) · wrong type
- **Behaviour / a11y / RTL notes:** Photos compressed to about 2 MB before upload.
- **Source screenshot:** Student blueprint · image s009

### C20 ChatComposer
- **Group:** Inputs & actions · **Path:** src/components/inputs/ChatComposer/ · **Priority:** P3
- **Used on:** Chat
- **Props:** `value`, `onChange`, `onSend`
- **Variants:** empty (send disabled) · typing · sending
- **States:** default · disabled · sending · rate limited
- **Behaviour / a11y / RTL notes:** Sends with an Idempotency-Key so a retry never doubles a message. Send icon is mirrored in RTL (2.6).
- **Source screenshot:** Student blueprint · image s031

### C21 FilterChips
- **Group:** Inputs & actions · **Path:** src/components/primitives/FilterChips/ · **Priority:** P2
- **Used on:** Homework, materials subjects, conduct, notifications
- **Props:** `options: {key, label, count?}[]`, `value`, `onChange`
- **Variants:** single select · scrollable row
- **States:** selected · unselected · pressed
- **Behaviour / a11y / RTL notes:** Filtering happens on the phone; no request.
- **Source screenshot:** Student blueprint · image s008

### C22 SegmentedControl
- **Group:** Inputs & actions · **Path:** src/components/primitives/SegmentedControl/ · **Priority:** P2
- **Used on:** Exam timetable (Day by day / Completed), Class materials (By lesson / Revision / Textbooks), Gradebook tabs
- **Props:** `segments`, `value`, `onChange`
- **Variants:** 2 or 3 segments
- **States:** selected · unselected
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s016

### C23 DayChips
- **Group:** Inputs & actions · **Path:** src/components/inputs/DayChips/ · **Priority:** P3
- **Used on:** Timetable
- **Props:** `days`, `value`, `onChange`
- **Variants:** Mon–Fri
- **States:** selected · today · default
- **Behaviour / a11y / RTL notes:** Default selection = today (Asia/Beirut).
- **Source screenshot:** Student blueprint · image s006

### C24 WeekStrip
- **Group:** Inputs & actions · **Path:** src/components/inputs/WeekStrip/ · **Priority:** P3
- **Used on:** Agenda
- **Props:** `weekOf`, `value`, `statusByDate`, `onChange`, `onPrevWeek`, `onNextWeek`
- **Variants:** with status dots (signed / not signed / upcoming) and week arrows
- **States:** selected · today · signed · not signed · upcoming
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s018

### C25 SlotGrid
- **Group:** Inputs & actions · **Path:** src/components/inputs/SlotGrid/ · **Priority:** P4 (parent-only)
- **Used on:** Parent–teacher meeting slot sheet
- **Props:** `slots: {time, status}[]`, `onSelect`
- **Variants:** 4 columns of 10-minute slots
- **States:** available · taken (struck through) · clash · mine (accent fill) · pressed
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Parent spec · image p067

### C26 AttendanceStatusPicker
- **Group:** Inputs & actions · **Path:** src/components/inputs/AttendanceStatusPicker/ · **Priority:** P4 (teacher-only)
- **Used on:** Teacher roll call
- **Props:** `value: present | late | absent | excused`, `onChange`
- **Variants:** P / L / A / E segmented letters
- **States:** each value selected (green / amber / red / blue) · none
- **Behaviour / a11y / RTL notes:** Late opens a minutes-late stepper.
- **Source screenshot:** Teacher spec · image t024

## Data display

### C27 KpiTile
- **Group:** Data display · **Path:** src/components/data-display/KpiTile/ · **Priority:** P2
- **Used on:** Home heroes (student 2, parent 2, teacher 4)
- **Props:** `value`, `unit?`, `label`, `onPress?`
- **Variants:** on accent (translucent) · on white
- **States:** default · loading
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s004

### C28 StatTiles
- **Group:** Data display · **Path:** src/components/data-display/StatTiles/ · **Priority:** P3 *(inferred)*
- **Used on:** Homework counters, conduct summary, attendance counts
- **Props:** `items: {value, label, tone}[]`
- **Variants:** 4 tiles · highlighted value colour (Missing in red)
- **States:** default · loading
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s008

### C29 StatusBadge
- **Group:** Data display · **Path:** src/components/primitives/StatusBadge/ · **Priority:** P1
- **Used on:** Everywhere a status is shown
- **Props:** `label`, `tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral'`
- **Variants:** tone: success · warning · danger · info · neutral; sizes S / M
- **States:** —
- **Behaviour / a11y / RTL notes:** Fixed mapping: todo = info, missing = danger, submitted = neutral, marked = success; present = success, late = warning, absent = danger, excused = info; unpaid = warning, paid = success. (Radius 8, …Soft tint backgrounds per 2.2/2.4.)
- **Source screenshot:** Student blueprint · image s008

### C30 SubjectAvatar
- **Group:** Data display · **Path:** src/components/primitives/SubjectAvatar/ · **Priority:** P1
- **Used on:** Timetable, homework, grades, materials, exams, agenda
- **Props:** `code`, `color` (from the subject list in the CMS)
- **Variants:** sizes 32 / 40 / 48; letters from the subject code
- **States:** —
- **Behaviour / a11y / RTL notes:** Subject code on the subject colour, rounded square (2.5). Codes are never mirrored.
- **Source screenshot:** Student blueprint · image s006

### C31 ListGroup + ListRow
- **Group:** Data display · **Path:** src/components/data-display/ListGroup/ · ListRow/ · **Priority:** P1
- **Used on:** Fees, report cards, settings, attendance days, messages
- **Props:** `rows`, `label?`
- **Variants:** row: leading icon/avatar · title · subtitle · trailing value / badge / chevron; group label above
- **States:** default · pressed · disabled
- **Behaviour / a11y / RTL notes:** The base for most list rows below; dividers inset to the text.
- **Source screenshot:** Student blueprint · image s033

### C32 SectionHeader
- **Group:** Data display · **Path:** src/components/data-display/SectionHeader/ · **Priority:** P2
- **Used on:** Homework groups, Home sections, Grades 'By subject'
- **Props:** `title`, `count?`, `tone?`, `hint?`, `action?`
- **Variants:** title with count · tone (Missing in red) · right hint or action link
- **States:** —
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s008

### C33 Card
- **Group:** Data display · **Path:** src/components/primitives/Card/ · **Priority:** P1
- **Used on:** Base of every card (white, radius 20, soft shadow)
- **Props:** `tone`, `onPress?`, `children`
- **Variants:** plain · tinted (warning, danger) · accent hero · with left status bar
- **States:** default · pressed
- **Behaviour / a11y / RTL notes:** Example shown: a School news card (author, time, title, text, optional tag).
- **Source screenshot:** Student blueprint · image s034

### C34 HeroCard
- **Group:** Data display · **Path:** src/components/data-display/HeroCard/ · **Priority:** P2
- **Used on:** Next exam, outstanding balance, attendance rate, conduct grade
- **Props:** `eyebrow`, `title`, `value?`, `valueCaption?`, `action?`, `chips?`
- **Variants:** with big number · with action button (inverse) · with stat chips
- **States:** default · loading
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s016

### C35 ScoreRing
- **Group:** Data display · **Path:** src/components/data-display/ScoreRing/ · **Priority:** P3 *(inferred)*
- **Used on:** Grades (general average)
- **Props:** `value` (0–20), `mention`, `rank?`, `classSize?`, `chips`
- **Variants:** ring + mention + rank chips
- **States:** default · rank hidden (setting off)
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s010

### C36 BarChart
- **Group:** Data display · **Path:** src/components/data-display/BarChart/ · **Priority:** P3 *(inferred)*
- **Used on:** Grades progress by term
- **Props:** `points: {label, value}[]`, `delta`
- **Variants:** last bar highlighted
- **States:** default · one term only (no chart)
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s010

### C37 ProgressRow
- **Group:** Data display · **Path:** src/components/data-display/ProgressRow/ · **Priority:** P3 *(inferred)*
- **Used on:** Grades by subject
- **Props:** `avatar`, `title`, `meta`, `progress` (0–1), `value`, `mention`
- **Variants:** with value and mention
- **States:** default · pressed
- **Behaviour / a11y / RTL notes:** Progress bars use the subject colour (2.2).
- **Source screenshot:** Student blueprint · image s010

### C38 MonthCalendar
- **Group:** Data display · **Path:** src/components/data-display/MonthCalendar/ · **Priority:** P3 *(inferred)*
- **Used on:** Calendar
- **Props:** `month`, `eventsByDate`, `value`, `onChange`, `onMonthChange`
- **Variants:** event dots by type colour · today · selected
- **States:** today · selected · with events · weekend · other month
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s028

### C39 EventRow
- **Group:** Data display · **Path:** src/components/data-display/EventRow/ · **Priority:** P3 *(inferred)*
- **Used on:** Calendar upcoming, exam list
- **Props:** `date`, `title`, `type`
- **Variants:** left date block + coloured bar by type
- **States:** default · pressed
- **Behaviour / a11y / RTL notes:** "left" date block → start side in RTL (2.6).
- **Source screenshot:** Student blueprint · image s028

### C40 TimelineRow (period)
- **Group:** Data display · **Path:** src/components/domain/TimelineRow/ · **Priority:** P3 *(inferred, domain folder)*
- **Used on:** Timetable, teacher today's classes
- **Props:** `start`, `period`, `subject`, `room`, `person`, `now?`, `joinUrl?`
- **Variants:** default · now (accent border + Now badge) · online (Join) · break divider
- **States:** default · now · past (dimmed)
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s006

### C41 BreakDivider
- **Group:** Data display · **Path:** src/components/data-display/BreakDivider/ · **Priority:** P3 *(inferred)*
- **Used on:** Timetable
- **Props:** `time`, `label`
- **Variants:** break · lunch break
- **States:** —
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s006

### C42 DateBadge + ExamRow
- **Group:** Data display · **Path:** src/components/domain/DateBadge/ · ExamRow/ · **Priority:** P3 *(inferred, domain folder)*
- **Used on:** Exam timetable
- **Props:** `date`, `subject`, `time`, `room`, `countdown`, `onAddToCalendar`
- **Variants:** next (accent date block) · later (outlined)
- **States:** default · next · done
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s016

## Overlays & feedback

### C43 BottomSheet
- **Group:** Overlays & feedback · **Path:** src/components/overlays/BottomSheet/ · **Priority:** P1
- **Used on:** Homework, subject marks, sign, excuse, checkout, slot, edit profile, child switcher
- **Props:** `visible`, `onClose`, `title?`, `footer?`
- **Variants:** auto height · full height (keyboard) · with sticky footer buttons
- **States:** opening · open · keyboard open · closing
- **Behaviour / a11y / RTL notes:** Grab handle on top, backdrop dims the screen, swipe down to close; focus moves into the sheet. (Radius 28; 280 ms spring; sheet elevation y −4 blur 24 at 16 %; bottom safe-area inset under footer buttons; Android back closes sheets first — §2.)
- **Source screenshot:** Student blueprint · image s009

### C44 KeyValueCard
- **Group:** Overlays & feedback (index) · **Path:** src/components/data-display/KeyValueCard/ · **Priority:** P3 *(inferred)*
- **Used on:** Homework sheet, receipt, document request detail
- **Props:** `rows: {label, value | badge}[]`
- **Variants:** rows with label left, value right
- **States:** —
- **Behaviour / a11y / RTL notes:** "left/right" = start/end in RTL (2.6).
- **Source screenshot:** Student blueprint · image s009

### C45 Callout
- **Group:** Overlays & feedback · **Path:** src/components/feedback/Callout/ · **Priority:** P2
- **Used on:** Agenda signature state, missed-class card, fees managed by a parent, report card locked
- **Props:** `icon`, `title`, `text`, `trailing?`, `onPress?`
- **Variants:** info · warning · danger · success
- **States:** —
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s018

### C46 LockedCountdownCard
- **Group:** Overlays & feedback · **Path:** src/components/domain/LockedCountdownCard/ · **Priority:** P3 *(inferred, domain folder)*
- **Used on:** Report cards (current term before release)
- **Props:** `title`, `releaseDate`, `daysLeft`, `progress`, `onNotify`
- **Variants:** with countdown and progress bar
- **States:** locked · released
- **Behaviour / a11y / RTL notes:** Decision: no preview in v1, so the 'Preview (demo)' button in the source is removed; 'Notify me' is a local notification.
- **Source screenshot:** Student blueprint · image s012

### C47 Skeleton
- **Group:** Overlays & feedback · **Path:** src/components/feedback/Skeleton/ · **Priority:** P1 (States: loading)
- **Used on:** First load of every list and card screen
- **Props:** `variant: list | card | tiles | text`, `count`
- **Variants:** shapes copied from the real rows (tiles, chips, cards); soft shimmer left → right in reading direction
- **States:** loading (shown after 300 ms; under 300 ms show nothing)
- **Behaviour / a11y / RTL notes:** Example style for this blueprint. Never a full-screen spinner. Pull-to-refresh keeps the old content and shows the native refresh indicator instead. (Pulse at 1.2 s; no motion with reduce motion — 2.5.)
- **Source screenshot:** drawn for this blueprint

### C48 ErrorState
- **Group:** Overlays & feedback · **Path:** src/components/feedback/ErrorState/ · **Priority:** P1 (States: error)
- **Used on:** When a request fails and there is nothing cached to show
- **Props:** `title`, `message`, `onRetry`, `reference?` (ProblemDetails traceId), `compact?`
- **Variants:** full screen (icon, title, text, Try again, Help & support, error reference) · inline (one row or section with Retry)
- **States:** error · retrying (button loading)
- **Behaviour / a11y / RTL notes:** Texts by error: offline → 'Check your connection'; 403 NOT_LINKED → 'You don't have access to this'; 5xx → 'Something went wrong on our side'. Never show raw error codes as the title.
- **Source screenshot:** Full screen · drawn for this blueprint; Inline row · drawn for this blueprint

### C49 EmptyState
- **Group:** Overlays & feedback · **Path:** src/components/feedback/EmptyState/ · **Priority:** P1 (States: empty)
- **Used on:** Lists with no items: messages, homework, notifications, materials, slips…
- **Props:** `icon`, `title`, `message`, `actionLabel?`, `onAction?`
- **Variants:** with action · without action; illustration in an accent-soft circle
- **States:** —
- **Behaviour / a11y / RTL notes:** Each list gets its own wording (for example 'No homework due · enjoy your evening').
- **Source screenshot:** drawn for this blueprint

### C50 OfflineBanner
- **Group:** Overlays & feedback · **Path:** src/components/feedback/OfflineBanner/ · **Priority:** P1/P2 *(inferred; not named in 1.3)*
- **Used on:** Under the header on any screen when the phone is offline
- **Props:** `lastSyncedAt`
- **Variants:** offline (cached data with its time) · back online (green, hides after 2 s)
- **States:** offline · reconnecting · online
- **Behaviour / a11y / RTL notes:** Screens keep showing cached TanStack Query data; actions that need the server are disabled with a hint.
- **Source screenshot:** drawn for this blueprint

### C51 Toast
- **Group:** Overlays & feedback · **Path:** src/components/overlays/Toast/ · **Priority:** P1/P2 *(inferred; not named in 1.3)*
- **Used on:** Short confirmations: saved, sent, signed, copied
- **Props:** `message`, `tone`, `action?`, `duration` (4 s)
- **Variants:** success · error · with action (Undo, Retry)
- **States:** showing · hiding
- **Behaviour / a11y / RTL notes:** Above the home indicator; one at a time; announced to screen readers.
- **Source screenshot:** drawn for this blueprint

## Domain components (all Priority P3, "built with the module that needs them", except C67 = P4)

### C52 HomeworkCard
- **Group:** Domain components · **Path:** src/components/domain/HomeworkCard/ · **Priority:** P3
- **Used on:** Homework list (student, parent)
- **Props:** `homework`, `status`, `onPress`
- **Variants:** missing (red tint) · to do · submitted · marked (score + feedback)
- **States:** default · pressed
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s008

### C53 FeedbackBlock
- **Group:** Domain components · **Path:** src/components/domain/FeedbackBlock/ · **Priority:** P3
- **Used on:** Marked homework, conduct note detail
- **Props:** `author`, `text`
- **Variants:** teacher feedback quote with left bar
- **States:** —
- **Behaviour / a11y / RTL notes:** "left bar" → start side in RTL (2.6).
- **Source screenshot:** Student blueprint · image s008

### C54 ReportCardRow
- **Group:** Domain components · **Path:** src/components/domain/ReportCardRow/ · **Priority:** P3
- **Used on:** Report cards list
- **Props:** `term`, `year`, `rank?`, `conduct`, `average`, `mention`
- **Variants:** with average and mention
- **States:** default · pressed · acknowledged (parent)
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s012

### C55 ConductNoteCard
- **Group:** Domain components · **Path:** src/components/domain/ConductNoteCard/ · **Priority:** P3
- **Used on:** Conduct notes (student, parent, teacher)
- **Props:** `note`, `onAcknowledge?` (parent), `onReply?` (parent)
- **Variants:** positive (green bar) · concern (amber) · warning / detention (red); 'Parent notified' tag
- **States:** default · acknowledged
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s017

### C56 AgendaDayCard
- **Group:** Domain components · **Path:** src/components/domain/AgendaDayCard/ · **Priority:** P3
- **Used on:** Agenda (covered in class, homework, notes for parents)
- **Props:** `day`, `sections`
- **Variants:** section with icon heading; lesson rows; 'Later today' chips; attachment count
- **States:** default · past signed
- **Behaviour / a11y / RTL notes:** Mixed text (Arabic lesson title on an English screen) keeps its own direction inside the row (2.6).
- **Source screenshot:** Student blueprint · image s018

### C57 MissedClassCard
- **Group:** Domain components · **Path:** src/components/domain/MissedClassCard/ · **Priority:** P3
- **Used on:** Class materials (after an absence)
- **Props:** `date`, `reason`, `lessons[]`, `onOpen`
- **Variants:** warning tint with lesson links
- **States:** —
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s020

### C58 LessonGroupCard
- **Group:** Domain components · **Path:** src/components/domain/LessonGroupCard/ · **Priority:** P3
- **Used on:** Class materials by lesson
- **Props:** `lesson`, `items`
- **Variants:** header (subject, period, title, teacher, 'n new') + MaterialRows
- **States:** default · all seen
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s020

### C59 MaterialRow
- **Group:** Domain components · **Path:** src/components/domain/MaterialRow/ · **Priority:** P3
- **Used on:** Class materials, agenda, teacher materials
- **Props:** `material`, `onOpen`, `onDownload`
- **Variants:** board photo · PDF · slides · video · link; new dot; download / saved offline
- **States:** default · new · downloading · saved offline · hidden (teacher)
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s020

### C60 ViewerChrome
- **Group:** Domain components · **Path:** src/components/domain/ViewerChrome/ · **Priority:** P3
- **Used on:** Material viewer (photo, PDF, slides, video)
- **Props:** `material`, `page`, `pageCount`, `onNext`
- **Variants:** header (close, title, type and page, download) + toolbar (zoom, fit, page count); bottom bar with Download and Next attachment
- **States:** default · loading · link expired (auto refresh)
- **Behaviour / a11y / RTL notes:** One viewer with four renderers (§3). Media controls are never mirrored (2.6).
- **Source screenshot:** Student blueprint · image s022

### C61 NotificationRow
- **Group:** Domain components · **Path:** src/components/domain/NotificationRow/ · **Priority:** P3
- **Used on:** Notifications
- **Props:** `notification`, `onPress`
- **Variants:** unread (accent bar + dot) · read; icon by type; parent: child name
- **States:** unread · read · pressed
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s029

### C62 ConversationRow
- **Group:** Domain components · **Path:** src/components/domain/ConversationRow/ · **Priority:** P3
- **Used on:** Messages
- **Props:** `conversation`, `onPress`
- **Variants:** with unread count · read
- **States:** default · unread · pressed
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s030

### C63 ChatBubble
- **Group:** Domain components · **Path:** src/components/domain/ChatBubble/ · **Priority:** P3
- **Used on:** Chat
- **Props:** `text`, `time`, `isMine`, `status`
- **Variants:** incoming (white) · outgoing (accent)
- **States:** sending · sent · failed (retry)
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s031

### C64 InvoiceRow
- **Group:** Domain components · **Path:** src/components/domain/InvoiceRow/ · **Priority:** P3
- **Used on:** Fees
- **Props:** `fee`, `selected?`, `onToggle?`
- **Variants:** unpaid · paid · with selection checkbox (parent checkout)
- **States:** default · selected · paid
- **Behaviour / a11y / RTL notes:** Tabular figures for fees (2.3).
- **Source screenshot:** Student blueprint · image s033

### C65 AttendanceCounts
- **Group:** Domain components · **Path:** src/components/domain/AttendanceCounts/ · **Priority:** P3
- **Used on:** Attendance (student, parent), teacher roll call header
- **Props:** `counts`
- **Variants:** Present / Late / Absent / Excused chips
- **States:** —
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Student blueprint · image s027

### C66 SettingsGroup
- **Group:** Domain components · **Path:** src/components/domain/SettingsGroup/ · **Priority:** P3
- **Used on:** Settings
- **Props:** `label`, `rows`
- **Variants:** rows with toggle · rows with value and chevron (Language, Appearance)
- **States:** —
- **Behaviour / a11y / RTL notes:** Language, appearance and Face ID are stored on the device only.
- **Source screenshot:** Student blueprint · image s036

### C67 RollCallRow
- **Group:** Domain components · **Path:** src/components/domain/RollCallRow/ · **Priority:** P4 (teacher-only)
- **Used on:** Teacher roll call
- **Props:** `student`, `value`, `onChange`
- **Variants:** with AttendanceStatusPicker
- **States:** default · changed · saved
- **Behaviour / a11y / RTL notes:** —
- **Source screenshot:** Teacher spec · image t024

**Named in §1.3 P4 but with no catalogue entry:** "score entry" and "gradebook table" (teacher-only) have no C-number. C31 built them as `ScorePill` (score entry; the editor is the #55 sheet), `AssessmentRow` and `StudentAverageRow` (the gradebook's two tabs), in `components/domain/` (ADR-039).
