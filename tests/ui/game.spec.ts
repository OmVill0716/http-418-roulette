import { expect, test, type Page, type Route } from '@playwright/test';
import { OUTCOMES, SLOTS, brewBodyForSlot, type Board, type DrinkResult } from '../../lib/brew';

const API = '**/api/brew';

function slotOf(result: DrinkResult): number {
  return SLOTS.lastIndexOf(result);
}

async function fulfillSlot(route: Route): Promise<void> {
  const { slot, board } = route.request().postDataJSON();
  const body = brewBodyForSlot(slot, board);
  await route.fulfill({ status: body.status, contentType: 'application/json', body: JSON.stringify(body) });
}

async function readBoard(page: Page): Promise<Board> {
  const board = await page.getByTestId('wheel').getAttribute('data-board');
  return (board ?? '').split(',') as DrinkResult[];
}

async function openRoulette(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'はじめる' }).click();
}

async function spin(page: Page): Promise<void> {
  await page.getByRole('button', { name: '回す', exact: true }).click();
  await expect(page.getByTestId('wheel')).toHaveAttribute('data-state', 'spinning');
}

async function stopOn(page: Page, slot: number, presses = 1): Promise<void> {
  // With reduced motion, each displayed slot stays under the pointer for a full step.
  // Click when that frame appears, without relying on a wall-clock sleep.
  await page.evaluate(({ slot, presses }) => new Promise<void>((resolve, reject) => {
    const wheel = document.querySelector('[data-testid="wheel"]');
    const button = document.querySelector<HTMLButtonElement>('[data-testid="spin-button"]');
    if (!wheel || !button) { reject(new Error('Roulette not found')); return; }
    const observer = new MutationObserver(clickWhenReady);
    const timeout = setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Slot ${slot} did not reach the pointer`));
    }, 5000);
    function clickWhenReady() {
      if (wheel?.getAttribute('data-pointer-slot') !== String(slot)) return;
      observer.disconnect();
      clearTimeout(timeout);
      for (let press = 0; press < presses; press += 1) button?.click();
      resolve();
    }
    observer.observe(wheel, { attributes: true, attributeFilter: ['data-pointer-slot'] });
    clickWhenReady();
  }), { slot, presses });
}

async function expectResult(page: Page, result: DrinkResult): Promise<void> {
  const outcome = OUTCOMES[result];
  const panel = page.getByTestId('result');
  await expect(panel).toHaveAttribute('data-result', result);
  await expect(panel).toHaveAttribute('data-status', String(outcome.status));
  await expect(page.getByTestId('result-status')).toHaveText(`HTTP ${outcome.status}`);
  await expect(page.getByTestId('result-message')).toHaveText(outcome.message);
  await expect(page.getByTestId('result-image')).toHaveAttribute('src', outcome.image);
  await expect(page.getByTestId('wheel')).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const result of ['black_tea', 'coffee', 'green_tea'] as const) {
  test(`stopping on ${result} sends the visible slot and shows HTTP ${OUTCOMES[result].status}`, async ({ page }) => {
    const slots: number[] = [];
    let allowResponse!: () => void;
    const gate = new Promise<void>((resolve) => { allowResponse = resolve; });
    await page.route(API, async (route) => {
      const { slot } = route.request().postDataJSON();
      slots.push(slot);
      await gate;
      await fulfillSlot(route);
    });

    await openRoulette(page);
    await spin(page);
    const wheel = page.getByTestId('wheel');
    await expect(wheel).not.toHaveAttribute('data-pointer-slot', '0');
    expect(slots).toEqual([]);

    const target = (await readBoard(page)).lastIndexOf(result);
    await stopOn(page, target);
    await expect(wheel).toHaveAttribute('data-state', 'stopped');
    await expect(wheel).toHaveAttribute('data-pointer-slot', String(target));
    await expect(page.getByTestId('spin-button')).toBeDisabled();
    await expect(page.getByTestId('result')).toHaveCount(0);
    await expect.poll(() => slots).toEqual([target]);
    allowResponse();
    await expectResult(page, result);
  });
}

test('repeated Stop clicks make only one request per spin', async ({ page }) => {
  const slots: number[] = [];
  await page.route(API, async (route) => {
    const { slot } = route.request().postDataJSON();
    slots.push(slot);
    await fulfillSlot(route);
  });
  await openRoulette(page);

  const expected: number[] = [];
  for (const result of ['black_tea', 'coffee'] as const) {
    const slot = (await readBoard(page)).lastIndexOf(result);
    expected.push(slot);
    await spin(page);
    await stopOn(page, slot, 5);
    await expectResult(page, result);
    await page.getByRole('button', { name: 'もう一度遊ぶ' }).click();
  }

  expect(slots).toEqual(expected);
});

const failures: Array<{ name: string; respond: (route: Route) => Promise<void>; message: RegExp }> = [
    { name: 'network failure', respond: (route) => route.abort('failed'), message: /通信に失敗しました/ },
    {
      name: 'malformed JSON',
      respond: (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":200,' }),
      message: /読み取れませんでした/,
    },
    {
      name: 'server error page',
      respond: (route) => route.fulfill({ status: 500, contentType: 'text/html', body: '<h1>500</h1>' }),
      message: /読み取れませんでした/,
    },
    {
      name: 'status/result conflict',
      respond: (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(brewBodyForSlot(slotOf('coffee'))) }),
      message: /食い違っています/,
    },
    {
      name: 'JSON status differs from HTTP status',
      respond: (route) =>
        route.fulfill({
          status: 418,
          contentType: 'application/json',
          body: JSON.stringify({ ...brewBodyForSlot(slotOf('coffee')), status: 200 }),
        }),
      message: /食い違っています/,
    },
    {
      name: 'unknown result',
      respond: (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ...brewBodyForSlot(slotOf('black_tea')), result: 'espresso' }),
        }),
      message: /食い違っています/,
    },
    {
      name: 'slot that does not match the result',
      respond: (route) => {
        const { slot, board } = route.request().postDataJSON();
        return route.fulfill({
          status: 206,
          contentType: 'application/json',
          body: JSON.stringify({ ...brewBodyForSlot(slot, board), slot: (slot + 1) % board.length }),
        });
      },
      message: /食い違っています/,
    },
  ];

for (const failure of failures) {
  test(`${failure.name} shows an error and retries the same stop slot`, async ({ page }) => {
    const requested: { slot: number; board: Board }[] = [];
    await page.route(API, async (route) => {
      requested.push(route.request().postDataJSON());
      if (requested.length === 1) await failure.respond(route);
      else await fulfillSlot(route);
    });
    await openRoulette(page);
    const board = await readBoard(page);
    const slot = board.indexOf('green_tea');
    await spin(page);
    await stopOn(page, slot);

    const error = page.getByTestId('error');
    await expect(error).toContainText(failure.message);
    await expect(page.getByTestId('result')).toHaveCount(0);
    await expect(page.getByTestId('wheel')).toHaveAttribute('data-pointer-slot', String(slot));
    await page.getByTestId('retry-button').click();
    await expectResult(page, 'green_tea');
    expect(requested).toEqual([{ slot, board }, { slot, board }]);
  });
}

test('title, roulette and result fit the viewport', async ({ page }) => {
  await page.route(API, fulfillSlot);
  await page.goto('/');
  const viewport = page.viewportSize()!;
  async function expectFits(locator: ReturnType<Page['getByTestId']>) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    const box = await locator.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  }

  await expectFits(page.locator('img[src="/assets/teapot_title.webp"]'));
  await page.getByRole('button', { name: 'はじめる' }).click();
  await expectFits(page.getByTestId('wheel'));
  await expectFits(page.getByTestId('spin-button'));
  await expect.poll(() => page.locator('[data-testid="wheel"] canvas').evaluate((canvas: HTMLCanvasElement) =>
    canvas.width === Math.round(canvas.clientWidth * window.devicePixelRatio),
  )).toBe(true);
  await spin(page);
  await stopOn(page, (await readBoard(page)).lastIndexOf('coffee'));
  await expectResult(page, 'coffee');
  await expectFits(page.getByTestId('result-image'));
  await page.screenshot({ path: test.info().outputPath('result.png'), fullPage: true });
});

test('each round shows a new allocation before spinning and keeps it until Stop', async ({ page }) => {
  await page.route(API, fulfillSlot);
  await page.goto('/');
  await page.evaluate(() => { Math.random = () => 0; });
  await page.getByRole('button', { name: 'はじめる' }).click();
  const counts = page.getByRole('list', { name: '今回のマス数' });
  await expect(counts).toContainText('紅茶 3');
  await expect(counts).toContainText('コーヒー豆 8');
  await expect(counts).toContainText('緑茶 1');
  const first = await readBoard(page);
  await spin(page);
  expect(await readBoard(page)).toEqual(first);
  await stopOn(page, first.indexOf('green_tea'));
  await expectResult(page, 'green_tea');

  await page.evaluate(() => { Math.random = () => 0.999; });
  await page.getByRole('button', { name: 'もう一度遊ぶ' }).click();
  await expect(counts).toContainText('紅茶 8');
  await expect(counts).toContainText('コーヒー豆 3');
  await expect(counts).toContainText('緑茶 1');
});
