import { Directive, effect, ElementRef, inject, input } from '@angular/core';

@Directive({
  selector: '[appSharedElement]',
})
export class SharedElementDirective {
  private readonly host = inject(ElementRef<HTMLElement>);
  readonly appSharedElement = input.required<string>();

  constructor() {
    effect(() => {
      const name = this.appSharedElement().replace(/[^a-zA-Z0-9_-]/g, '-');
      this.host.nativeElement.style.viewTransitionName = name;
    });
  }
}
