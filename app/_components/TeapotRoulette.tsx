'use client';

import { useRef, useState } from 'react';
import { createBoard, parseBrewResponse, SLOTS, type Board } from '../../lib/brew';
import { GameScreen, type GameState } from './GameScreen';

export type BrewRequester = (slot: number, board: Board) => Promise<Response>;

const defaultRequestBrew: BrewRequester = (slot, board) =>
  fetch('/api/brew', {
    method: 'POST',
    cache: 'no-store',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ slot, board }),
  });

export interface TeapotRouletteProps {
  /** Replaceable for Storybook; the app always uses `POST /api/brew`. */
  requestBrew?: BrewRequester;
}

/**
 * Spinning is local. Stopping sends the visible slot once and verifies the server reply.
 */
export function TeapotRoulette({ requestBrew = defaultRequestBrew }: TeapotRouletteProps) {
  const [state, setState] = useState<GameState>({ phase: 'title' });
  const [board, setBoard] = useState<Board>(SLOTS);
  const busy = useRef(false);

  const startRound = () => {
    setBoard(createBoard());
    setState({ phase: 'idle' });
  };

  const pour = async (slot: number, stoppedJustNow = false) => {
    if (busy.current) return;
    busy.current = true;
    setState({ phase: 'pouring', slot });

    const fail = (message: string, detail?: string) => {
      setState({ phase: 'error', slot, message, detail });
      busy.current = false;
    };

    // Let the player see the stopped wheel before the network response can appear.
    if (stoppedJustNow) await new Promise<void>((resolve) => setTimeout(resolve, 250));

    let response: Response;
    try {
      response = await requestBrew(slot, board);
    } catch (error) {
      fail('通信に失敗しました。もう一度お試しください。', error instanceof Error ? error.message : undefined);
      return;
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      fail('ティーポットの返事を読み取れませんでした。もう一度お試しください。', `HTTP ${response.status}: JSON を解析できません`);
      return;
    }

    // 418 is a normal result here even though response.ok is false.
    const parsed = parseBrewResponse(response.status, json, board);
    if (!parsed.ok) {
      fail('ティーポットの返事が食い違っています。もう一度お試しください。', parsed.reason);
      return;
    }

    if (parsed.body.slot !== slot) {
      fail('ティーポットの返事が食い違っています。もう一度お試しください。', '停止位置と応答のマスが一致しません');
      return;
    }
    setState({ phase: 'result', outcome: parsed.outcome, httpStatus: response.status, slot });
    busy.current = false;
  };

  return (
    <GameScreen
      state={state}
      board={board}
      onStart={startRound}
      onSpin={() => setState({ phase: 'spinning' })}
      onBrake={() => setState({ phase: 'braking' })}
      onStop={(slot) => void pour(slot, true)}
      onRetry={(slot) => void pour(slot)}
      onPlayAgain={startRound}
      onReturnToTitle={() => setState({ phase: 'title' })}
    />
  );
}
