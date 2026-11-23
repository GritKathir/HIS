import { ChangeDetectionStrategy, Component, forwardRef, inject, input } from '@angular/core';
import { type ControlValueAccessor, FormBuilder, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { IonSelect, IonSelectOption } from '@ionic/angular';

import type { ClockTime } from '../clinical.model';
import { HOURS, MINUTES } from '../masters';

@Component({
  selector: 'app-clock-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IonSelect, IonSelectOption],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ClockFieldComponent), multi: true }],
  template: `
    <span class="clinical-label">{{ label() }}</span>
    <div class="clock-field" [formGroup]="form">
      <ion-select label="Hour" interface="popover" formControlName="hour" aria-label="Hour">
        @for (hour of hours; track hour) {
          <ion-select-option [value]="hour">{{ hour }}</ion-select-option>
        }
      </ion-select>
      <ion-select label="Minute" interface="popover" formControlName="minute" aria-label="Minute">
        @for (minute of minutes; track minute) {
          <ion-select-option [value]="minute">{{ minute }}</ion-select-option>
        }
      </ion-select>
      <ion-select label="Period" interface="popover" formControlName="period" aria-label="AM or PM">
        <ion-select-option value="AM">AM</ion-select-option>
        <ion-select-option value="PM">PM</ion-select-option>
      </ion-select>
    </div>
  `,
})
export class ClockFieldComponent implements ControlValueAccessor {
  readonly label = input('Time');
  readonly hours = HOURS;
  readonly minutes = MINUTES;
  private readonly formBuilder = inject(FormBuilder);
  readonly form = this.formBuilder.nonNullable.group({ hour: '08', minute: '00', period: 'AM' as 'AM' | 'PM' });
  private onChange: (value: ClockTime) => void = () => undefined;

  constructor() {
    this.form.valueChanges.subscribe(() => this.onChange(this.form.getRawValue()));
  }

  writeValue(value: ClockTime | null): void {
    if (value) this.form.patchValue(value, { emitEvent: false });
  }
  registerOnChange(fn: (value: ClockTime) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(): void {
    return;
  }
}
