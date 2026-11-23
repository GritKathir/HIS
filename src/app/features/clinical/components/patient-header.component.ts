import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { addressLine, type ClinicalPatient, fullName } from '../clinical.model';

@Component({
  selector: 'app-patient-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (patient(); as person) {
      <article class="patient-header his-glass">
        <div class="his-avatar">
          @if (person.photo) {
            <img [src]="person.photo" alt="" />
          } @else {
            {{ person.firstName.slice(0, 1) }}{{ person.lastName.slice(0, 1) }}
          }
        </div>
        <div>
          <p class="his-kicker">{{ person.mrNo }}</p>
          <h2>{{ fullName(person) }}</h2>
          <p>{{ person.age }} / {{ person.gender }} · {{ person.doctor }} · {{ person.speciality }}</p>
          @if (visit()) {
            <p>Visit {{ visit() }}</p>
          }
          <p>{{ addressLine(person) || 'Address not recorded' }}</p>
        </div>
      </article>
    }
  `,
})
export class PatientHeaderComponent {
  readonly patient = input.required<ClinicalPatient | null>();
  readonly visit = input('');
  readonly fullName = fullName;
  readonly addressLine = addressLine;
}
