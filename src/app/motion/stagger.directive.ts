import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

@Directive({
  selector: '[appStagger]',
})
export class StaggerDirective {
  private readonly host = inject(ElementRef<HTMLElement>);

  constructor() {
    afterNextRender(() => {
      Array.from(this.host.nativeElement.children).forEach((child, index) => {
        if (child instanceof HTMLElement) {
          child.style.setProperty('--stagger-index', String(index));
          child.classList.add('motion-stagger-item');
        }
      });
    });
  }
}
