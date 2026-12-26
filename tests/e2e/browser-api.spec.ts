import { expect, test } from '@playwright/test';
import { SLOTS } from '../../lib/brew';

test('the browser can read the complete JSON from a real 206 response', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async (board) => {
    const response = await fetch('/api/brew', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot: 5, board }),
    });
    return {
      status: response.status,
      contentRange: response.headers.get('content-range'),
      body: await response.json(),
    };
  }, SLOTS);

  expect(result).toMatchObject({
    status: 206,
    contentRange: null,
    body: {
      status: 206,
      result: 'green_tea',
      message: '緑茶なら…まあいいだろう',
      image: '/assets/teapot_green_tea.webp',
      slot: 5,
    },
  });
});
