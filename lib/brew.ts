/**
 * Shared game definition used by both the API route and the browser.
 *
 * A round uses 12 slots: one green tea, three to eight black teas, and coffee in the rest.
 */

export type DrinkResult = 'black_tea' | 'coffee' | 'green_tea';
export type Board = readonly DrinkResult[];
export type TeapotMood = 'happy' | 'annoyed' | 'reluctant';

export interface Outcome {
  result: DrinkResult;
  status: 200 | 206 | 418;
  statusText: string;
  mood: TeapotMood;
  message: string;
  image: string;
  /** Label shown on the wheel and in the result panel. */
  label: string;
  /** Emoji shown on the wheel. */
  emoji: string;
  /** Slot fill color on the wheel. */
  color: string;
  /** Alternative text for the result image. */
  imageAlt: string;
}

export const OUTCOMES: Readonly<Record<DrinkResult, Outcome>> = {
  black_tea: {
    result: 'black_tea',
    status: 200,
    statusText: 'OK',
    mood: 'happy',
    message: '紅茶なら大歓迎！',
    image: '/assets/teapot_black_tea.webp',
    label: '紅茶',
    emoji: '🫖',
    color: '#d9922e',
    imageAlt: '紅茶を受け取って喜ぶティーポット',
  },
  coffee: {
    result: 'coffee',
    status: 418,
    statusText: "I'm a teapot",
    mood: 'annoyed',
    message: 'コーヒーは勘弁',
    image: '/assets/teapot_coffee.webp',
    label: 'コーヒー豆',
    emoji: '☕',
    color: '#6b4226',
    imageAlt: 'コーヒー豆を拒否するティーポット',
  },
  green_tea: {
    result: 'green_tea',
    status: 206,
    statusText: 'Partial Content',
    mood: 'reluctant',
    message: '緑茶なら…まあいいだろう',
    image: '/assets/teapot_green_tea.webp',
    label: '緑茶',
    emoji: '🍵',
    color: '#5f9e4a',
    imageAlt: '緑茶を渋々受け入れるティーポット',
  },
};

/**
 * An example board for previews and fixtures. Slots are ordered clockwise from 12 o'clock.
 */
export const SLOTS: readonly DrinkResult[] = Object.freeze([
  'coffee',
  'black_tea',
  'coffee',
  'black_tea',
  'coffee',
  'green_tea',
  'coffee',
  'black_tea',
  'coffee',
  'black_tea',
  'coffee',
  'coffee',
]);

export const SLOT_COUNT = 12;
const MIN_BLACK_TEA = 3;
const MAX_BLACK_TEA = 8;

export function createBoard(random = Math.random): Board {
  const blackTea = MIN_BLACK_TEA + Math.floor(random() * (MAX_BLACK_TEA - MIN_BLACK_TEA + 1));
  const coffee = SLOT_COUNT - 1 - blackTea;
  const moreCommon = blackTea > coffee ? 'black_tea' : 'coffee';
  const lessCommon = moreCommon === 'black_tea' ? 'coffee' : 'black_tea';
  const majority = Math.max(blackTea, coffee);
  const gaps = SLOT_COUNT - majority;
  const greenTeaGap = Math.floor(random() * gaps);
  const board: DrinkResult[] = [];

  // Share the majority slots evenly between the other drinks around the wheel.
  for (let gap = 0; gap < gaps; gap += 1) {
    board.push(gap === greenTeaGap ? 'green_tea' : lessCommon);
    const start = Math.floor((gap * majority) / gaps);
    const end = Math.floor(((gap + 1) * majority) / gaps);
    for (let i = start; i < end; i += 1) board.push(moreCommon);
  }

  const offset = Math.floor(random() * SLOT_COUNT);
  return [...board.slice(offset), ...board.slice(0, offset)];
}

export function isBoard(board: unknown): board is Board {
  if (!Array.isArray(board) || board.length !== SLOT_COUNT) return false;
  let blackTea = 0;
  let greenTea = 0;
  for (const drink of board) {
    if (drink === 'black_tea') blackTea += 1;
    else if (drink === 'green_tea') greenTea += 1;
    else if (drink !== 'coffee') return false;
  }
  return greenTea === 1 && blackTea >= MIN_BLACK_TEA && blackTea <= MAX_BLACK_TEA;
}

const STATUS_TO_RESULT = new Map<number, DrinkResult>(
  Object.values(OUTCOMES).map((outcome) => [outcome.status, outcome.result]),
);

export interface BrewBody {
  status: Outcome['status'];
  result: DrinkResult;
  message: string;
  image: string;
  /** Index into the submitted board where the player stopped the wheel. */
  slot: number;
}

export function isWheelSlot(slot: unknown): slot is number {
  return typeof slot === 'number' && Number.isInteger(slot) && slot >= 0 && slot < SLOT_COUNT;
}

export function brewBodyForSlot(slot: number, board: Board = SLOTS): BrewBody {
  const result = board[slot];
  if (result === undefined) {
    throw new RangeError(`slot out of range: ${slot}`);
  }
  const outcome = OUTCOMES[result];
  return {
    status: outcome.status,
    result: outcome.result,
    message: outcome.message,
    image: outcome.image,
    slot,
  };
}

export type BrewParseResult =
  | { ok: true; body: BrewBody; outcome: Outcome }
  | { ok: false; reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates an API response before displaying the result.
 * 418 is a normal game result even though `response.ok` is false.
 * Unknown or contradictory responses are rejected rather than treated as a draw.
 */
export function parseBrewResponse(httpStatus: number, json: unknown, board: Board = SLOTS): BrewParseResult {
  const expectedResult = STATUS_TO_RESULT.get(httpStatus);
  if (expectedResult === undefined) {
    return { ok: false, reason: `unexpected HTTP status ${httpStatus}` };
  }
  if (!isRecord(json)) {
    return { ok: false, reason: 'response body is not a JSON object' };
  }
  const { status, result, message, image, slot } = json;
  if (status !== httpStatus) {
    return { ok: false, reason: `JSON status ${String(status)} does not match HTTP ${httpStatus}` };
  }
  if (result !== expectedResult) {
    return { ok: false, reason: `result ${String(result)} does not match HTTP ${httpStatus}` };
  }
  const outcome = OUTCOMES[expectedResult];
  if (message !== outcome.message || image !== outcome.image) {
    return { ok: false, reason: 'message or image does not match the result' };
  }
  if (!isWheelSlot(slot) || board[slot] !== expectedResult) {
    return { ok: false, reason: `slot ${String(slot)} does not match the result` };
  }
  return {
    ok: true,
    body: { status: outcome.status, result: outcome.result, message: outcome.message, image: outcome.image, slot },
    outcome,
  };
}
