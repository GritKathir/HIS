import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { PAIN_LABELS } from '../masters';

interface PainStep {
  label: string;
  color: string;
  mouth: string;
  tears: boolean;
}

const STEPS: readonly PainStep[] = [
  { label: PAIN_LABELS[0], color: '#5eb7ef', mouth: 'M18 36 Q32 50 46 36', tears: false },
  { label: PAIN_LABELS[1], color: '#7ddea2', mouth: 'M20 38 Q32 48 44 38', tears: false },
  { label: PAIN_LABELS[2], color: '#8ed56a', mouth: 'M20 39 Q32 47 44 39', tears: false },
  { label: PAIN_LABELS[3], color: '#c6d84a', mouth: 'M20 40 Q32 46 44 40', tears: false },
  { label: PAIN_LABELS[4], color: '#e6d24a', mouth: 'M20 42 H44', tears: false },
  { label: PAIN_LABELS[5], color: '#f0c43a', mouth: 'M18 46 Q32 38 46 46', tears: false },
  { label: PAIN_LABELS[6], color: '#f0b429', mouth: 'M18 48 Q32 36 46 48', tears: false },
  { label: PAIN_LABELS[7], color: '#f0943a', mouth: 'M16 50 Q32 34 48 50', tears: false },
  { label: PAIN_LABELS[8], color: '#ef7a3a', mouth: 'M16 50 Q32 34 48 50', tears: true },
  { label: PAIN_LABELS[9], color: '#e04b4b', mouth: 'M16 50 Q32 32 48 50', tears: true },
  { label: PAIN_LABELS[10], color: '#c62828', mouth: 'M20 40 H44 V50 H20 Z', tears: true },
];

@Component({
  selector: 'app-pain-scale',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PainScaleComponent), multi: true }],
  template: `
    <span class="clinical-label">Pain scale, 0 to 10</span>
    <div class="pain-scale" role="radiogroup" aria-label="Pain scale from 0 to 10">
      @for (step of steps; track step.label; let index = $index) {
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="value() === index"
          [class.is-selected]="value() === index"
          (click)="choose(index)"
        >
          <svg class="pain-face" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="28" [attr.fill]="step.color" />
            <circle cx="22" cy="26" r="3" fill="#16323a" />
            <circle cx="42" cy="26" r="3" fill="#16323a" />
            @if (step.tears) {
              <circle cx="18" cy="34" r="2" fill="#7ec8f0" />
              <circle cx="46" cy="34" r="2" fill="#7ec8f0" />
            }
            <path [attr.d]="step.mouth" fill="none" stroke="#16323a" stroke-width="3" stroke-linecap="round" />
          </svg>
          <strong>{{ index }}</strong>
          <small>{{ step.label }}</small>
        </button>
      }
    </div>
  `,
})
export class PainScaleComponent implements ControlValueAccessor {
  readonly steps = STEPS;
  readonly value = signal<number | null>(null);
  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: number | null): void {
    this.value.set(value);
  }
  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  choose(index: number): void {
    this.value.set(index);
    this.onChange(index);
    this.onTouched();
  }
}
