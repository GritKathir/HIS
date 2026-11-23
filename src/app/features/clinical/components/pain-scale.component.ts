import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { PAIN_LABELS } from '../masters';

@Component({
  selector: 'app-pain-scale',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PainScaleComponent), multi: true }],
  template: `
    <span class="clinical-label">Pain scale, 0 to 10</span>
    <div class="pain-scale" role="radiogroup" aria-label="Pain scale from 0 to 10">
      @for (label of labels; track label; let index = $index) {
        <button
          type="button"
          role="radio"
          [attr.aria-checked]="value() === index"
          [class.is-selected]="value() === index"
          (click)="choose(index)"
        >
          <span aria-hidden="true">{{ faces[index] }}</span>
          {{ index }} {{ label }}
        </button>
      }
    </div>
  `,
})
export class PainScaleComponent implements ControlValueAccessor {
  readonly labels = PAIN_LABELS;
  readonly faces = ['😌', '🙂', '😕', '😐', '😟', '😣', '😖', '😫', '😩', '🥵', '🤯'];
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
