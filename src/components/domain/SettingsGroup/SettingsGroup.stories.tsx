// Blueprint C66 SettingsGroup: switches; value + chevron; info.
import type { Meta, StoryObj } from '@storybook/react-native';
import { SettingsGroup } from './SettingsGroup';

const meta = {
  title: 'Domain/SettingsGroup',
  component: SettingsGroup,
  args: { label: 'Notifications', rows: [] },
} satisfies Meta<typeof SettingsGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Toggles: Story = {
  args: {
    rows: [
      { kind: 'toggle', key: 'push', label: 'Push notifications', icon: 'bell', value: true, onChange: () => {} },
      { kind: 'toggle', key: 'email', label: 'Email notifications', icon: 'mail', value: false, onChange: () => {} },
      { kind: 'toggle', key: 'bio', label: 'Fingerprint or face login', hint: 'Set up a fingerprint first', icon: 'scan-face', value: false, disabled: true, onChange: () => {} },
    ],
  },
};
export const Links: Story = {
  args: {
    label: 'Preferences',
    rows: [
      { kind: 'link', key: 'language', label: 'Language', icon: 'globe', value: 'English', onPress: () => {} },
      { kind: 'link', key: 'appearance', label: 'Appearance', icon: 'sun', value: 'System', onPress: () => {} },
      { kind: 'info', key: 'version', label: 'Version', icon: 'info', value: '1.0' },
    ],
  },
};
