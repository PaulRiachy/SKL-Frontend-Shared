// `GET /cms/config` as the backend sends it → the config the app uses (ADR-047, API-DRIFT §9 C40).
// Every section may be left out, `null`, `{}` or `[]`; items say `id`/`order` where we said `key`/`sortOrder`.
// Navigation that comes back empty falls back to the built-in menu of the role (the CMS editors may not
// have filled it in yet). Labels the CMS sends win over ours, shown as they are.
import type {
  BadgeKey,
  CmsConfig,
  CmsConfigWire,
  CmsNavItem,
  CmsNavItemWire,
  QuickAccessConfig,
  SidebarGroup,
  SidebarGroupWire,
} from '../../api/types/config';
import type { Locale } from '../../api/types/common';
import { quickAccessFor, sidebarFor } from '../../mocks/seed/cms';
import type { Role } from '../../theme/roleThemes';
import { applyToQuickAccess, applyToSidebar } from './cmsTexts';

function navItem(w: CmsNavItemWire, index: number): CmsNavItem | null {
  const key = w.key ?? w.id;
  if (!key) {
    return null;
  }
  return {
    key,
    icon: w.icon ?? 'circle',
    label: w.label ?? '',
    sortOrder: w.sortOrder ?? w.order ?? index,
    isEnabled: w.isEnabled ?? true,
    badgeKey: (w.badgeKey ?? null) as BadgeKey | null,
  };
}

function navItems(list: CmsNavItemWire[] | null | undefined): CmsNavItem[] {
  return (list ?? []).map(navItem).filter((i): i is CmsNavItem => i !== null);
}

function isGroup(e: SidebarGroupWire | CmsNavItemWire): e is SidebarGroupWire {
  return Array.isArray((e as SidebarGroupWire).items);
}

function sidebarGroups(list: (SidebarGroupWire | CmsNavItemWire)[] | null | undefined): SidebarGroup[] {
  // The CMS saves an object here ({visibility}): not a menu.
  const entries = Array.isArray(list) ? list : [];
  if (entries.length === 0) {
    return [];
  }
  if (!entries.some(isGroup)) {
    // A flat list: one group without a heading.
    return [{ key: 'main', label: null, items: navItems(entries as CmsNavItemWire[]) }];
  }
  return (entries as SidebarGroupWire[])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((g, i) => ({ key: g.key ?? g.id ?? `group${i}`, label: g.label ?? null, items: navItems(g.items) }))
    .filter(g => g.items.length > 0);
}

export function normalizeCmsConfig(wire: CmsConfigWire, role: Role, locale: Locale): CmsConfig {
  const wireSidebar = sidebarGroups(wire.sidebar);
  const labels = wire.labels ?? {};
  // The backend drops the `{visibility}` object the CMS saves under `sidebar`; the CMS repeats it in `ui` (ADR-070).
  const visibility = (wire.ui?.drawerVisibility ?? {}) as Record<string, unknown>;
  const sidebar = applyToSidebar(wireSidebar.length > 0 ? wireSidebar : sidebarFor(role, locale), role, labels, visibility);
  const quickItems = navItems(wire.quickAccess?.items);
  const fallbackQuick: QuickAccessConfig = quickAccessFor(role, locale);
  return {
    cmsVersion: wire.cmsVersion ?? 0,
    direction: wire.direction ?? (locale === 'ar' ? 'rtl' : 'ltr'),
    academicConfig: wire.academicConfig ?? {},
    settings: wire.settings ?? {},
    theme: wire.theme ?? {},
    school: wire.school ?? {},
    labels,
    help: wire.help ?? {},
    quickAccess: applyToQuickAccess(
      quickItems.length > 0
        ? {
            columns: wire.quickAccess?.columns ?? fallbackQuick.columns,
            rowsPerPage: wire.quickAccess?.rowsPerPage ?? fallbackQuick.rowsPerPage,
            alignment: wire.quickAccess?.alignment ?? fallbackQuick.alignment,
            items: quickItems,
          }
        : fallbackQuick,
      sidebar,
      role,
      labels,
    ),
    sidebar,
    links: { privacyPolicy: wire.links?.privacyPolicy ?? undefined },
  };
}
