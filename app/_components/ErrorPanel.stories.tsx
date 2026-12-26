import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorPanel } from './ErrorPanel';

const meta = {
  title: 'Game/ErrorPanel',
  component: ErrorPanel,
  args: {
    message: '通信に失敗しました。もう一度お試しください。',
    detail: 'Failed to fetch',
    onRetry: () => {},
  },
} satisfies Meta<typeof ErrorPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NetworkError: Story = {};
export const MalformedJson: Story = {
  args: {
    message: 'ティーポットの返事を読み取れませんでした。もう一度お試しください。',
    detail: 'HTTP 200: JSON を解析できません',
  },
};
export const ContradictoryResponse: Story = {
  args: {
    message: 'ティーポットの返事が食い違っています。もう一度お試しください。',
    detail: 'result coffee does not match HTTP 200',
  },
};
export const Mobile: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } };
