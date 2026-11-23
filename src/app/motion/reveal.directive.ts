import { afterNextRender, Directive, ElementRef, inject, type OnDestroy } from '@angular/core';

import { MotionEngine } from './motion.engine';

@Directive({
  selector: '[appReveal]',
})
export class RevealDirective implements OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly motion = inject(MotionEngine);
  private revert: (() => void) | null = null;

  constructor() {
    afterNextRender(() => void this.mount());
  }

  ngOnDestroy(): void {
    this.revert?.();
  }

  private async mount(): Promise<void> {
    if (this.motion.reduced()) {
      return;
    }
    const { default: gsap } = await import('gsap');
    const { ScrollTrigger } = await import('gsap/ScrollTrigger');
    gsap.registerPlugin(ScrollTrigger);
    const scroller = this.host.nativeElement.closest('ion-content')?.shadowRoot?.querySelector('.inner-scroll');
    const context = gsap.context(() => {
      gsap.from(this.host.nativeElement, {
        y: 20,
        autoAlpha: 0,
        duration: 0.6,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: this.host.nativeElement,
          scroller: scroller instanceof Element ? scroller : undefined,
          start: 'top 92%',
        },
      });
    });
    this.revert = () => context.revert();
  }
}
