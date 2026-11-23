import { Directive } from '@angular/core';

@Directive({
  selector: '[appPress]',
  host: { class: 'motion-press' },
})
export class PressDirective {}
