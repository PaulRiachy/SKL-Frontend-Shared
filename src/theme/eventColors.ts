// Calendar item type → colour tokens (ADR-020). `hue` paints the grid dot (C38) and the row bar (C39), which
// need 3:1 on surface. `text` is the day number in the EventRow date block, which needs 4.5:1, so it uses
// the status `…On` tones (ADR-015). The prototype's hard-coded hexes map to the nearest status hue:
// deadline amber → warning, exam red → danger, event sky → info, holiday green → success, meeting indigo →
// eventMeeting (no status hue is close).
import type { CalendarItemType } from '../api/types/calendar';
import type { ColorToken } from './ThemeProvider';

export interface EventColorTokens {
  hue: ColorToken;
  text: ColorToken;
}

export const EVENT_COLORS: Record<CalendarItemType, EventColorTokens> = {
  deadline: { hue: 'warning', text: 'warningOn' },
  feeDue: { hue: 'warning', text: 'warningOn' },
  exam: { hue: 'danger', text: 'dangerOn' },
  invigilation: { hue: 'danger', text: 'dangerOn' },
  event: { hue: 'info', text: 'infoOn' },
  holiday: { hue: 'success', text: 'successOn' },
  meeting: { hue: 'eventMeeting', text: 'eventMeeting' },
  meetingBooked: { hue: 'eventMeeting', text: 'eventMeeting' },
};

export function eventColorFor(type: CalendarItemType): EventColorTokens {
  return EVENT_COLORS[type];
}
