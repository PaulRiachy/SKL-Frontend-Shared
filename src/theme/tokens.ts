// Design tokens (Blueprint §2.2 and §2.4). The only place, with roleThemes.ts, where hex values live.
// Values the blueprint does not give (…Soft tints) are derived and recorded in DECISIONS.md ADR-009:
//   light Soft = status colour at 12 % over light surface, dark Soft = status colour at 18 % over dark surface.
// …On (text on a Soft fill) and neutral* are ours too (ADR-015): the status hue, darker in light / lighter in
//   dark, until it reaches 4.5:1 on its Soft tint (StatusBadge C29).

export type Appearance = 'light' | 'dark';

export interface Palette {
  bg: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  /** Text on the …Soft tints (StatusBadge), at least 4.5:1 (ADR-015). */
  successOn: string;
  warningOn: string;
  dangerOn: string;
  infoOn: string;
  /** Neutral badge tone (submitted, …): Soft fill and its text (ADR-015). */
  neutralSoft: string;
  neutralOn: string;
  /** Icon-button fill on an accent fill: white at 18 % in both modes (prototype `rgba(255,255,255,.18)`, ADR-015, ADR-018). */
  translucentOnAccent: string;
  /** Status icons on the inverse (`text`) fill of a Toast (C51), at least 3:1 (ours, C11). */
  inverseSuccess: string;
  inverseDanger: string;
  inverseInfo: string;
  /** Calendar meetings (C38 dots, C39 bar and day number): indigo, at least 4.5:1 on surface (ours, ADR-020). */
  eventMeeting: string;
  /** C15: white "paper" behind dark ink (agenda signature image) in both modes. */
  paper: string;
  /** C25: signature ink on `paper` (C16 SignaturePad, prototype #1e3a8a), the same in both modes. */
  signatureInk: string;
}

export const palette: Record<Appearance, Palette> = {
  light: {
    bg: '#F3F6F6',
    surface: '#FFFFFF',
    text: '#16202A',
    textMuted: '#6B7680',
    border: '#E5EAEE',
    success: '#1F9D55',
    successSoft: '#E4F3EB',
    warning: '#C7781A',
    warningSoft: '#F8EFE4',
    danger: '#D64545',
    dangerSoft: '#FAE9E9',
    info: '#1D6FB8',
    infoSoft: '#E4EEF6',
    successOn: '#187B43',
    warningOn: '#9A5D14',
    dangerOn: '#C92C2C',
    infoOn: '#1C6CB4',
    neutralSoft: '#EDEFF0',
    neutralOn: '#626C75',
    translucentOnAccent: '#FFFFFF2E',
    inverseSuccess: '#3DBE75',
    inverseDanger: '#F06A6A',
    inverseInfo: '#5AA2E6',
    eventMeeting: '#4F46E5',
    paper: '#FFFFFF',
    signatureInk: '#1E3A8A',
  },
  dark: {
    bg: '#0F1417',
    surface: '#1A2126',
    text: '#EEF2F4',
    textMuted: '#9AA6B0',
    border: '#2A333A',
    success: '#3DBE75',
    successSoft: '#203D34',
    warning: '#E39A3E',
    warningSoft: '#3E372A',
    danger: '#F06A6A',
    dangerSoft: '#412E32',
    info: '#5AA2E6',
    infoSoft: '#263849',
    successOn: '#3DBE75',
    warningOn: '#E39A3E',
    dangerOn: '#F17878',
    infoOn: '#61A6E7',
    neutralSoft: '#31393F',
    neutralOn: '#9AA6B0',
    translucentOnAccent: '#FFFFFF2E',
    inverseSuccess: '#187B43',
    inverseDanger: '#C92C2C',
    inverseInfo: '#1C6CB4',
    eventMeeting: '#8F8AF2',
    paper: '#FFFFFF',
    signatureInk: '#1E3A8A',
  },
};

/** Shadow colour for elevation (light only; dark uses borders). */
export const shadowColor = '#000000';

/** Spacing scale 4 · 8 · 12 · 16 · 20 · 24 · 32. Index with space[1]…space[7]. */
export const space = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 32,
  screenPadding: 16,
  cardPadding: 16,
} as const;
export type Space = typeof space;

export const radius = {
  badge: 8,
  input: 12,
  button: 16,
  card: 20,
  sheet: 28,
  pill: 999,
} as const;
export type Radius = typeof radius;

export interface ElevationStyle {
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
  borderWidth?: number;
  borderColor?: string;
}

export type ElevationLevel = 'card' | 'header' | 'sheet';

/** Blueprint §2.4: card y2 blur8 6 % · header y4 blur12 10 % · sheet y−4 blur24 16 %. */
const shadowSpec: Record<ElevationLevel, { y: number; blur: number; opacity: number; android: number }> = {
  card: { y: 2, blur: 8, opacity: 0.06, android: 2 },
  header: { y: 4, blur: 12, opacity: 0.1, android: 4 },
  sheet: { y: -4, blur: 24, opacity: 0.16, android: 12 },
};

/** In dark mode, borders replace shadows (Blueprint §2.4, §2.7). */
export function makeElevation(mode: Appearance): Record<ElevationLevel, ElevationStyle> {
  const out = {} as Record<ElevationLevel, ElevationStyle>;
  (Object.keys(shadowSpec) as ElevationLevel[]).forEach(level => {
    const s = shadowSpec[level];
    out[level] =
      mode === 'dark'
        ? { borderWidth: 1, borderColor: palette.dark.border }
        : {
            shadowColor,
            shadowOffset: { width: 0, height: s.y },
            shadowOpacity: s.opacity,
            shadowRadius: s.blur / 2,
            elevation: s.android,
          };
  });
  return out;
}

/** Blueprint §2.5 motion. */
export const motion = {
  press: 200,
  sheet: 280,
  skeletonPulse: 1200,
  skeletonDelay: 300,
  /** Toast stays 4 s (Blueprint C51). */
  toast: 4000,
  /** "Back online" banner hides after 2 s (Blueprint C50). */
  backOnlineHold: 2000,
} as const;

export const layout = {
  minTouch: 44,
  maxContentWidth: 600,
  iconSize: 24,
  iconStroke: 1.75,
  /** Pressed / busy feedback on filled buttons (ADR-009: the blueprint gives no value). */
  pressedOpacity: 0.8,
  /** Disabled controls (prototype `:disabled{opacity:.45}`). */
  disabledOpacity: 0.45,
  /** Pressed scale on buttons and cards (prototype `:active{transform:scale(.98)}`). */
  pressedScale: 0.98,
  /** Blueprint C13: button height 56. */
  buttonHeight: 56,
  /** Small buttons inside a card (conduct notes, C25): 36 tall, the touch area still reaches `minTouch`. */
  buttonSmall: { height: 36, icon: 16 },
  /** Prototype `.input`: about 50 tall; rounded up to the 4-pt grid. */
  inputHeight: 52,
  textAreaMinHeight: 96,
  /** Prototype `.icon-btn` is 42; the blueprint wants 44 touch (C03), so the visual is 44 too. */
  iconButton: 44,
  iconButtonIcon: 20,
  /** Count badge on IconButton (prototype `.hbadge`). */
  countBadge: 18,
  /** StatusBadge heights S / M (prototype `.tag.sm` / `.tag`). */
  statusBadge: { S: 20, M: 24 },
  /** SubjectAvatar sizes (Blueprint C30). */
  avatar: { 32: 32, 40: 40, 48: 48 },
  /** Profile hero avatar (prototype 84 × 84). */
  profileAvatar: 84,
  checkbox: 24,
  /** Prototype `.switch`: 44 × 26 track, 20 knob inset 3. */
  toggle: { width: 44, height: 26, thumb: 20, inset: 3 },
  /** Card left status bar (prototype `.note::before`, 5 px; rounded to 4). */
  statusBar: 4,
  /** Sign-in brand tile (prototype `.logo-tile` 44) and the cedar inside it. */
  brandTile: { box: 44, logo: 28 },
  /** P09: the cedar on the boot screen; = the 24-grid mark scaled to the native splash icon (96 dp). */
  splashMark: 96,
  /** TimelineRow (C40) time column ("09:30" over "P3"). */
  timeColumn: 48,
  /** NotificationRow (C61) unread dot (prototype 8 px accent dot). */
  unreadDot: 8,
  hairline: 1,
  focusBorder: 2,
  /** Leading icon tile in a ListRow (prototype `.set-ic`). */
  listIcon: 34,
  listRowMinHeight: 56,
  /** Icon circle of EmptyState / full ErrorState (C48, C49) and the glyph inside it. */
  stateCircle: 72,
  stateGlyph: 32,
  /** Skeleton bones (C47): text line height, tile and card heights, short-line width. */
  skeleton: { line: 12, tile: 88, card: 112, shortLine: '60%' },
  /** BottomSheet (C43): backdrop dim (prototype `.sheet-bg` ≈ 45 % black) and grab handle (prototype `.grab` 44 × 5). */
  scrimOpacity: 0.45,
  sheetHandle: { width: 44, height: 5 },
  /**
   * Cedar watermark (C02 HomeHero, C09 DrawerHeader): prototype `::after` 170 px, inset-end −24, bottom −30.
   * Opacity: prototype .12, capped at 10 % by the blueprint (C02) so text keeps 4.5:1.
   */
  watermark: { size: 170, offsetEnd: -24, offsetBottom: -30, opacity: 0.1, drawerSize: 130 },
  /** QuickAccessGrid (C05): prototype `.qi` 66 × 66 radius 19, glyph 27, label max width 84, tile badge 15. */
  quickAccess: { box: 66, radius: 19, glyph: 26, labelWidth: 84, badge: 16 },
  /** Pager dots (C05 `.qdots`): 6 px dots, the active one 18 px wide. */
  pageDot: { size: 6, activeWidth: 18 },
  /** FilterChips (C21) and SegmentedControl (C22) visual height; hitSlop brings the target to 44. */
  chipHeight: 36,
  /** AttendanceStatusPicker (C26): prototype `.att-btns button` 34 × 34 radius 10, rounded to the grid (36, radius badge); hitSlop to 44. */
  attendancePill: 36,
  /** RollCallRow (C67): below this width for avatar + name, the pills wrap under the name (large text). */
  rollCallNameMin: 160,
  /** Gradebook score pill (C31 ScorePill, prototype `.score-pill`): touch height and room for "37.5". */
  scorePill: { height: 36, minWidth: 56 },
  /** Drawer panel (C08): prototype 82 % of the screen, at most 300. */
  drawer: { widthRatio: 0.82, maxWidth: 300 },
  /** DrawerItem count badge (prototype `.dbadge` 20 × 20). */
  drawerBadge: 20,
  /** MonthCalendar (C38): prototype `.cal-dot` 5 px (rounded up to 6), at most 3 dots per day (ADR-020). */
  calendar: { dot: 6, maxDots: 3 },
  /** EventRow (C39): prototype date block 46 wide (rounded to 48), type bar 3 px (rounded to 4 = statusBar). */
  eventDateBlock: 48,
  /** WeekStrip (C24): prototype `.ag-pill` day pills (weekday, date, status dot 6 px). */
  weekStrip: { pillHeight: 64, dot: 6 },
  /** DateBadge (C42): prototype `.dblock` 50 wide (rounded to 52). */
  dateBadge: 52,
  /** Agenda signature image box (prototype `.ag-sig` image 92 tall, rounded to 92 = 4-pt grid). */
  signatureHeight: 92,
  /** C16 SignaturePad (prototype `.sigpad` 170 tall, pen 2.6) and the base line's distance from the bottom. */
  signaturePad: { height: 172, pen: 2.6, baseline: 44, baselineOpacity: 0.3 },
  /** Bullet dot of notes and exam rules (prototype `.rules li::before` 6 px). */
  bullet: 6,
  /** C35 ScoreRing (prototype `.donut`, 96 × 96, ring 10): `small` is the report-card summary. */
  scoreRing: { size: 96, small: 72, stroke: 10 },
  /** C36 BarChart (prototype progress card 104 tall). Bars capped at 24 (dataviz), 4-px rounded data end,
   *  smallest visible bar 8 %, value scale from 10 to 20 (the pass mark up). */
  barChart: { plotHeight: 104, barMaxWidth: 24, barRadius: 4, minBarPct: 0.08, scaleMin: 10, scaleMax: 20 },
  /** C37 / C46 ProgressBar track (prototype `.progress` 6 tall, fully rounded). */
  progressBar: 6,
  /** C46 LockedCountdownCard padlock box (prototype 44). */
  lockBox: 44,
  /** Number columns of the report card (mark, class average) and grade rows (min width). */
  numColumn: 52,
  /**
   * Messaging (C20/C62/C63): prototype `.avatar` 44 (list) / 40 (chat header), `.bub` max 80 %, radius 16 with
   * a 5 px tail corner (rounded to 4), `.chatbar` send button 40, composer input grows to about 5 lines.
   */
  chat: { avatar: 44, headerAvatar: 40, bubbleMaxWidth: '80%', bubbleRadius: 16, bubbleTail: 4, sendButton: 40, inputMaxHeight: 120 },
} as const;
