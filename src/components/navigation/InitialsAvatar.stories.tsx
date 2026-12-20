// Round initials-or-photo avatar (internal helper of IdentityCard, DrawerHeader, ChildCard).
import type { Meta, StoryObj } from '@storybook/react-native';
import { InitialsAvatar } from './InitialsAvatar';

const meta = { title: 'Navigation/InitialsAvatar', component: InitialsAvatar, args: { initials: 'OH' } } satisfies Meta<typeof InitialsAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Large: Story = { args: { variant: 'title1', size: 96 } };
