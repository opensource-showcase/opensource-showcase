import { describe, expect, it } from 'vitest';
import { runInNewContext } from 'node:vm';
import { sketchScrollScript } from '../src/templates/sketch-scroll.js';

function setup(reduced = false) {
  const callbacks = new Map<string, (event?: unknown) => void>();
  const frames: Array<(now: number) => void> = [];
  const video = { duration: 10, currentTime: 0, pause() {},
    addEventListener: (name: string, callback: () => void) => callbacks.set(name, callback) };
  const cover = { getBoundingClientRect: () => ({ left: 0, width: 1000 }),
    addEventListener: (name: string, callback: (event?: unknown) => void) => callbacks.set(name, callback) };
  runInNewContext(sketchScrollScript, {
    document: { querySelector: (selector: string) => selector === '.henry-cover' ? cover : video },
    window: { matchMedia: (query: string) => ({ matches: query.includes('reduced-motion') ? reduced : true, addEventListener() {} }),
      addEventListener: (name: string, callback: () => void) => callbacks.set(name, callback) },
    requestAnimationFrame: (callback: (now: number) => void) => { frames.push(callback); return 1; },
  });
  let time = 0;
  function step() {
    const before = video.currentTime;
    time += 16.67;
    frames.shift()?.(time);
    if (video.currentTime !== before) callbacks.get('seeked')?.();
  }
  function settle() {
    for (let i = 0; i < 300 && frames.length; i++) step();
    expect(frames).toHaveLength(0);
  }
  function move(clientX: number, pointerType = 'mouse') {
    callbacks.get('pointermove')?.({ clientX, pointerType });
  }
  settle();
  return { video, move, step, settle, callbacks };
}

const end = 10 - 1 / 60;
describe('horizontal sketch', () => {
  it('eases towards the cursor instead of jumping to its final pose', () => {
    const { video, move, step, settle } = setup();
    expect(video.currentTime).toBeCloseTo(end / 2);
    move(1000);
    step();
    expect(video.currentTime).toBeGreaterThan(end / 2);
    expect(video.currentTime).toBeLessThan(end * 0.65);
    settle();
    expect(video.currentTime).toBeCloseTo(end, 1);
    move(0);
    settle();
    expect(video.currentTime).toBeCloseTo(0, 1);
  });
  it('coalesces rapid input and settles on the most recent position', () => {
    const { video, move, settle } = setup();
    move(0); move(1000); move(250);
    settle();
    expect(video.currentTime).toBeCloseTo(end * 0.25, 1);
  });
  it('returns to its neutral pose when the pointer leaves', () => {
    const { video, move, settle, callbacks } = setup();
    move(1000); settle();
    callbacks.get('pointerleave')?.(); settle();
    expect(video.currentTime).toBeCloseTo(end / 2, 1);
  });
  it('keeps a stationary pose for reduced motion and ignores touch gestures', () => {
    const reduced = setup(true);
    reduced.move(1000); reduced.settle();
    expect(reduced.video.currentTime).toBeCloseTo(end / 2);
    const touch = setup();
    touch.move(0, 'touch'); touch.settle();
    expect(touch.video.currentTime).toBeCloseTo(end / 2);
  });
});
