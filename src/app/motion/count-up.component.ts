import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';

import { MotionEngine } from './motion.engine';

@Component({
  selector: 'app-count-up',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ shown() }}`,
})
export class CountUpComponent {
  private readonly motion = inject(MotionEngine);
  readonly value = input.required<number>();
  readonly shown = signal(0);

  constructor() {
    effect((onCleanup) => {
      const target = this.value();
      const stop = this.motion.count(target, (next) => this.shown.set(next));
      onCleanup(stop);
    });
  }
}
