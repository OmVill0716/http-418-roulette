/**
 * E2E through the running Worker: no request is mocked. Each spin is driven from the
 * real screen, the real POST /api/brew response is captured, and the screen must agree with it.
 */
import { expect, test } from '@playwright/test';
import { isBoard, OUTCOMES, type Board, type BrewBody } from '../../lib/brew';

const SPINS = 3;

test('the game screen shows exactly what the real API returned', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const brewRequests: { slot: number; board: Board }[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/brew' && request.method() === 'POST') {
      brewRequests.push(request.postDataJSON());
    }
  });

  await page.goto('/');
  const game = page.getByTestId('game');
  await expect(game).toHaveAttribute('data-screen', 'title');
  await expect(page.getByTestId('wheel')).toHaveCount(0);
  const cover = page.locator('img[src="/assets/teapot_title.webp"]');
  await expect(cover).toBeVisible();
  await expect.poll(() => cover.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({ path: test.info().outputPath('title.png'), fullPage: true });
  await page.getByRole('button', { name: 'はじめる' }).click();
  await expect(game).toHaveAttribute('data-screen', 'roulette');
  await expect(page.getByTestId('wheel')).toHaveAttribute('data-state', 'idle');
  expect(brewRequests).toEqual([]);

  for (let spin = 1; spin <= SPINS; spin += 1) {
    const wheel = page.getByTestId('wheel');
    const board = (await wheel.getAttribute('data-board'))?.split(',');
    expect(isBoard(board)).toBe(true);
    const initialSlot = await wheel.getAttribute('data-pointer-slot');
    await page.getByRole('button', { name: '回す', exact: true }).click();
    await expect(wheel).toHaveAttribute('data-state', 'spinning');
    await expect(wheel).not.toHaveAttribute('data-pointer-slot', initialSlot ?? '');
    expect(brewRequests).toHaveLength(spin - 1);

    const responsePromise = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/brew' && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: '止める', exact: true }).click();
    await expect(wheel).toHaveAttribute('data-state', 'braking');
    await expect(page.getByRole('button', { name: '停止中', exact: true })).toBeDisabled();
    expect(brewRequests).toHaveLength(spin - 1);
    const response = await responsePromise;

    const status = response.status();
    const body = (await response.json()) as BrewBody;
    const outcome = OUTCOMES[body.result];
    expect(outcome, `unexpected result ${body.result}`).toBeDefined();
    expect(status).toBe(outcome.status);
    expect(body.status).toBe(status);
    expect(board?.[body.slot]).toBe(body.result);
    expect(brewRequests[spin - 1]).toEqual({ slot: body.slot, board });
    const headers = response.headers();
    expect(headers['x-teapot-mood']).toBe(outcome.mood);
    expect(headers['cache-control']).toContain('no-store');

    const panel = page.getByTestId('result');
    await expect(panel).toBeVisible({ timeout: 15_000 });
    await expect(panel).toHaveAttribute('data-status', String(status));
    await expect(panel).toHaveAttribute('data-result', body.result);
    await expect(page.getByTestId('result-status')).toHaveText(`HTTP ${status}`);
    await expect(page.getByTestId('result-message')).toHaveText(body.message);
    const image = page.getByTestId('result-image');
    await expect(image).toHaveAttribute('src', body.image);
    await expect
      .poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth))
      .toBeGreaterThan(0);

    await expect(game).toHaveAttribute('data-screen', 'result');
    await expect(wheel).toHaveCount(0);
    expect(brewRequests).toHaveLength(spin);
    if (spin < SPINS) {
      await page.getByRole('button', { name: 'もう一度遊ぶ' }).click();
      await expect(game).toHaveAttribute('data-screen', 'roulette');
    }
  }

  await page.screenshot({ path: test.info().outputPath('worker-result.png'), fullPage: true });
  await page.getByRole('button', { name: 'タイトルへ戻る' }).click();
  await expect(game).toHaveAttribute('data-screen', 'title');
  expect(brewRequests).toHaveLength(SPINS);
});

test('the Worker serves the three result images as WebP', async ({ request }) => {
  for (const outcome of Object.values(OUTCOMES)) {
    const response = await request.get(outcome.image);
    expect(response.status(), outcome.image).toBe(200);
    expect(response.headers()['content-type']).toContain('image/webp');
    const bytes = await response.body();
    expect(bytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
  }
});
