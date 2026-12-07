// The icons the app ships (Blueprint §2.5). Deep imports keep the bundle to the icons we use.
// CMS quick-access and drawer keys (C08) map onto these names, so the CMS can only pick icons listed here.
import type { LucideIcon } from 'lucide-react-native';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Bell from 'lucide-react-native/icons/bell';
import BookOpen from 'lucide-react-native/icons/book-open';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Check from 'lucide-react-native/icons/check';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import Clock from 'lucide-react-native/icons/clock';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import House from 'lucide-react-native/icons/house';
import Menu from 'lucide-react-native/icons/menu';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Search from 'lucide-react-native/icons/search';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import Settings from 'lucide-react-native/icons/settings';
import User from 'lucide-react-native/icons/user';
import Wallet from 'lucide-react-native/icons/wallet';
import WifiOff from 'lucide-react-native/icons/wifi-off';

export const iconMap = {
  'arrow-left': ArrowLeft,
  bell: Bell,
  'book-open': BookOpen,
  'calendar-days': CalendarDays,
  check: Check,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'circle-alert': CircleAlert,
  'clipboard-list': ClipboardList,
  clock: Clock,
  'graduation-cap': GraduationCap,
  house: House,
  menu: Menu,
  'message-circle': MessageCircle,
  search: Search,
  'send-horizontal': SendHorizontal,
  settings: Settings,
  user: User,
  wallet: Wallet,
  'wifi-off': WifiOff,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof iconMap;

/** Direction icons flip in RTL (Blueprint §2.6). Clocks, media, check marks never do. */
export const directionalIcons: ReadonlySet<IconName> = new Set<IconName>([
  'arrow-left',
  'chevron-left',
  'chevron-right',
  'send-horizontal',
]);
