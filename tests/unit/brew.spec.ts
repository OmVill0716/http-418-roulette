import { expect, test } from '@playwright/test';
import {
  OUTCOMES,
  SLOTS,
  SLOT_COUNT,
  brewBodyForSlot,
  createBoard,
  isBoard,
  parseBrewResponse,
  type DrinkResult,
} from '../../lib/brew';

test('each of the six allocations fills twelve slots with one green tea', () => {
  expect(SLOT_COUNT).toBe(12);
  for (let blackTea = 3; blackTea <= 8; blackTea += 1) {
    const board = createBoard(() => (blackTea - 3 + 0.5) / 6);
    expect(isBoard(board)).toBe(true);
    const counts: Record<DrinkResult, number> = { black_tea: 0, coffee: 0, green_tea: 0 };
    for (const slot of board) counts[slot] += 1;
    expect(counts).toEqual({ black_tea: blackTea, coffee: 11 - blackTea, green_tea: 1 });
  }
});

test('no allocation puts three identical drinks next to each other on the circular board', () => {
  for (let blackTea = 3; blackTea <= 8; blackTea += 1) {
    for (let offset = 0; offset < SLOT_COUNT; offset += 1) {
      const rolls = [(blackTea - 3 + 0.5) / 6, 0.5, offset / SLOT_COUNT];
      const board = createBoard(() => rolls.shift()!);
      for (let slot = 0; slot < SLOT_COUNT; slot += 1) {
        const drink = board[slot];
        expect(board[(slot + 1) % SLOT_COUNT] === drink && board[(slot + 2) % SLOT_COUNT] === drink).toBe(false);
      }
    }
  }
});

test('each outcome maps to the contract status, mood, message and image', () => {
  expect(OUTCOMES.black_tea).toMatchObject({ status: 200, mood: 'happy', message: '紅茶なら大歓迎！', image: '/assets/teapot_black_tea.webp' });
  expect(OUTCOMES.coffee).toMatchObject({ status: 418, mood: 'annoyed', message: 'コーヒーは勘弁', image: '/assets/teapot_coffee.webp' });
  expect(OUTCOMES.green_tea).toMatchObject({ status: 206, mood: 'reluctant', message: '緑茶なら…まあいいだろう', image: '/assets/teapot_green_tea.webp' });
});

test('parseBrewResponse accepts every valid slot, including 418', () => {
  SLOTS.forEach((result, slot) => {
    const body = brewBodyForSlot(slot);
    const parsed = parseBrewResponse(OUTCOMES[result].status, JSON.parse(JSON.stringify(body)));
    expect(parsed).toMatchObject({ ok: true, body: { result, slot } });
  });
});

test('parseBrewResponse rejects unknown or contradictory responses', () => {
  const coffee = brewBodyForSlot(0);
  const cases: Array<[number, unknown]> = [
    [500, coffee],
    [200, coffee],
    [418, null],
    [418, 'coffee'],
    [418, { ...coffee, status: 200 }],
    [418, { ...coffee, result: 'black_tea' }],
    [418, { ...coffee, result: 'espresso' }],
    [418, { ...coffee, message: '紅茶なら大歓迎！' }],
    [418, { ...coffee, slot: 1 }],
    [418, { ...coffee, slot: 99 }],
    [418, { ...coffee, slot: '0' }],
    [418, { status: 418, result: 'coffee' }],
  ];
  for (const [status, json] of cases) {
    expect(parseBrewResponse(status, json).ok, JSON.stringify([status, json])).toBe(false);
  }
});
