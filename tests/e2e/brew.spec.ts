import { expect, test } from '@playwright/test';

const board = ['coffee', 'black_tea', 'coffee', 'black_tea', 'coffee', 'green_tea', 'coffee', 'black_tea', 'coffee', 'black_tea', 'coffee', 'coffee'] as const;
const outcomes = {
  black_tea: { status: 200, mood: 'happy', message: '紅茶なら大歓迎！', image: '/assets/teapot_black_tea.webp' },
  coffee: { status: 418, mood: 'annoyed', message: 'コーヒーは勘弁', image: '/assets/teapot_coffee.webp' },
  green_tea: { status: 206, mood: 'reluctant', message: '緑茶なら…まあいいだろう', image: '/assets/teapot_green_tea.webp' },
};

test('the Worker maps each submitted slot to the real HTTP response', async ({ request }) => {
  for (const [slot, result] of board.entries()) {
    const { mood, ...expected } = outcomes[result];
    const response = await request.post('/api/brew', { data: { slot, board } });

    expect(response.status()).toBe(expected.status);
    const headers = response.headers();
    expect(headers['content-type']).toMatch(/^application\/json(?:\s*;|$)/i);
    expect(headers['cache-control']).toMatch(/(?:^|,)\s*no-store\s*(?:,|$)/i);
    expect(headers['x-teapot-mood']).toBe(mood);
    expect(await response.json()).toMatchObject({ ...expected, result, slot });
  }
});

test('the Worker rejects invalid stop slots or boards', async ({ request }) => {
  const requests = [
    {},
    { data: '{', headers: { 'Content-Type': 'application/json' } },
    ...[{}, { slot: -1 }, { slot: 12 }, { slot: 5.5 }, { slot: '5' }].map((data) => ({ data: { ...data, board } })),
    ...[undefined, board.slice(1), board.map((drink) => drink === 'green_tea' ? 'coffee' : drink),
      board.map((drink) => drink === 'coffee' ? 'black_tea' : drink)].map((value) => ({ data: { slot: 0, board: value } })),
  ];
  for (const options of requests) {
    const response = await request.post('/api/brew', options);
    expect(response.status()).toBe(400);
    expect(response.headers()['cache-control']).toBe('no-store');
    expect(await response.json()).toHaveProperty('error');
  }
});
