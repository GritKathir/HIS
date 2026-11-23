import { afterNextRender, Directive, ElementRef, inject, input, type OnDestroy } from '@angular/core';

import { MotionEngine } from './motion.engine';

@Directive({
  selector: 'canvas[appRive]',
})
export class RiveDirective implements OnDestroy {
  private readonly canvas = inject(ElementRef<HTMLCanvasElement>);
  private readonly motion = inject(MotionEngine);
  readonly appRive = input.required<string>();
  private cleanup: (() => void) | null = null;

  constructor() {
    afterNextRender(() => void this.mount());
  }

  ngOnDestroy(): void {
    this.cleanup?.();
  }

  private async mount(): Promise<void> {
    const { Rive } = await import('@rive-app/canvas');
    const rive = new Rive({
      canvas: this.canvas.nativeElement,
      src: this.appRive(),
      autoplay: !this.motion.reduced(),
      onLoad: () => rive.resizeDrawingSurfaceToCanvas(),
    });
    this.cleanup = () => rive.cleanup();
  }
}
