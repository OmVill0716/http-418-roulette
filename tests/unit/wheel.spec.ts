import { expect, test } from '@playwright/test';
import { SLOT_COUNT } from '../../lib/brew';
import { brakingAngle, restingAngle, SLICE_DEG, slotAtPointer } from '../../lib/wheel';

test('each slot is 30 degrees wide', () => {
  expect(SLICE_DEG).toBe(30);
});

test('resting angle puts the slot under the pointer', () => {
  for (let slot = 0; slot < SLOT_COUNT; slot += 1) {
    expect(slotAtPointer(restingAngle(slot))).toBe(slot);
  }
});

test('pointer reads the nearest slot center within half a slice', () => {
  expect(slotAtPointer(0)).toBe(0);
  expect(slotAtPointer(-14)).toBe(0);
  expect(slotAtPointer(14)).toBe(0);
  expect(slotAtPointer(-16)).toBe(1);
  expect(slotAtPointer(-30)).toBe(1);
  expect(slotAtPointer(30)).toBe(SLOT_COUNT - 1);
});

test('braking makes one complete turn with decreasing speed and preserves the slot', () => {
  const start = 112;
  const angles = [0, 0.25, 0.5, 0.75, 1].map((progress) => brakingAngle(start, progress));

  expect(angles[0]).toBe(start);
  expect(angles[4]).toBe(start + 360);
  expect(slotAtPointer(angles[4]!)).toBe(slotAtPointer(start));
  const steps = angles.slice(1).map((angle, index) => angle - angles[index]!);
  expect(steps).toEqual([157.5, 112.5, 67.5, 22.5]);
});
