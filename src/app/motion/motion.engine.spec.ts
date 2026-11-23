import { TestBed } from '@angular/core/testing';

import { MotionEngine } from './motion.engine';

describe('MotionEngine', () => {
  it('updates immediately when motion is reduced', () => {
    const engine = TestBed.inject(MotionEngine);
    engine.reduced.set(true);
    let ran = false;
    engine.viewTransition(() => {
      ran = true;
    });
    const frames: number[] = [];
    engine.count(12, (value) => frames.push(value));
    expect(ran).toBe(true);
    expect(frames).toEqual([12]);
  });
});
