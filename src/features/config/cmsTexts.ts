// The CMS config → texts for i18n, menu labels and help content (ADR-070). Pure, so it is unit-tested.
import type { CmsLabels, CmsNavItem, HelpWire, QuickAccessConfig, SchoolInfo, SidebarGroup } from '../../api/types/config';
import type { HelpContent } from '../../api/types/help';
import type { Locale } from '../../api/types/common';
import { bundledText, type TextOverrides } from '../../i18n/cmsOverlay';
import type { Role } from '../../theme/roleThemes';
import { DRAWER_GROUPS, drawerKeysFor, labelTargetsFor, tileKeyFor } from './labelMap';

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** A saved label, or '' when missing or empty. i18next syntax in it is dropped: it is plain text. */
export function labelOf(labels: CmsLabels | null | undefined, screen: string, key: string): string {
  return text(labels?.screens?.[screen]?.[key]).replace(/\{\{|\}\}|\$t\(/g, '');
}

/** The words in front of the first value: up to the comma, "·" or "{{", without the space before it. */
const LEAD = /^[^,،·{]*?(?=\s*(?:[,،·]|\{\{))/;

/** Texts the CMS changes, for `setTextOverrides`. A plain target that holds a value ({{name}}) is left alone. */
export function textOverrides(role: Role, locale: Locale, labels: CmsLabels | null | undefined): TextOverrides {
  const out: TextOverrides = {};
  for (const [screen, keys] of Object.entries(labelTargetsFor(role))) {
    for (const [key, targets] of Object.entries(keys)) {
      const label = labelOf(labels, screen, key);
      if (!label) {
        continue;
      }
      for (const target of Array.isArray(targets) ? targets : [targets]) {
        const lead = target.startsWith('^');
        const [name, template] = target.replace('^', '').split('|');
        // Some texts have a version per role (t(…, { context: role })).
        const path = bundledText(locale, `${name}_${role}`) !== undefined ? `${name}_${role}` : name;
        const base = bundledText(locale, path);
        if (base === undefined) {
          continue;
        }
        if (template) {
          out[path] = template.replace('%', () => label);
        } else if (lead) {
          out[path] = base.replace(LEAD, () => label);
        } else if (!base.includes('{{')) {
          out[path] = label;
        }
      }
    }
  }
  return out;
}

/** The school's name in the language: Arabic only from `nameAr` (the CMS has one Latin name). '' = none. */
export function schoolNameOf(school: SchoolInfo | null | undefined, locale: Locale): string {
  return locale === 'ar' ? text(school?.nameAr) : text(school?.schoolName) || text(school?.name);
}

/** What the sign-in label editor holds before anyone edits it: Branding wins over it. */
const SAMPLE_SCHOOL = ['Al Arz School', 'مدرسة الأرز'];

/** Adds the school name (Branding) unless the sign-in screen has its own. */
export function withSchoolName(overrides: TextOverrides, name: string): TextOverrides {
  const own = overrides['auth.school'];
  return name && (!own || SAMPLE_SCHOOL.includes(own)) ? { ...overrides, 'auth.school': name } : overrides;
}

/** Only the texts of the screens before sign-in: kept on the phone, as the config needs a session. */
export function signInTexts(overrides: TextOverrides): TextOverrides {
  return Object.fromEntries(Object.entries(overrides).filter(([path]) => path.startsWith('auth.')));
}

/** Drawer: names from each screen's title, headings from the `drawer` screen, hidden items from `drawerVisibility`. */
export function applyToSidebar(
  groups: SidebarGroup[],
  role: Role,
  labels: CmsLabels | null | undefined,
  visibility: Record<string, unknown>,
): SidebarGroup[] {
  const titles: Record<string, string> = {};
  const hidden = new Set<string>();
  for (const [screen, key] of Object.entries(drawerKeysFor(role))) {
    titles[key] = labelOf(labels, screen, 'title');
    if (visibility[`drawer.${screen}`] === false) {
      hidden.add(key);
    }
  }
  const headings: Record<string, string> = {};
  for (const [key, groupKeys] of Object.entries(DRAWER_GROUPS)) {
    groupKeys.forEach(g => (headings[g] = labelOf(labels, 'drawer', key)));
  }
  return groups.map(g => ({
    ...g,
    label: g.label === null ? null : headings[g.key] || g.label,
    items: g.items.map(i => ({ ...i, label: titles[i.key] || i.label, isEnabled: i.isEnabled && !hidden.has(i.key) })),
  }));
}

/**
 * Home tiles: `<x>Label`, `visible_<x>` and `order_<x>` of the CMS Home screen. A shortcut the CMS shows but our
 * tile list lacks (School news) is taken from the drawer. Tiles the CMS doesn't list keep their place at the end.
 */
export function applyToQuickAccess(
  quick: QuickAccessConfig,
  sidebar: SidebarGroup[],
  role: Role,
  labels: CmsLabels | null | undefined,
): QuickAccessConfig {
  const home = labels?.screens?.home ?? {};
  const shortcuts = Object.keys(home)
    .filter(k => k.startsWith('visible_'))
    .map(k => k.slice('visible_'.length));
  const changes = new Map<string, { label: string; visible: boolean; order: number }>();
  for (const name of shortcuts) {
    const order = Number(text(home[`order_${name}`]) || NaN);
    const key = tileKeyFor(role, name);
    // Two shortcuts can lead to one screen: the first one shown wins.
    if (!changes.get(key)?.visible) {
      changes.set(key, {
        label: labelOf(labels, 'home', `${name}Label`),
        visible: text(home[`visible_${name}`]) !== 'false',
        order: Number.isFinite(order) ? order : 0,
      });
    }
  }
  if (changes.size === 0) {
    return quick;
  }
  const extra: CmsNavItem[] = sidebar
    .flatMap(g => g.items)
    .filter(i => changes.get(i.key)?.visible && !quick.items.some(q => q.key === i.key))
    .map(i => ({ ...i, isEnabled: true }));
  const items = [...quick.items, ...extra].map(item => {
    const c = changes.get(item.key);
    return c
      ? { ...item, label: c.label || item.label, isEnabled: item.isEnabled && c.visible, sortOrder: c.order || item.sortOrder }
      : { ...item, sortOrder: 1000 + item.sortOrder };
  });
  return { ...quick, items };
}

/** Help & support from the CMS ("Contacts & FAQs"), in the shape of the Help screen. */
export function helpFromConfig(school: SchoolInfo | null | undefined, help: HelpWire | null | undefined, locale: Locale): HelpContent {
  return {
    school: {
      name: schoolNameOf(school, locale) || text(school?.schoolName) || text(school?.name),
      location: text(school?.location),
      officeHours: [text(school?.hours)].filter(Boolean),
      phone: text(school?.phone),
      email: text(school?.email),
    },
    faqs: (Array.isArray(help?.faqs) ? help.faqs : [])
      .map((f, i) => ({ id: text(f.id) || String(i), question: text(f.question), answer: text(f.answer), sortOrder: i }))
      .filter(f => f.question),
    supportCategories: null,
  };
}
