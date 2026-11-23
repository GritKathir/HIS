import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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

import { AuthService } from '../../../../core/services/auth.service';
import { CameraService } from '../../../../core/services/native/camera.service';
import type { ClinicalPatient } from '../../clinical.model';
import { ageFromDob } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { YesNoComponent } from '../../components/yes-no.component';
import {
  BLOOD_GROUPS,
  COUNTRIES,
  DISTRICTS,
  GENDERS,
  LANGUAGES,
  REFERRAL_CHANNELS,
  RELATIONS,
  SALUTATIONS,
  STATES,
} from '../../masters';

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
  readonly step = signal(0);
  readonly errors = signal<string[]>([]);
  readonly photo = signal('');
  readonly steps = [
    'Patient profile',
    'Contact info',
    'Emergency contact',
    'Medical information',
    'Identity and documents',
    'Address and referral',
  ];
  readonly salutations = SALUTATIONS;
  readonly genders = GENDERS;
  readonly relations = RELATIONS;
  readonly bloodGroups = BLOOD_GROUPS;
  readonly languages = LANGUAGES;
  readonly countries = COUNTRIES;
  readonly states = STATES;
  readonly channels = REFERRAL_CHANNELS;
  readonly districts = DISTRICTS;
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
    language: ['Kannada'],
    donateBlood: [false],
    address1: ['NA'],
    address2: [''],
    zipcode: [''],
    location: ['', Validators.required],
    district: [''],
    state: ['Karnataka'],
    country: ['India'],
    referralChannel: ['Walk-in'],
  });
  idProofName = '';
  idProofData = '';

  age(): number | null {
    return ageFromDob(this.form.controls.dob.value);
  }

  async takePhoto(): Promise<void> {
    const photo = await this.camera.capture();
    if (photo) this.photo.set(photo);
  }

  onId(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.idProofName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      this.idProofData = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  }

  next(): void {
    if (this.step() < this.steps.length - 1) this.step.update((value) => value + 1);
  }

  back(): void {
    if (this.step() > 0) this.step.update((value) => value - 1);
  }

  save(): void {
    const value = this.form.getRawValue();
    const age = ageFromDob(value.dob);
    const patient: ClinicalPatient = {
      mrNo: '',
      photo: this.photo(),
      salutation: value.salutation,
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
        { relation: value.relation1, name: value.name1, number: value.number1 },
        { relation: value.relation2, name: value.name2, number: value.number2 },
      ],
      bloodGroup: value.bloodGroup,
      language: value.language,
      donateBlood: value.donateBlood,
      idProofName: this.idProofName,
      idProofData: this.idProofData,
      address1: value.address1,
      address2: value.address2,
      zipcode: value.zipcode,
      location: value.location,
      district: value.district,
      state: value.state,
      country: value.country,
      referralChannel: value.referralChannel,
      doctor: this.auth.session()?.user.fullName || 'Ananya Rao',
      speciality: this.auth.session()?.doctor?.specialities[0] || 'General medicine',
      occupation: '',
      caretaker: value.name1,
      mlc: false,
      modeOfPayment: 'Cash',
    };
    const result = this.store.register(patient, this.auth.session()?.doctor?.mrPrefix || 'SSH');
    if ('errors' in result) {
      this.errors.set(result.errors);
      return;
    }
    void this.router.navigateByUrl(`/tabs/patients/${result.mrNo}/assessment`);
  }
}
