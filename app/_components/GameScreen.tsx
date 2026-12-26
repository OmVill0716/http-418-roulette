'use client';

import { OUTCOMES, SLOTS, type Board, type Outcome } from '../../lib/brew';
import { useEffect, useRef } from 'react';
import { ErrorPanel } from './ErrorPanel';
import { ResultPanel } from './ResultPanel';
import { RouletteWheel, type WheelHandle } from './RouletteWheel';
import { SpinButton } from './SpinButton';
import styles from './GameScreen.module.css';
import buttonStyles from './SpinButton.module.css';

export interface PendingResult {
  outcome: Outcome;
  httpStatus: number;
  slot: number;
}

export type GameState =
  | { phase: 'title' | 'idle' | 'spinning' | 'braking' }
  | { phase: 'pouring'; slot: number }
  | ({ phase: 'result' } & PendingResult)
  | { phase: 'error'; slot: number; message: string; detail?: string };

export interface GameScreenProps {
  state: GameState;
  board?: Board;
  onStart?: () => void;
  onSpin?: () => void;
  onBrake?: () => void;
  onStop?: (slot: number) => void;
  onRetry?: (slot: number) => void;
  onPlayAgain?: () => void;
  onReturnToTitle?: () => void;
}

export function GameScreen({ state, board = SLOTS, onStart, onSpin, onBrake, onStop, onRetry, onPlayAgain, onReturnToTitle }: GameScreenProps) {
  const screen = state.phase === 'title' ? 'title' : state.phase === 'result' ? 'result' : 'roulette';
  const heading = useRef<HTMLHeadingElement>(null);
  const previousScreen = useRef(screen);
  const wheel = useRef<WheelHandle>(null);

  useEffect(() => {
    if (previousScreen.current !== screen) {
      heading.current?.focus();
      previousScreen.current = screen;
    }
  }, [screen]);

  const spinning = state.phase === 'spinning';
  const braking = state.phase === 'braking';
  const pouring = state.phase === 'pouring';
  const stopSlot = state.phase === 'pouring' || state.phase === 'error' ? state.slot : null;

  return (
    <main className={styles.screen} data-testid="game" data-screen={screen} data-phase={state.phase}>
      {state.phase === 'title' ? (
        <>
          <h1 ref={heading} tabIndex={-1} className={styles.visuallyHidden}>
            418 I’m a teapot — 茶葉 vs コーヒー豆 ルーレット
          </h1>
          <img className={styles.cover} src="/assets/teapot_title.webp" alt="" width={1440} height={810} />
          <p className={styles.hint}>ティーポットに一杯どうぞ。どんなHTTPステータスが返ってくる？</p>
          <button className={buttonStyles.button} type="button" onClick={onStart}>はじめる</button>
        </>
      ) : state.phase === 'result' ? (
        <>
          <h1 ref={heading} tabIndex={-1} className={styles.title}>抽選結果</h1>
          <ResultPanel outcome={state.outcome} httpStatus={state.httpStatus} />
          <div className={styles.actions}>
            <button className={buttonStyles.button} type="button" onClick={onPlayAgain}>もう一度遊ぶ</button>
            <button className={styles.secondary} type="button" onClick={onReturnToTitle}>タイトルへ戻る</button>
          </div>
        </>
      ) : (
        <>
          <h1 ref={heading} tabIndex={-1} className={styles.title}>ティーポットルーレット</h1>
          <ul className={styles.counts} aria-label="今回のマス数">
            {Object.values(OUTCOMES).map(({ result, label }) => (
              <li key={result}>{label} <strong>{board.filter((drink) => drink === result).length}</strong></li>
            ))}
          </ul>
          <RouletteWheel ref={wheel} board={board} spinning={spinning || braking} braking={braking} stopSlot={stopSlot} />
          <SpinButton
            mode={spinning ? 'stop' : braking ? 'braking' : pouring ? 'pouring' : 'spin'}
            onClick={spinning ? () => {
              if (!wheel.current || !onStop) return;
              wheel.current.stop(onStop, onBrake);
            } : !braking && !pouring ? onSpin : undefined}
          />
          {state.phase === 'error' ? (
            <ErrorPanel message={state.message} detail={state.detail} onRetry={() => onRetry?.(state.slot)} />
          ) : (
            <p className={styles.hint} data-testid="hint">
              {spinning ? '好きなタイミングで止めよう。' : braking ? 'あと1周で止まります。' : pouring ? 'ティーポットに一杯出しています…' : '紅茶・コーヒー豆・緑茶のどれが出るかな？'}
            </p>
          )}
        </>
      )}
    </main>
  );
}
