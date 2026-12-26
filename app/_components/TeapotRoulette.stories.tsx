import type { Meta, StoryObj } from '@storybook/react-vite';
import { brewBodyForSlot, OUTCOMES, type Board } from '../../lib/brew';
import { TeapotRoulette, type BrewRequester } from './TeapotRoulette';

/**
 * Interactive controller stories. Storybook has no Worker, so these stories replace
 * the request with an in-browser stub. The app itself always calls POST /api/brew.
 */
const stub =
  (make: (slot: number, board: Board) => Response | Promise<Response>, delayMs = 400): BrewRequester =>
  (slot, board) =>
    new Promise((resolve, reject) => {
      setTimeout(() => {
        Promise.resolve()
          .then(() => make(slot, board))
          .then(resolve, reject);
      }, delayMs);
    });

const jsonResponse = (slot: number, board: Board) => {
  const body = brewBodyForSlot(slot, board);
  return new Response(JSON.stringify(body), {
    status: OUTCOMES[body.result].status,
    headers: { 'Content-Type': 'application/json' },
  });
};

const meta = {
  title: 'Game/TeapotRoulette (interactive)',
  component: TeapotRoulette,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof TeapotRoulette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ManualStop: Story = { args: { requestBrew: stub(jsonResponse) } };
export const NetworkFailure: Story = {
  args: {
    requestBrew: stub(() => {
      throw new TypeError('Failed to fetch');
    }),
  },
};
