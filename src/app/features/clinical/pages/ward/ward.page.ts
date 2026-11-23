import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonSearchbar, IonSelect, IonSelectOption, IonTitle, IonToolbar } from '@ionic/angular';

import { AuthService } from '../../../../core/services/auth.service';
import { fullName } from '../../clinical.model';
import { formatDisplayDate } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { FLOORS } from '../../masters';

@Component({
  selector: 'app-ward',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
  ],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Inpatients</ion-title></ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="his-page clinical-page">
        <h1>Patient list</h1>
        <ion-select
          label="Patient type"
          interface="popover"
          [value]="scope()"
          (ionChange)="scope.set($event.detail.value)"
        >
          <ion-select-option value="self">Self</ion-select-option>
          <ion-select-option value="others">Others</ion-select-option>
        </ion-select>
        <ion-select label="View" interface="popover" [value]="view()" (ionChange)="view.set($event.detail.value)">
          <ion-select-option value="graphical">Graphical</ion-select-option>
          <ion-select-option value="list">List</ion-select-option>
        </ion-select>
        <ion-select label="Floor" interface="popover" [value]="floor()" (ionChange)="floor.set($event.detail.value)">
          <ion-select-option value="">All</ion-select-option>
          @for (item of floors; track item) {
            <ion-select-option [value]="item">{{ item }}</ion-select-option>
          }
        </ion-select>
        <ion-searchbar
          label="MR no"
          [value]="query()"
          (ionInput)="query.set($event.detail.value ?? '')"
          placeholder="MR no"
        ></ion-searchbar>
        <p>{{ filtered().length }} inpatients</p>
        @if (view() === 'graphical') {
          @for (item of filtered(); track item.mrNo) {
            <a class="patient-card his-glass" [routerLink]="['/tabs/ward', item.mrNo]">
              <strong>{{ item.mrNo }} · {{ name(item.mrNo) }}</strong>
              <span>{{ age(item.mrNo) }} | {{ item.ipNo }}</span>
              <span>{{ item.speciality }} · {{ item.ward }} / {{ item.bed || 'Bed not allocated' }}</span>
              <span>{{ item.doctor }} · {{ item.floor }} · Admitted {{ format(item.admittedAt) }}</span>
            </a>
          }
        } @else {
          <table class="clinical-table">
            <thead>
              <tr>
                <th>MR</th>
                <th>Name</th>
                <th>Ward</th>
              </tr>
            </thead>
            <tbody>
              @for (item of filtered(); track item.mrNo) {
                <tr>
                  <td>
                    <a [routerLink]="['/tabs/ward', item.mrNo]">{{ item.mrNo }}</a>
                  </td>
                  <td>{{ name(item.mrNo) }}</td>
                  <td>{{ item.ward }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </ion-content>
  `,
})
export class WardPage {
  private readonly store = inject(ClinicalStore);
  private readonly auth = inject(AuthService);
  readonly floors = FLOORS;
  readonly scope = signal('self');
  readonly view = signal('graphical');
  readonly floor = signal('');
  readonly query = signal('');
  readonly format = formatDisplayDate;
  readonly filtered = computed(() =>
    this.store.inpatients().filter((item) => {
      const self = item.doctor === (this.auth.session()?.user.fullName ?? '');
      if (this.scope() === 'self' && !self) return false;
      if (this.scope() === 'others' && self) return false;
      if (this.floor() && item.floor !== this.floor()) return false;
      const term = this.query().trim().toLowerCase();
      return !term || item.mrNo.toLowerCase().includes(term);
    }),
  );

  name(mrNo: string): string {
    const patient = this.store.patient(mrNo);
    return patient ? fullName(patient) : mrNo;
  }

  age(mrNo: string): string {
    const patient = this.store.patient(mrNo);
    return patient ? `${patient.age} / ${patient.gender}` : '';
  }
}
