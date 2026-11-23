import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-circular-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 36 36" [class.motion-spin]="indeterminate()" role="img" [attr.aria-label]="label()">
      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--his-line)" stroke-width="3" />
      <circle
        class="motion-draw"
        cx="18"
        cy="18"
        r="15"
        [attr.stroke-dasharray]="indeterminate() ? '24 80' : circumference + ' ' + circumference"
        [attr.stroke-dashoffset]="indeterminate() ? null : offset()"
        transform="rotate(-90 18 18)"
      />
    </svg>
    @if (!indeterminate()) {
      <strong>{{ value() }}%</strong>
    }
  `,
  styles: `
    :host {
      display: grid;
      width: 88px;
      justify-items: center;
      gap: 6px;
    }
    svg {
      width: 72px;
      height: 72px;
    }
    strong {
      font-family: var(--his-font-display);
      font-size: var(--his-text-sm);
    }
  `,
})
export class CircularProgressComponent {
  readonly value = input(0);
  readonly label = input('Progress');
  readonly indeterminate = input(false);
  readonly circumference = 2 * Math.PI * 15;
  readonly offset = computed(() => this.circumference * (1 - Math.min(100, Math.max(0, this.value())) / 100));
}
