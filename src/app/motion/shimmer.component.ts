import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-shimmer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="motion-shimmer" [style.height.px]="height()" [style.width]="width()"></div>`,
})
export class ShimmerComponent {
  readonly height = input(18);
  readonly width = input('100%');
}
