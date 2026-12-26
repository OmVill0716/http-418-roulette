import type { Meta, StoryObj } from '@storybook/react-vite';
import { RouletteWheel } from './RouletteWheel';
import { firstSlotOf } from './fixtures';

const meta = {
  title: 'Game/RouletteWheel',
  component: RouletteWheel,
  args: { spinning: false, stopSlot: null },
} satisfies Meta<typeof RouletteWheel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};

export const Spinning: Story = { args: { spinning: true, stopSlot: null } };

export const StoppedOnBlackTea: Story = { args: { stopSlot: firstSlotOf('black_tea') } };
export const StoppedOnCoffee: Story = { args: { stopSlot: firstSlotOf('coffee') } };
export const StoppedOnGreenTea: Story = { args: { stopSlot: firstSlotOf('green_tea') } };

export const Mobile: Story = {
  args: { stopSlot: firstSlotOf('green_tea') },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};
