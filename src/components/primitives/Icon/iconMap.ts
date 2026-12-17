// The icons the app ships (Blueprint §2.5). Deep imports keep the bundle to the icons we use.
// CMS quick-access and drawer keys (C08) map onto these names, so the CMS can only pick icons listed here.
import type { LucideIcon } from 'lucide-react-native';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import Bell from 'lucide-react-native/icons/bell';
import Book from 'lucide-react-native/icons/book';
import BookOpen from 'lucide-react-native/icons/book-open';
import Calendar from 'lucide-react-native/icons/calendar';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChartColumn from 'lucide-react-native/icons/chart-column';
import Check from 'lucide-react-native/icons/check';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleAlert from 'lucide-react-native/icons/circle-alert';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleHelp from 'lucide-react-native/icons/circle-help';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import Clock from 'lucide-react-native/icons/clock';
import Dot from 'lucide-react-native/icons/dot';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import FileText from 'lucide-react-native/icons/file-text';
import Globe from 'lucide-react-native/icons/globe';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import House from 'lucide-react-native/icons/house';
import Library from 'lucide-react-native/icons/library';
import Lock from 'lucide-react-native/icons/lock';
import LogOut from 'lucide-react-native/icons/log-out';
import Menu from 'lucide-react-native/icons/menu';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Newspaper from 'lucide-react-native/icons/newspaper';
import NotebookTabs from 'lucide-react-native/icons/notebook-tabs';
import Search from 'lucide-react-native/icons/search';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import Settings from 'lucide-react-native/icons/settings';
import Star from 'lucide-react-native/icons/star';
import User from 'lucide-react-native/icons/user';
import Wallet from 'lucide-react-native/icons/wallet';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import Inbox from 'lucide-react-native/icons/inbox';
import Info from 'lucide-react-native/icons/info';
import ServerCrash from 'lucide-react-native/icons/server-crash';
import ShieldAlert from 'lucide-react-native/icons/shield-alert';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Wifi from 'lucide-react-native/icons/wifi';
import BellRing from 'lucide-react-native/icons/bell-ring';
import CalendarPlus from 'lucide-react-native/icons/calendar-plus';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import MapPin from 'lucide-react-native/icons/map-pin';
import Megaphone from 'lucide-react-native/icons/megaphone';
import MessageSquareText from 'lucide-react-native/icons/message-square-text';
import NotebookPen from 'lucide-react-native/icons/notebook-pen';
import Paperclip from 'lucide-react-native/icons/paperclip';
import Signature from 'lucide-react-native/icons/signature';
import Timer from 'lucide-react-native/icons/timer';
import UserCheck from 'lucide-react-native/icons/user-check';
import X from 'lucide-react-native/icons/x';
import Camera from 'lucide-react-native/icons/camera';
import ImageIcon from 'lucide-react-native/icons/image';
import Download from 'lucide-react-native/icons/download';
import TrendingUp from 'lucide-react-native/icons/trending-up';
// C18 materials + viewer
import Presentation from 'lucide-react-native/icons/presentation';
import Video from 'lucide-react-native/icons/video';
import Link from 'lucide-react-native/icons/link';
import CalendarX from 'lucide-react-native/icons/calendar-x';
import ZoomIn from 'lucide-react-native/icons/zoom-in';
import ZoomOut from 'lucide-react-native/icons/zoom-out';
import Maximize from 'lucide-react-native/icons/maximize';
import Play from 'lucide-react-native/icons/play';
import Pause from 'lucide-react-native/icons/pause';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import RotateCw from 'lucide-react-native/icons/rotate-cw';
import Captions from 'lucide-react-native/icons/captions';
import ExternalLink from 'lucide-react-native/icons/external-link';
// C21 settings, profile, fees, help
import Bus from 'lucide-react-native/icons/bus';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Mail from 'lucide-react-native/icons/mail';
import Palette from 'lucide-react-native/icons/palette';
import Phone from 'lucide-react-native/icons/phone';
import ScanFace from 'lucide-react-native/icons/scan-face';
import Shield from 'lucide-react-native/icons/shield';
import Sun from 'lucide-react-native/icons/sun';
// C23 parent drawer and quick access
import Baby from 'lucide-react-native/icons/baby';
import FileBadge from 'lucide-react-native/icons/file-badge';
import FileSignature from 'lucide-react-native/icons/file-signature';
import IdCard from 'lucide-react-native/icons/id-card';
import Users from 'lucide-react-native/icons/users';
// C29: teacher drawer, quick access and class actions.
import BookPlus from 'lucide-react-native/icons/book-plus';
// C31 gradebook: edit an assessment, delete a draft.
import Pencil from 'lucide-react-native/icons/pencil';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import Trash2 from 'lucide-react-native/icons/trash-2';
import CalendarRange from 'lucide-react-native/icons/calendar-range';
import Folder from 'lucide-react-native/icons/folder';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import NotebookText from 'lucide-react-native/icons/notebook-text';
import ShieldCheck from 'lucide-react-native/icons/shield-check';

export const iconMap = {
  'arrow-left': ArrowLeft,
  'arrow-left-right': ArrowLeftRight,
  bell: Bell,
  book: Book,
  'book-open': BookOpen,
  calendar: Calendar,
  'calendar-days': CalendarDays,
  'chart-column': ChartColumn,
  check: Check,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'circle-alert': CircleAlert,
  'circle-check': CircleCheck,
  'circle-help': CircleHelp,
  'clipboard-list': ClipboardList,
  clock: Clock,
  dot: Dot,
  eye: Eye,
  'eye-off': EyeOff,
  'file-text': FileText,
  globe: Globe,
  'graduation-cap': GraduationCap,
  house: House,
  library: Library,
  lock: Lock,
  'log-out': LogOut,
  menu: Menu,
  'message-circle': MessageCircle,
  newspaper: Newspaper,
  'notebook-tabs': NotebookTabs,
  search: Search,
  'send-horizontal': SendHorizontal,
  plus: Plus,
  minus: Minus,
  settings: Settings,
  star: Star,
  user: User,
  wallet: Wallet,
  'wifi-off': WifiOff,
  inbox: Inbox,
  info: Info,
  'server-crash': ServerCrash,
  'shield-alert': ShieldAlert,
  'triangle-alert': TriangleAlert,
  wifi: Wifi,
  x: X,
  // C15 agenda, attendance, exams
  'bell-ring': BellRing,
  'calendar-plus': CalendarPlus,
  'clipboard-check': ClipboardCheck,
  'map-pin': MapPin,
  megaphone: Megaphone,
  'message-square-text': MessageSquareText,
  'notebook-pen': NotebookPen,
  paperclip: Paperclip,
  signature: Signature,
  timer: Timer,
  'user-check': UserCheck,
  // C16 homework hand-in
  camera: Camera,
  image: ImageIcon,
  // C17 grades and report cards
  download: Download,
  'trending-up': TrendingUp,
  presentation: Presentation,
  video: Video,
  link: Link,
  'calendar-x': CalendarX,
  'zoom-in': ZoomIn,
  'zoom-out': ZoomOut,
  maximize: Maximize,
  play: Play,
  pause: Pause,
  'rotate-ccw': RotateCcw,
  'rotate-cw': RotateCw,
  captions: Captions,
  'external-link': ExternalLink,
  bus: Bus,
  'chevron-down': ChevronDown,
  mail: Mail,
  palette: Palette,
  phone: Phone,
  'scan-face': ScanFace,
  shield: Shield,
  sun: Sun,
  // C23
  baby: Baby,
  'file-badge': FileBadge,
  'file-signature': FileSignature,
  'id-card': IdCard,
  users: Users,
  'book-plus': BookPlus,
  'calendar-range': CalendarRange,
  folder: Folder,
  'layout-grid': LayoutGrid,
  'notebook-text': NotebookText,
  'shield-check': ShieldCheck,
  pencil: Pencil,
  ellipsis: Ellipsis,
  'trash-2': Trash2,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof iconMap;

/** CMS icons are data: a name the app doesn't ship renders `FALLBACK_ICON` (a dot). */
export const FALLBACK_ICON: IconName = 'dot';

export function isIconName(name: string): name is IconName {
  return Object.prototype.hasOwnProperty.call(iconMap, name);
}

export function iconOrFallback(name: string): IconName {
  return isIconName(name) ? name : FALLBACK_ICON;
}

/** Direction icons flip in RTL (Blueprint §2.6). Clocks, media, check marks never do. */
export const directionalIcons: ReadonlySet<IconName> = new Set<IconName>([
  'arrow-left',
  'chevron-left',
  'chevron-right',
  'log-out',
  'send-horizontal',
  'trending-up',
]);
