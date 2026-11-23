import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

@Directive({
  selector: '[appAutoFocus]',
})
export class AutoFocusDirective {
  private readonly element = inject(ElementRef<HTMLElement>);

  constructor() {
    afterNextRender(() => {
      const host = this.element.nativeElement;
      const input = host.shadowRoot?.querySelector('input') ?? host.querySelector('input');
      const target = input instanceof HTMLElement ? input : host;
      target.focus();
    });
  }
}
