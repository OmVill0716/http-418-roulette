import type { Meta, StoryObj } from '@storybook/react-vite';
import { createBoard } from '../../lib/brew';
import { GameScreen } from './GameScreen';
import { pendingFor } from './fixtures';

const meta = {
  title: 'Game/GameScreen',
  component: GameScreen,
  parameters: { layout: 'fullscreen' },
  args: { state: { phase: 'idle' } },
} satisfies Meta<typeof GameScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

const mobile = { viewport: { value: 'mobile2', isRotated: false } };

export const Idle: Story = {};
export const ThreeBlackTea: Story = { args: { board: createBoard(() => 0) } };
export const EightBlackTea: Story = { args: { board: createBoard(() => 0.999) } };
export const Title: Story = { args: { state: { phase: 'title' } } };
export const Spinning: Story = { args: { state: { phase: 'spinning' } } };
export const Pouring: Story = { args: { state: { phase: 'pouring', slot: pendingFor('green_tea').slot } } };
export const BlackTea200: Story = { args: { state: { phase: 'result', ...pendingFor('black_tea') } } };
export const Coffee418: Story = { args: { state: { phase: 'result', ...pendingFor('coffee') } } };
export const GreenTea206: Story = { args: { state: { phase: 'result', ...pendingFor('green_tea') } } };
export const RetryableError: Story = {
  args: {
    state: {
      phase: 'error',
      slot: pendingFor('green_tea').slot,
      message: '通信に失敗しました。もう一度お試しください。',
      detail: 'Failed to fetch',
    },
  },
};

export const MobileIdle: Story = { globals: mobile };
export const MobileTitle: Story = { ...Title, globals: mobile };
export const MobileSpinning: Story = { ...Spinning, globals: mobile };
export const MobileGreenTea206: Story = { ...GreenTea206, globals: mobile };
export const MobileRetryableError: Story = { ...RetryableError, globals: mobile };
