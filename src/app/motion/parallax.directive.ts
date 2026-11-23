import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

import { MotionEngine } from './motion.engine';

@Directive({
  selector: '[appParallax]',
})
export class ParallaxDirective {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly motion = inject(MotionEngine);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => void this.mount());
  }

  private async mount(): Promise<void> {
    if (this.motion.reduced()) {
      return;
    }
    const { default: gsap } = await import('gsap');
    const target = this.host.nativeElement.querySelector('[data-parallax]') ?? this.host.nativeElement;
    const x = gsap.quickTo(target, 'x', { duration: 0.6, ease: 'power3.out' });
    const y = gsap.quickTo(target, 'y', { duration: 0.6, ease: 'power3.out' });
    const onMove = (event: PointerEvent): void => {
      const rect = this.host.nativeElement.getBoundingClientRect();
      const dx = (event.clientX - rect.left) / rect.width - 0.5;
      const dy = (event.clientY - rect.top) / rect.height - 0.5;
      x(dx * 18);
      y(dy * 12);
    };
    this.host.nativeElement.addEventListener('pointermove', onMove);
    this.destroyRef.onDestroy(() => this.host.nativeElement.removeEventListener('pointermove', onMove));
  }
}
