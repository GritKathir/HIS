import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { profileImage } from '../../../core/utils/image-src';
import { addressLine, type ClinicalPatient, fullName } from '../clinical.model';

@Component({
  selector: 'app-patient-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (patient(); as person) {
      <article class="patient-header his-glass">
        <div class="his-avatar">
          <img [src]="profileImage(person.photo)" alt="" />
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
  readonly profileImage = profileImage;
  readonly addressLine = addressLine;
}
