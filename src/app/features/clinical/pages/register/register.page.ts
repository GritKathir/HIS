import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { messageOf } from '../../../../core/models/api-error.model';
import type { HospitalCity, HospitalLocation } from '../../../../core/registration/hospital-masters';
import { RegistrationApi } from '../../../../core/registration/registration-api.service';
import { optionLabel, RegistrationCatalog } from '../../../../core/registration/registration-catalog.service';
import { registrationPayload } from '../../../../core/registration/registration-payload';
import { AuthService } from '../../../../core/services/auth.service';
import { CameraService } from '../../../../core/services/native/camera.service';
import { fileToPayload, sourceToPayload } from '../../../../core/utils/image-base64';
import { PROFILE_PLACEHOLDER } from '../../../../core/utils/image-src';
import type { ClinicalPatient } from '../../clinical.model';
import { ageFromDob, registrationErrors } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { YesNoComponent } from '../../components/yes-no.component';
import { GENDERS } from '../../masters';

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonInput,
    IonSelect,
    IonSelectOption,
    YesNoComponent,
  ],
  templateUrl: './register.page.html',
})
export class RegisterPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly store = inject(ClinicalStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly camera = inject(CameraService);
  private readonly registrationApi = inject(RegistrationApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly catalog = inject(RegistrationCatalog);
  readonly step = signal(0);
  readonly errors = signal<string[]>([]);
  readonly photo = signal('');
  readonly profileImage = signal('');
  readonly idProofName = signal('');
  readonly idProofData = signal('');
  readonly idProofPreview = signal('');
  readonly locationHits = signal<HospitalLocation[]>([]);
  readonly cityHits = signal<HospitalCity[]>([]);
  readonly lookupMessage = signal('');
  readonly saving = signal(false);
  private searchTicket = 0;
  readonly steps = [
    'Patient profile',
    'Contact info',
    'Emergency contact',
    'Medical information',
    'Identity and documents',
    'Address and referral',
  ];
  readonly genders = GENDERS;
  readonly placeholder = PROFILE_PLACEHOLDER;
  readonly form = this.formBuilder.nonNullable.group({
    salutation: ['', Validators.required],
    firstName: ['', Validators.required],
    middleName: [''],
    lastName: ['', Validators.required],
    dob: ['', Validators.required],
    gender: ['', Validators.required],
    mobile: ['', Validators.required],
    email: [''],
    aadhaar: [''],
    whatsapp: [''],
    passport: [''],
    relation1: [''],
    name1: [''],
    number1: [''],
    relation2: [''],
    name2: [''],
    number2: [''],
    bloodGroup: [''],
    language: [''],
    donateBlood: [false],
    address1: ['NA'],
    address2: [''],
    zipcode: [''],
    location: ['', Validators.required],
    district: [''],
    state: [''],
    country: [''],
    referralChannel: [''],
  });
  readonly addressIds = signal<{ locationId: string; cityId: string; stateId: string; countryId: string } | null>(null);

  constructor() {
    this.catalog.load();
    effect(() => {
      const languages = this.catalog.languages();
      if (this.form.controls.language.value || languages.length === 0) {
        return;
      }
      const kannada = languages.find((item) => item.label.toLowerCase() === 'kannada');
      this.form.controls.language.setValue((kannada ?? languages[0]).id);
    });
  }

  age(): number | null {
    return ageFromDob(this.form.controls.dob.value, this.catalog.hospitalToday() ?? new Date());
  }

  searchLocations(): void {
    const name = this.form.controls.location.value.trim();
    this.locationHits.set([]);
    this.cityHits.set([]);
    this.addressIds.set(null);
    if (name.length < 3) {
      this.lookupMessage.set('Type at least 3 letters of the location.');
      return;
    }
    const ticket = ++this.searchTicket;
    this.lookupMessage.set('Searching locations.');
    this.registrationApi
      .locations(name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (hits) => {
          if (ticket !== this.searchTicket) {
            return;
          }
          this.locationHits.set(hits);
          this.lookupMessage.set(hits.length ? '' : 'No location matched that name.');
        },
        error: (error: unknown) => {
          if (ticket !== this.searchTicket) {
            return;
          }
          this.lookupMessage.set(messageOf(error));
        },
      });
  }

  chooseLocation(hit: HospitalLocation): void {
    this.form.controls.location.setValue(hit.label);
    this.form.controls.zipcode.setValue(hit.pincode);
    this.locationHits.set([]);
    this.resolveCity(hit.label, hit.pincode);
  }

  resolveCity(
    locationName = this.form.controls.location.value.trim(),
    zipcode = this.form.controls.zipcode.value.trim(),
  ): void {
    this.cityHits.set([]);
    this.addressIds.set(null);
    this.form.controls.district.setValue('');
    this.form.controls.state.setValue('');
    this.form.controls.country.setValue('');
    if (!locationName || !zipcode) {
      this.lookupMessage.set('Choose a location and a pin code.');
      return;
    }
    const ticket = ++this.searchTicket;
    this.lookupMessage.set('Matching the district.');
    this.registrationApi
      .cities(locationName, zipcode)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (cities) => {
          if (ticket !== this.searchTicket) {
            return;
          }
          if (cities.length === 1) {
            this.chooseCity(cities[0]);
            return;
          }
          this.cityHits.set(cities);
          this.lookupMessage.set(
            cities.length ? 'Choose the district.' : 'No district matched that location and pin code.',
          );
        },
        error: (error: unknown) => {
          if (ticket !== this.searchTicket) {
            return;
          }
          this.lookupMessage.set(messageOf(error));
        },
      });
  }

  chooseCity(city: HospitalCity): void {
    this.cityHits.set([]);
    this.form.controls.district.setValue(city.label);
    if (city.zipcode) {
      this.form.controls.zipcode.setValue(city.zipcode);
    }
    const ticket = ++this.searchTicket;
    this.lookupMessage.set('Matching the state.');
    this.registrationApi
      .states(city.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (states) => {
          if (ticket !== this.searchTicket) {
            return;
          }
          const state = states[0];
          if (!state) {
            this.lookupMessage.set('No state matched that district.');
            return;
          }
          this.form.controls.state.setValue(state.label);
          this.registrationApi
            .countries(state.id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: (countries) => {
                if (ticket !== this.searchTicket) {
                  return;
                }
                const country = countries[0];
                this.form.controls.country.setValue(country?.label ?? '');
                this.addressIds.set({
                  locationId: city.locationId,
                  cityId: city.id,
                  stateId: state.id,
                  countryId: country?.id ?? '',
                });
                this.lookupMessage.set(country ? '' : 'No country matched that state.');
              },
              error: (error: unknown) => this.lookupMessage.set(messageOf(error)),
            });
        },
        error: (error: unknown) => {
          if (ticket !== this.searchTicket) {
            return;
          }
          this.lookupMessage.set(messageOf(error));
        },
      });
  }

  async takePhoto(): Promise<void> {
    await this.storePhoto(() => this.camera.capture());
  }

  async choosePhoto(): Promise<void> {
    await this.storePhoto(() => this.camera.pickFromGallery());
  }

  clearPhoto(): void {
    this.photo.set('');
    this.profileImage.set('');
  }

  async onId(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const encoded = await fileToPayload(file);
      this.idProofName.set(file.name);
      this.idProofData.set(encoded.base64);
      this.idProofPreview.set(encoded.preview);
    } catch {
      this.errors.set(['The ID proof could not be read.']);
    }
  }

  private async storePhoto(read: () => Promise<string | null>): Promise<void> {
    try {
      const source = await read();
      if (!source) return;
      const encoded = await sourceToPayload(source);
      this.photo.set(encoded.preview || source);
      this.profileImage.set(encoded.base64);
    } catch (error) {
      this.errors.set([messageOf(error)]);
    }
  }

  next(): void {
    if (this.step() < this.steps.length - 1) this.step.update((value) => value + 1);
  }

  back(): void {
    if (this.step() > 0) this.step.update((value) => value - 1);
  }

  save(): void {
    const value = this.form.getRawValue();
    const today = this.catalog.hospitalToday() ?? new Date();
    const age = ageFromDob(value.dob, today);
    const patient: ClinicalPatient = {
      mrNo: '',
      photo: this.photo(),
      salutation: optionLabel(this.catalog.salutations(), value.salutation),
      firstName: value.firstName,
      middleName: value.middleName,
      lastName: value.lastName,
      dob: value.dob,
      age: age ?? -1,
      gender: value.gender,
      mobile: value.mobile,
      email: value.email,
      aadhaar: value.aadhaar,
      whatsapp: value.whatsapp,
      passport: value.passport,
      emergency: [
        { relation: optionLabel(this.catalog.relations(), value.relation1), name: value.name1, number: value.number1 },
        { relation: optionLabel(this.catalog.relations(), value.relation2), name: value.name2, number: value.number2 },
      ],
      bloodGroup: optionLabel(this.catalog.bloodGroups(), value.bloodGroup),
      language: optionLabel(this.catalog.languages(), value.language),
      donateBlood: value.donateBlood,
      idProofName: this.idProofName(),
      idProofData: this.idProofData(),
      address1: value.address1,
      address2: value.address2,
      zipcode: value.zipcode,
      location: value.location,
      district: value.district,
      state: value.state,
      country: value.country,
      referralChannel: optionLabel(this.catalog.channels(), value.referralChannel),
      doctor: this.auth.session()?.user.fullName || 'Ananya Rao',
      speciality: this.auth.session()?.doctor?.specialities[0] || 'General medicine',
      occupation: '',
      caretaker: value.name1,
      mlc: false,
      modeOfPayment: 'Cash',
    };
    const problems = registrationErrors(patient, today);
    const address = this.addressIds();
    const doctor = this.auth.session()?.doctor;
    if (!address?.locationId || !address.cityId || !address.stateId || !address.countryId) {
      problems.push('Find the location and match the pin code before saving.');
    }
    if (!doctor?.hospitalId || !doctor.diagnosisCentreId) {
      problems.push('Sign in again so the hospital and diagnosis centre are available.');
    }
    if (problems.length || !address) {
      this.errors.set(problems);
      return;
    }
    this.saving.set(true);
    this.registrationApi
      .register(
        registrationPayload({
          salutationId: value.salutation,
          firstName: value.firstName,
          middleName: value.middleName,
          lastName: value.lastName,
          gender: value.gender,
          age: age ?? 0,
          dob: value.dob,
          mobile: value.mobile,
          panOrAadhaar: value.aadhaar,
          whatsapp: value.whatsapp,
          email: value.email,
          emergency1Name: value.name1,
          emergency1Number: value.number1,
          emergency1RelationId: value.relation1,
          emergency2Name: value.name2,
          emergency2Number: value.number2,
          emergency2RelationId: value.relation2,
          address1: value.address1,
          address2: value.address2,
          locationId: address.locationId,
          cityId: address.cityId,
          stateId: address.stateId,
          countryId: address.countryId,
          zipcode: value.zipcode,
          hospitalId: doctor?.hospitalId ?? '',
          diagnosisCentreId: doctor?.diagnosisCentreId ?? '',
          bloodGroup: optionLabel(this.catalog.bloodGroups(), value.bloodGroup),
          languageId: value.language,
          referralId: value.referralChannel,
          passport: value.passport,
          donateBlood: value.donateBlood,
          profileImage: this.profileImage(),
          idProof: this.idProofData(),
        }),
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (outcome) => {
          this.saving.set(false);
          if (!outcome.accepted) {
            this.errors.set([outcome.result]);
            return;
          }
          const stored = this.store.register(patient, doctor?.mrPrefix || 'SSH', today, outcome.patId);
          if ('errors' in stored) {
            this.errors.set(stored.errors);
            return;
          }
          void this.router.navigateByUrl(`/tabs/patients/${stored.mrNo}/assessment`);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.errors.set([messageOf(error)]);
        },
      });
  }
}
