'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { OUTCOMES, SLOTS, SLOT_COUNT, type Board } from '../../lib/brew';
import { SLICE_DEG, brakingAngle, restingAngle, slotAtPointer } from '../../lib/wheel';
import styles from './RouletteWheel.module.css';

export interface RouletteWheelProps {
  board?: Board;
  spinning: boolean;
  braking?: boolean;
  stopSlot: number | null;
  ref?: Ref<WheelHandle>;
}

export interface WheelHandle {
  stop(onStopped: (slot: number) => void, onBrake?: () => void): void;
}

const SPIN_SPEED = 360;
// The braking curve starts at twice its average speed, matching SPIN_SPEED.
const BRAKE_DURATION_MS = (2 * 360 * 1000) / SPIN_SPEED;
const REDUCED_MOTION_STEP_MS = 250;
const RAD = Math.PI / 180;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function drawWheel(canvas: HTMLCanvasElement, board: Board, angle: number, highlight: number | null): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  const center = size / 2;
  const radius = size * 0.46;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(center, center);
  ctx.rotate(angle * RAD);
  for (let i = 0; i < SLOT_COUNT; i += 1) {
    const outcome = OUTCOMES[board[i]!];
    // Canvas angle 0 is 3 o'clock; slot i is centered at i*SLICE clockwise from 12 o'clock.
    const mid = (i * SLICE_DEG - 90) * RAD;
    const half = (SLICE_DEG / 2) * RAD;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, mid - half, mid + half);
    ctx.closePath();
    ctx.fillStyle = outcome.color;
    ctx.fill();
    ctx.lineWidth = Math.max(1, size * 0.006);
    ctx.strokeStyle = '#fff8ec';
    ctx.stroke();

    ctx.save();
    ctx.rotate(mid + Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(size * 0.07)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText(outcome.emoji, 0, -radius * 0.74);
    // Label runs along the radius (reading outward) so it stays inside the narrow slice.
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#fffaf2';
    ctx.font = `bold ${Math.round(size * 0.03)}px system-ui, "Hiragino Sans", "Noto Sans JP", sans-serif`;
    ctx.fillText(outcome.label, radius * 0.42, 0);
    ctx.restore();
  }
  if (highlight !== null) {
    const mid = (highlight * SLICE_DEG - 90) * RAD;
    const half = (SLICE_DEG / 2) * RAD;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, mid - half, mid + half);
    ctx.closePath();
    ctx.lineWidth = Math.max(2, size * 0.014);
    ctx.strokeStyle = '#ffd84d';
    ctx.stroke();
  }
  ctx.restore();

  // Hub
  ctx.beginPath();
  ctx.arc(center, center, size * 0.07, 0, Math.PI * 2);
  ctx.fillStyle = '#fff8ec';
  ctx.fill();
  ctx.lineWidth = Math.max(1, size * 0.008);
  ctx.strokeStyle = '#2b1d12';
  ctx.stroke();

  // Fixed pointer at 12 o'clock, pointing into the wheel.
  const tip = center - radius + size * 0.06;
  ctx.beginPath();
  ctx.moveTo(center, tip);
  ctx.lineTo(center - size * 0.04, size * 0.01);
  ctx.lineTo(center + size * 0.04, size * 0.01);
  ctx.closePath();
  ctx.fillStyle = '#c0392b';
  ctx.fill();
  ctx.lineWidth = Math.max(1, size * 0.006);
  ctx.strokeStyle = '#fff8ec';
  ctx.stroke();
}

/**
 * Stop captures the current slot, then brakes through one whole turn.
 */
export function RouletteWheel({ board = SLOTS, spinning, braking = false, stopSlot, ref }: RouletteWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(!spinning && stopSlot !== null ? restingAngle(stopSlot) : 0);
  const highlightRef = useRef<number | null>(!spinning ? stopSlot : null);
  const frame = useRef(0);
  const stopInProgress = useRef(false);
  const [pointerSlot, setPointerSlot] = useState(() => slotAtPointer(angleRef.current));

  useImperativeHandle(ref, () => ({
    stop(onStopped, onBrake) {
      if (stopInProgress.current) return;
      stopInProgress.current = true;
      cancelAnimationFrame(frame.current);
      const start = angleRef.current;
      const slot = slotAtPointer(start);
      onBrake?.();
      const finish = () => {
        angleRef.current = start;
        highlightRef.current = slot;
        if (canvasRef.current) drawWheel(canvasRef.current, board, start, slot);
        setPointerSlot(slot);
        onStopped(slot);
      };

      if (prefersReducedMotion()) {
        finish();
        return;
      }

      const startedAt = performance.now();
      const brake = (now: number) => {
        const progress = (now - startedAt) / BRAKE_DURATION_MS;
        if (progress >= 1) {
          finish();
          return;
        }
        const angle = brakingAngle(start, progress);
        angleRef.current = angle;
        if (canvasRef.current) drawWheel(canvasRef.current, board, angle, null);
        setPointerSlot(slotAtPointer(angle));
        frame.current = requestAnimationFrame(brake);
      };
      frame.current = requestAnimationFrame(brake);
    },
  }), [board]);

  // Keep the backing store sharp at the rendered size and device pixel ratio.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const px = Math.max(1, Math.round(canvas.clientWidth * ratio));
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      drawWheel(canvas, board, angleRef.current, highlightRef.current);
    };
    resize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [board]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const render = () => drawWheel(canvas, board, angleRef.current, highlightRef.current);

    if (!spinning) {
      stopInProgress.current = false;
      if (stopSlot !== null && slotAtPointer(angleRef.current) !== stopSlot) {
        angleRef.current = restingAngle(stopSlot);
      }
      highlightRef.current = stopSlot;
      setPointerSlot(slotAtPointer(angleRef.current));
      render();
      return undefined;
    }

    highlightRef.current = null;
    const reduced = prefersReducedMotion();
    let last = performance.now();
    const turn = (now: number) => {
      const elapsed = now - last;
      if (elapsed > 0 && (!reduced || elapsed >= REDUCED_MOTION_STEP_MS)) {
        const delta = reduced ? SLICE_DEG : (SPIN_SPEED * elapsed) / 1000;
        angleRef.current = (angleRef.current + delta) % 360;
        last = now;
        setPointerSlot(slotAtPointer(angleRef.current));
        render();
      }
      frame.current = requestAnimationFrame(turn);
    };
    frame.current = requestAnimationFrame(turn);
    return () => cancelAnimationFrame(frame.current);
  }, [board, spinning, stopSlot]);

  const state = braking ? 'braking' : spinning ? 'spinning' : stopSlot === null ? 'idle' : 'stopped';
  const label =
    state === 'stopped' && stopSlot !== null
      ? `ルーレット: ${OUTCOMES[board[stopSlot]!].label}のマスで停止`
      : state === 'idle'
        ? 'ルーレット: 待機中'
        : state === 'braking'
          ? 'ルーレット: 減速中'
          : 'ルーレット: 回転中';

  return (
    <div
      className={styles.wheel}
      data-testid="wheel"
      data-state={state}
      data-board={board.join(',')}
      data-stop-slot={stopSlot ?? ''}
      data-pointer-slot={pointerSlot}
    >
      <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={label} />
    </div>
  );
}
