import type { Meta, StoryObj } from '@storybook/react-vite';
import { OUTCOMES } from '../../lib/brew';
import { ResultPanel } from './ResultPanel';

const meta = {
  title: 'Game/ResultPanel',
  component: ResultPanel,
  args: { outcome: OUTCOMES.black_tea, httpStatus: 200 },
} satisfies Meta<typeof ResultPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BlackTea200: Story = {};
export const Coffee418: Story = { args: { outcome: OUTCOMES.coffee, httpStatus: 418 } };
export const GreenTea206: Story = { args: { outcome: OUTCOMES.green_tea, httpStatus: 206 } };
export const MobileCoffee418: Story = {
  args: { outcome: OUTCOMES.coffee, httpStatus: 418 },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};
