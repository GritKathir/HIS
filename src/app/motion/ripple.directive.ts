import { Directive, ElementRef, inject } from '@angular/core';

import { MotionEngine } from './motion.engine';

@Directive({
  selector: '[appRipple]',
  host: {
    '(pointerdown)': 'onPointerDown($event)',
  },
})
export class RippleDirective {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly motion = inject(MotionEngine);

  onPointerDown(event: PointerEvent): void {
    this.motion.ripple(this.host.nativeElement, event);
  }
}
