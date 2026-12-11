// The drawer as data (ARCHITECTURE §7). The CMS gives groups, order, labels, icons and which counter each
// item shows; the app gives the routes it knows. Pure, so it is unit-tested without a navigator.
// - items whose key the app does not map are hidden (an old app meets a newer CMS);
// - disabled items are hidden; items sort by `sortOrder`; groups left empty disappear;
// - the badge is whatever GET /badges says for the item's `badgeKey` (never computed here).
import type { Badges, CmsConfig, CmsNavItem, SidebarGroup } from '../api/types/config';

export interface DrawerItemModel {
  key: string;
  label: string;
  icon: string;
  /** Count to show; undefined or 0 = no badge. */
  badge?: number;
}

export interface DrawerGroupModel {
  key: string;
  label?: string;
  items: DrawerItemModel[];
}

/** The count GET /badges gives for an item's `badgeKey`; undefined when none or 0. */
export function badgeOf(item: CmsNavItem, badges: Badges | undefined): number | undefined {
  if (!item.badgeKey || !badges) {
    return undefined;
  }
  const value = (badges as unknown as Record<string, unknown>)[item.badgeKey];
  return typeof value === 'number' && value > 0 ? value : undefined;
}

export function buildDrawerModel(
  sidebar: SidebarGroup[] | undefined,
  knownKeys: ReadonlySet<string>,
  badges?: Badges,
): DrawerGroupModel[] {
  return (sidebar ?? [])
    .map(group => ({
      key: group.key,
      label: group.label ?? undefined,
      items: group.items
        .filter(item => item.isEnabled && knownKeys.has(item.key))
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(item => ({
          key: item.key,
          // Already in the requested locale. `labels` (free-form overrides) has no agreed keys yet (ADR-012).
          label: item.label,
          icon: item.icon,
          badge: badgeOf(item, badges),
        })),
    }))
    .filter(group => group.items.length > 0);
}

/** The CMS label of a route key (for screen titles), or undefined. */
export function labelForKey(config: Pick<CmsConfig, 'sidebar'> | undefined, key: string): string | undefined {
  for (const group of config?.sidebar ?? []) {
    const item = group.items.find(i => i.key === key);
    if (item) {
      return item.label;
    }
  }
  return undefined;
}
