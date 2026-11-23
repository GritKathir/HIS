import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IonSegment, IonSegmentButton } from '@ionic/angular';

@Component({
  selector: 'app-yes-no',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonSegment, IonSegmentButton],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => YesNoComponent), multi: true }],
  template: `
    <span class="clinical-label">{{ label() }}</span>
    <ion-segment [value]="value() ? 'yes' : 'no'" (ionChange)="set($event.detail.value)" [attr.aria-label]="label()">
      <ion-segment-button value="no">No</ion-segment-button>
      <ion-segment-button value="yes">Yes</ion-segment-button>
    </ion-segment>
  `,
})
export class YesNoComponent implements ControlValueAccessor {
  readonly label = input('Yes or no');
  readonly value = signal(false);
  private onChange: (value: boolean) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: boolean | null): void {
    this.value.set(Boolean(value));
  }
  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  set(value: string | number | undefined): void {
    this.value.set(value === 'yes');
    this.onChange(this.value());
    this.onTouched();
  }
}
