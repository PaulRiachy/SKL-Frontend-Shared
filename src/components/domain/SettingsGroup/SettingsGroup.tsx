// Blueprint C66 SettingsGroup. Settings (#35) and the Profile preferences (#33): an overline label over a
// card of rows with an accent-soft icon tile (prototype `.set-label`, `.set-row`, `.set-ic`).
// Row kinds: toggle (only the switch is tappable) · link (value + chevron) · info (value).
import React from 'react';
import { ListGroup, type ListGroupRow } from '../../data-display/ListGroup';
import type { IconName } from '../../primitives/Icon';
import { Toggle } from '../../primitives/Toggle';

interface BaseRow {
  key: string;
  label: string;
  icon: IconName;
  /** Muted line under the label. */
  hint?: string;
}

export type SettingsRow =
  | (BaseRow & {
      kind: 'toggle';
      value: boolean;
      /** Return the save promise: the switch flips back if it rejects. */
      onChange: (next: boolean) => void | Promise<unknown>;
      onError?: (error: unknown) => void;
      disabled?: boolean;
    })
  | (BaseRow & { kind: 'link'; value?: string; onPress: () => void })
  | (BaseRow & { kind: 'info'; value: string });

export interface SettingsGroupProps {
  label: string;
  rows: SettingsRow[];
  /** Rows get `<testID>.<key>`, switches `<testID>.<key>.switch`. */
  testID?: string;
}

export function SettingsGroup({ label, rows, testID = 'settingsGroup' }: SettingsGroupProps) {
  const listRows = rows.map((row): ListGroupRow => {
    const id = `${testID}.${row.key}`;
    const base = { key: row.key, title: row.label, subtitle: row.hint, icon: row.icon, testID: id };
    switch (row.kind) {
      case 'toggle':
        return {
          ...base,
          labelledByTrailing: true,
          trailing: (
            <Toggle
              value={row.value}
              onChange={row.onChange}
              onError={row.onError}
              disabled={row.disabled}
              accessibilityLabel={row.label}
              accessibilityHint={row.hint}
              testID={`${id}.switch`}
            />
          ),
        };
      case 'link':
        return { ...base, value: row.value, chevron: true, onPress: row.onPress };
      default:
        return { ...base, value: row.value };
    }
  });
  return <ListGroup label={label} rows={listRows} testID={testID} />;
}
