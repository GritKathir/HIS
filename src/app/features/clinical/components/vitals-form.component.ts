import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import type { FormGroup } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { IonInput, IonSelect, IonSelectOption } from '@ionic/angular';

import type { Vitals } from '../clinical.model';
import { basalMetabolicRate, bodyMassIndex, toCentimetres, toKilograms } from '../clinical.rules';
import { HEIGHT_UNITS, WEIGHT_UNITS } from '../masters';

@Component({
  selector: 'app-vitals-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, IonInput, IonSelect, IonSelectOption],
  template: `
    <div class="clinical-grid" [formGroup]="group()">
      <ion-input
        label="Height"
        type="number"
        inputmode="decimal"
        formControlName="height"
        labelPlacement="stacked"
        fill="outline"
      ></ion-input>
      <ion-select label="Height unit" interface="popover" formControlName="heightUnit">
        @for (unit of heightUnits; track unit) {
          <ion-select-option [value]="unit">{{ unit }}</ion-select-option>
        }
      </ion-select>
      <ion-input
        label="Weight"
        type="number"
        inputmode="decimal"
        formControlName="weight"
        labelPlacement="stacked"
        fill="outline"
      ></ion-input>
      <ion-select label="Weight unit" interface="popover" formControlName="weightUnit">
        @for (unit of weightUnits; track unit) {
          <ion-select-option [value]="unit">{{ unit }}</ion-select-option>
        }
      </ion-select>
      <p class="clinical-readonly">BMI {{ metrics().bmi ?? '—' }}</p>
      <p class="clinical-readonly">BMR {{ metrics().bmr ?? '—' }}</p>
      @if (full()) {
        <ion-input
          label="Temp (°F)"
          type="number"
          inputmode="decimal"
          formControlName="tempF"
          labelPlacement="stacked"
          fill="outline"
        ></ion-input>
      } @else {
        <ion-input
          label="Temperature (°F)"
          type="number"
          inputmode="decimal"
          formControlName="tempF"
          labelPlacement="stacked"
          fill="outline"
        ></ion-input>
      }
      <div class="bp-pair">
        <ion-input
          label="Systolic"
          type="number"
          inputmode="numeric"
          formControlName="systolic"
          labelPlacement="stacked"
          fill="outline"
        ></ion-input>
        <ion-input
          label="Diastolic"
          type="number"
          inputmode="numeric"
          formControlName="diastolic"
          labelPlacement="stacked"
          fill="outline"
        ></ion-input>
      </div>
      <ion-input
        [label]="full() ? 'PR (min)' : 'Pulse'"
        type="number"
        inputmode="numeric"
        formControlName="pr"
        labelPlacement="stacked"
        fill="outline"
      ></ion-input>
      <ion-input
        label="RR (min)"
        type="number"
        inputmode="numeric"
        formControlName="rr"
        labelPlacement="stacked"
        fill="outline"
      ></ion-input>
      <ion-input
        label="SpO2 (%)"
        type="number"
        inputmode="numeric"
        formControlName="spo2"
        labelPlacement="stacked"
        fill="outline"
      ></ion-input>
      <ion-input
        label="CBG / GRBS (mg/dl)"
        type="number"
        inputmode="numeric"
        formControlName="cbg"
        labelPlacement="stacked"
        fill="outline"
      ></ion-input>
    </div>
  `,
})
export class VitalsFormComponent {
  readonly group = input.required<FormGroup>();
  readonly age = input(0);
  readonly gender = input('');
  readonly full = input(true);
  readonly heightUnits = HEIGHT_UNITS;
  readonly weightUnits = WEIGHT_UNITS;
  private readonly version = signal(0);
  readonly metrics = computed(() => {
    this.version();
    return score(this.group().getRawValue() as Partial<Vitals>, this.age(), this.gender());
  });

  constructor() {
    effect((onCleanup) => {
      const group = this.group();
      const sub = group.valueChanges.subscribe(() => this.version.update((value) => value + 1));
      onCleanup(() => sub.unsubscribe());
    });
  }
}

export function vitalsControls(): Record<string, string[]> {
  return {
    height: [''],
    heightUnit: ['cms'],
    weight: [''],
    weightUnit: ['kgs'],
    tempF: [''],
    systolic: [''],
    diastolic: [''],
    pr: [''],
    rr: [''],
    spo2: [''],
    cbg: [''],
  };
}

function score(value: Partial<Vitals>, age: number, gender: string): { bmi: number | null; bmr: number | null } {
  const height = Number(value.height);
  const weight = Number(value.weight);
  if (!height || !weight) return { bmi: null, bmr: null };
  const cm = toCentimetres(height, value.heightUnit === 'ft' ? 'ft' : 'cms');
  const kg = toKilograms(weight, value.weightUnit === 'lbs' ? 'lbs' : 'kgs');
  return { bmi: bodyMassIndex(kg, cm), bmr: basalMetabolicRate(kg, cm, age, gender) };
}

export function readVitals(
  value: Partial<Record<keyof Vitals, string | number | null>>,
  age: number,
  gender: string,
): Vitals {
  const num = (key: keyof Vitals): number | null => {
    const raw = value[key];
    if (raw === '' || raw === null || raw === undefined) return null;
    const parsed = Number(raw);
    return Number.isNaN(parsed) ? null : parsed;
  };
  const heightUnit = value.heightUnit === 'ft' ? 'ft' : 'cms';
  const weightUnit = value.weightUnit === 'lbs' ? 'lbs' : 'kgs';
  const height = num('height');
  const weight = num('weight');
  const cm = height === null ? 0 : toCentimetres(height, heightUnit);
  const kg = weight === null ? 0 : toKilograms(weight, weightUnit);
  return {
    height,
    heightUnit,
    weight,
    weightUnit,
    bmi: height && weight ? bodyMassIndex(kg, cm) : null,
    bmr: height && weight ? basalMetabolicRate(kg, cm, age, gender) : null,
    tempF: num('tempF'),
    systolic: num('systolic'),
    diastolic: num('diastolic'),
    pr: num('pr'),
    rr: num('rr'),
    spo2: num('spo2'),
    cbg: num('cbg'),
  };
}
