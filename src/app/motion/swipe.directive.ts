import { Directive, output } from '@angular/core';

@Directive({
  selector: '[appSwipe]',
  host: {
    '(pointerdown)': 'onDown($event)',
    '(pointerup)': 'onUp($event)',
    '(pointercancel)': 'reset()',
  },
})
export class SwipeDirective {
  readonly swiped = output<'left' | 'right'>();
  private startX = 0;
  private startY = 0;
  private tracking = false;

  onDown(event: PointerEvent): void {
    this.tracking = true;
    this.startX = event.clientX;
    this.startY = event.clientY;
  }

  onUp(event: PointerEvent): void {
    if (!this.tracking) {
      return;
    }
    const dx = event.clientX - this.startX;
    const dy = event.clientY - this.startY;
    this.reset();
    if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy)) {
      return;
    }
    this.swiped.emit(dx > 0 ? 'right' : 'left');
  }

  reset(): void {
    this.tracking = false;
  }
}
