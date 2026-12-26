import { SLOT_COUNT } from './brew';

/** Angular width of one slot in degrees. */
export const SLICE_DEG = 360 / SLOT_COUNT;

/**
 * Rotation convention: the wheel is drawn with slot `i` centered at `i * SLICE_DEG`
 * clockwise from 12 o'clock, then the whole wheel is rotated clockwise by `angle`
 * degrees. The fixed pointer sits at 12 o'clock.
 */

/** Index of the slot under the pointer for a given wheel rotation. */
export function slotAtPointer(angle: number): number {
  const underPointer = (((-angle) % 360) + 360) % 360;
  return Math.round(underPointer / SLICE_DEG) % SLOT_COUNT;
}

/** Rotation (in [0, 360)) that puts `slot` centered under the pointer. */
export function restingAngle(slot: number): number {
  return (((-slot * SLICE_DEG) % 360) + 360) % 360;
}

/** One clockwise turn, slowing from full speed to zero. */
export function brakingAngle(start: number, progress: number): number {
  const remaining = 1 - Math.max(0, Math.min(1, progress));
  return start + 360 * (1 - remaining ** 2);
}
