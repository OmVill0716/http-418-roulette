import { OUTCOMES, brewBodyForSlot, isBoard, isWheelSlot } from '../../../lib/brew';

export const dynamic = 'force-dynamic';

/**
 * POST /api/brew
 *
 * Validates the submitted stop slot and answers with the matching real HTTP status:
 * 200 for black tea, 418 for coffee, and 206 for green tea. The 206 is a deliberate joke:
 * the body is always the complete JSON object, with no Range handling.
 */
export async function POST(request: Request): Promise<Response> {
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== 'object'
      || !('slot' in input) || !isWheelSlot(input.slot)
      || !('board' in input) || !isBoard(input.board)) {
    return Response.json({ error: 'invalid slot or board' }, {
      status: 400,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const body = brewBodyForSlot(input.slot, input.board);
  const outcome = OUTCOMES[body.result];

  return new Response(JSON.stringify(body), {
    status: outcome.status,
    statusText: outcome.statusText,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Teapot-Mood': outcome.mood,
    },
  });
}
