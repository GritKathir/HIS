import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 160 64" role="img" aria-label="Chart">
      <path class="motion-draw" pathLength="1" [attr.d]="path()" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      width: 100%;
      height: 88px;
    }
  `,
})
export class LineChartComponent {
  readonly values = input.required<number[]>();
  readonly path = computed(() => draw(this.values()));
}

function draw(values: number[]): string {
  if (values.length === 0) {
    return '';
  }
  const max = Math.max(...values, 1);
  return values
    .map((value, index) => {
      const x = values.length === 1 ? 8 : (index / (values.length - 1)) * 144 + 8;
      const y = 56 - (value / max) * 44;
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}
