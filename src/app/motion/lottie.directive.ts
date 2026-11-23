import { afterNextRender, Directive, ElementRef, inject, input, type OnDestroy } from '@angular/core';

import { MotionEngine } from './motion.engine';

@Directive({
  selector: '[appLottie]',
})
export class LottieDirective implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly motion = inject(MotionEngine);
  readonly appLottie = input.required<string>();
  private destroyAnimation: (() => void) | null = null;

  constructor() {
    afterNextRender(() => void this.mount());
  }

  ngOnDestroy(): void {
    this.destroyAnimation?.();
  }

  private async mount(): Promise<void> {
    if (this.motion.reduced()) {
      return;
    }
    const lottie = await import('lottie-web/build/player/lottie_light');
    const player = lottie.default;
    const animation = player.loadAnimation({
      container: this.host.nativeElement,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      path: this.appLottie(),
    });
    this.destroyAnimation = () => animation.destroy();
  }
}
