import { Injectable, inject, signal } from '@angular/core';
import { catchError, finalize, forkJoin, of, tap } from 'rxjs';

import type { HospitalOption } from './hospital-masters';
import { RegistrationApi } from './registration-api.service';

@Injectable({ providedIn: 'root' })
export class RegistrationCatalog {
  private readonly api = inject(RegistrationApi);

  readonly salutations = signal<HospitalOption[]>([]);
  readonly relations = signal<HospitalOption[]>([]);
  readonly bloodGroups = signal<HospitalOption[]>([]);
  readonly languages = signal<HospitalOption[]>([]);
  readonly channels = signal<HospitalOption[]>([]);
  readonly hospitalToday = signal<Date | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      salutations: this.api.salutations().pipe(catchError(() => of([] as HospitalOption[]))),
      relations: this.api.relations().pipe(catchError(() => of([] as HospitalOption[]))),
      bloodGroups: this.api.bloodGroups().pipe(catchError(() => of([] as HospitalOption[]))),
      languages: this.api.languages().pipe(catchError(() => of([] as HospitalOption[]))),
      channels: this.api.referralChannels().pipe(catchError(() => of([] as HospitalOption[]))),
      today: this.api.currentDate().pipe(catchError(() => of(null))),
    })
      .pipe(
        tap((lists) => {
          this.salutations.set(lists.salutations);
          this.relations.set(lists.relations);
          this.bloodGroups.set(lists.bloodGroups);
          this.languages.set(lists.languages);
          this.channels.set(lists.channels);
          this.hospitalToday.set(lists.today);
          const missing = [
            lists.salutations,
            lists.relations,
            lists.bloodGroups,
            lists.languages,
            lists.channels,
          ].filter((list) => list.length === 0).length;
          if (missing === 0) {
            this.error.set(null);
          } else if (missing === 5) {
            this.error.set('The hospital lists could not be loaded.');
          } else {
            this.error.set('Some hospital lists did not load.');
          }
        }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe();
  }
}

export function optionLabel(options: readonly HospitalOption[], id: string): string {
  return options.find((item) => item.id === id)?.label ?? id;
}
