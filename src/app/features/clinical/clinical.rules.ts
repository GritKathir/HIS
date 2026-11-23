import type { ClinicalPatient, ClockTime, Vitals } from './clinical.model';

export function ageFromDob(iso: string, today = new Date()): number | null {
  if (!iso) {
    return null;
  }
  const dob = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dob.getTime()) || dob > today) {
    return null;
  }
  let age = today.getFullYear() - dob.getFullYear();
  const month = today.getMonth() - dob.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
}

export function formatDisplayDate(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-');
  if (!year || !month || !day) {
    return '';
  }
  return `${day}-${month}-${year}`;
}

export function toCentimetres(value: number, unit: Vitals['heightUnit']): number {
  return unit === 'ft' ? value * 30.48 : value;
}

export function toKilograms(value: number, unit: Vitals['weightUnit']): number {
  return unit === 'lbs' ? value * 0.45359237 : value;
}

/** BMI = kg / m². Height is converted to metres first. */
export function bodyMassIndex(kg: number, cm: number): number | null {
  if (kg <= 0 || cm <= 0) {
    return null;
  }
  const metres = cm / 100;
  return Math.round((kg / (metres * metres)) * 10) / 10;
}

/** Mifflin–St Jeor. Male +5, female and other −161. */
export function basalMetabolicRate(kg: number, cm: number, age: number, gender: string): number | null {
  if (kg <= 0 || cm <= 0 || age < 0) {
    return null;
  }
  const male = gender.toLowerCase().startsWith('m') && !gender.toLowerCase().startsWith('f');
  return Math.round(10 * kg + 6.25 * cm - 5 * age + (male ? 5 : -161));
}

export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function nextMr(current: number, prefix = 'SSH'): string {
  return `${prefix}${String(current).padStart(6, '0')}`;
}

export function nextIp(current: number): string {
  return `IP${String(current).padStart(6, '0')}`;
}

const RANGES: Record<string, [number, number, string]> = {
  tempF: [95, 108, 'Temperature'],
  pr: [30, 220, 'Pulse'],
  rr: [5, 60, 'Respiratory rate'],
  spo2: [50, 100, 'SpO2'],
  cbg: [20, 700, 'CBG / GRBS'],
  systolic: [60, 260, 'Systolic pressure'],
  diastolic: [30, 160, 'Diastolic pressure'],
  heightCm: [30, 250, 'Height'],
  weightKg: [1, 400, 'Weight'],
};

export function vitalErrors(vitals: Vitals): string[] {
  const errors: string[] = [];
  const check = (key: keyof typeof RANGES, value: number | null): void => {
    if (value === null || Number.isNaN(value)) {
      return;
    }
    const [min, max, label] = RANGES[key];
    if (value < min || value > max) {
      errors.push(`${label} must be between ${min} and ${max}.`);
    }
  };
  if (vitals.height !== null) {
    check('heightCm', toCentimetres(vitals.height, vitals.heightUnit));
  }
  if (vitals.weight !== null) {
    check('weightKg', toKilograms(vitals.weight, vitals.weightUnit));
  }
  check('tempF', vitals.tempF);
  check('pr', vitals.pr);
  check('rr', vitals.rr);
  check('spo2', vitals.spo2);
  check('cbg', vitals.cbg);
  check('systolic', vitals.systolic);
  check('diastolic', vitals.diastolic);
  if (vitals.systolic !== null && vitals.diastolic !== null && vitals.systolic <= vitals.diastolic) {
    errors.push('Systolic pressure must be greater than diastolic pressure.');
  }
  return errors;
}

export function registrationErrors(patient: ClinicalPatient, today = new Date()): string[] {
  const errors: string[] = [];
  if (!patient.salutation) errors.push('Salutation is required.');
  if (!patient.firstName.trim()) errors.push('First name is required.');
  if (!patient.lastName.trim()) errors.push('Last name is required.');
  if (!patient.dob) errors.push('Date of birth is required.');
  else if (ageFromDob(patient.dob, today) === null) errors.push('Date of birth cannot be in the future.');
  if (patient.age < 0) errors.push('Age is required.');
  if (!patient.gender) errors.push('Gender is required.');
  if (!/^\d{10}$/.test(patient.mobile)) errors.push('Mobile number must be 10 digits.');
  if (patient.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patient.email)) errors.push('Enter a valid email.');
  if (patient.aadhaar && !/^\d{12}$/.test(patient.aadhaar)) errors.push('Aadhaar number must be 12 digits.');
  if (patient.whatsapp && !/^\d{10}$/.test(patient.whatsapp)) errors.push('WhatsApp number must be 10 digits.');
  for (const contact of patient.emergency) {
    if (contact.number && !/^\d{5,15}$/.test(contact.number)) {
      errors.push('Emergency numbers must be 5 to 15 digits.');
    }
  }
  if (patient.zipcode && !/^\d{6}$/.test(patient.zipcode)) errors.push('Zipcode must be 6 digits.');
  if (!patient.location.trim()) errors.push('Location is required.');
  return errors;
}

export function clockValue(time: ClockTime, day: string): number {
  let hour = Number(time.hour) % 12;
  if (time.period === 'PM') hour += 12;
  return new Date(`${day}T${String(hour).padStart(2, '0')}:${time.minute}:00`).getTime();
}

export function isOnOrAfter(later: string, earlier: string): boolean {
  if (!later || !earlier) return true;
  return later >= earlier;
}
