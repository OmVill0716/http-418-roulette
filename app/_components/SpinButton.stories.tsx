import type { Meta, StoryObj } from '@storybook/react-vite';
import { SpinButton } from './SpinButton';

const meta = {
  title: 'Game/SpinButton',
  component: SpinButton,
  args: { mode: 'spin' },
} satisfies Meta<typeof SpinButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};
export const Stop: Story = { args: { mode: 'stop' } };
export const Braking: Story = { args: { mode: 'braking' } };
export const Pouring: Story = { args: { mode: 'pouring' } };
export const Mobile: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } };
