import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';

import { MotionEngine } from './motion.engine';

@Component({
  selector: 'app-onboarding-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (step of visible(); track step.id) {
      <p class="login-steps" animate.enter="motion-rise-enter" animate.leave="motion-fade-leave">{{ step.text }}</p>
    }
  `,
})
export class OnboardingStepsComponent {
  private readonly motion = inject(MotionEngine);
  readonly steps = input.required<string[]>();
  readonly visible = signal<{ id: number; text: string }[]>([]);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const list = this.steps();
      let token = 0;
      this.visible.set([{ id: token, text: list[0] ?? '' }]);
      if (this.motion.reduced() || list.length < 2) {
        return;
      }
      let index = 0;
      const timer = window.setInterval(() => {
        const current = this.steps();
        index = (index + 1) % current.length;
        token += 1;
        this.visible.set([{ id: token, text: current[index] ?? '' }]);
      }, 2400);
      destroyRef.onDestroy(() => window.clearInterval(timer));
    });
  }
}
