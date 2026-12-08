// Home quick-access tiles as data (ARCHITECTURE §7, blueprint C05). Same rules as the drawer (drawerModel):
// order, labels, icons and visibility come from GET /cms/config `quickAccess`; keys the app doesn't map
// and disabled items are hidden; the badge is whatever GET /badges says (never computed here).
import type { Badges, QuickAccessConfig } from '../api/types/config';
import { badgeOf } from './drawerModel';

export interface QuickAccessItemModel {
  key: string;
  icon: string;
  label: string;
  badge?: number;
}

export interface QuickAccessModel {
  columns: number;
  rowsPerPage: number;
  alignment: 'start' | 'center';
  items: QuickAccessItemModel[];
}

/** Prototype `.qpage`: 4 columns × 2 rows. */
export const DEFAULT_QUICK_ACCESS = { columns: 4, rowsPerPage: 2, alignment: 'start' } as const;

export function buildQuickAccessModel(
  config: QuickAccessConfig | undefined,
  knownKeys: ReadonlySet<string>,
  badges?: Badges,
): QuickAccessModel {
  return {
    columns: config?.columns && config.columns > 0 ? config.columns : DEFAULT_QUICK_ACCESS.columns,
    rowsPerPage: config?.rowsPerPage && config.rowsPerPage > 0 ? config.rowsPerPage : DEFAULT_QUICK_ACCESS.rowsPerPage,
    alignment: config?.alignment ?? DEFAULT_QUICK_ACCESS.alignment,
    items: (config?.items ?? [])
      .filter(item => item.isEnabled && knownKeys.has(item.key))
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(item => ({ key: item.key, icon: item.icon, label: item.label, badge: badgeOf(item, badges) })),
  };
}
