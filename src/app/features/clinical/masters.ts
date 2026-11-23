export const SALUTATIONS = ['Mr', 'Mrs', 'Ms', 'Dr', 'Master', 'Baby'];
export const GENDERS = ['Female', 'Male', 'Other'];
export const RELATIONS = ['Father', 'Mother', 'Spouse', 'Son', 'Daughter', 'Sibling', 'Friend', 'Other'];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
export const LANGUAGES = ['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Malayalam', 'Marathi', 'Bengali'];
export const COUNTRIES = ['India'];
export const STATES = ['Karnataka', 'Tamil Nadu', 'Kerala', 'Maharashtra', 'Delhi'];
export const DISTRICTS: Record<string, string[]> = {
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai'],
  Kerala: ['Thiruvananthapuram', 'Kochi', 'Kozhikode'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur'],
  Delhi: ['New Delhi', 'South Delhi'],
};
export const REFERRAL_CHANNELS = ['Walk-in', 'Doctor', 'Hospital', 'Camp', 'Online', 'Staff'];
export const SPECIALITIES = ['General medicine', 'Cardiology', 'General surgery', 'Anaesthesia', 'Orthopaedics'];
export interface StaffMaster {
  name: string;
  speciality: string;
}
export const DOCTORS: StaffMaster[] = [
  { name: 'Ananya Rao', speciality: 'General medicine' },
  { name: 'Karthik Menon', speciality: 'Cardiology' },
  { name: 'Leela Nair', speciality: 'General surgery' },
  { name: 'Farhan Qureshi', speciality: 'Anaesthesia' },
  { name: 'Meenakshi Iyer', speciality: 'Orthopaedics' },
];
export const WARDS = ['General', 'ICU', 'Private', 'Maternity'];
export const FLOORS = ['Ground', 'First', 'Second', 'ICU'];
export const COMORBIDITIES = [
  'Diabetes',
  'Hypertension',
  'CKD',
  'CAD',
  'CVD',
  'Tuberculosis',
  'COPD',
  'Thyroid disorder',
  'Seizure disorder',
  'Jaundice',
  'APD',
  'Others',
];
export const HEIGHT_UNITS = ['cms', 'ft'] as const;
export const WEIGHT_UNITS = ['kgs', 'lbs'] as const;
export const DURATION_UNITS = ['day(s)', 'week(s)', 'month(s)'];
export const INTAKES = ['Before food', 'After food', 'With food', 'Empty stomach'];
export const ROUTES = ['Oral', 'IV', 'IM', 'SC', 'Topical', 'Inhalation'];
export const SESSIONS = [
  'Once a day',
  'Twice a day',
  'Thrice a day',
  'Four times a day',
  'Alternate day',
  'SOS',
  'Stat',
];
export const MEDICINES = [
  'Paracetamol 500 mg',
  'Pantoprazole 40 mg',
  'Cetirizine 10 mg',
  'Amoxicillin 500 mg',
  'Insulin regular',
  'Normal saline',
  'Atorvastatin 10 mg',
];
export const ICD_CODES = [
  { code: 'E11.9', description: 'Type 2 diabetes mellitus without complications' },
  { code: 'I10', description: 'Essential hypertension' },
  { code: 'E87.5', description: 'Hyperkalemia' },
  { code: 'J06.9', description: 'Acute upper respiratory infection' },
  { code: 'N39.0', description: 'Urinary tract infection' },
];
export const LAB_TESTS = ['CBC', 'LFT', 'KFT', 'RBS', 'HbA1c', 'Serum electrolytes', 'Urine routine'];
export const RADIOLOGY_TESTS = ['Chest X-ray', 'USG abdomen', 'CT head', 'MRI brain', 'ECG'];
export const PACKAGES = ['LFT', 'KFT', 'CBC', 'Fever panel', 'ANC profile'];
export const REPORT_TYPES = ['Laboratory', 'Radiology', 'Discharge summary', 'Prescription scan', 'Other'];
export const CHARGE_TYPES = ['Consultation', 'Dressing', 'Nebulisation', 'Injection', 'Procedure'];
export const GLUCOSE_TYPES = ['Before food', 'After food', 'Fasting', 'Random', 'Bedtime'];
export const FLUID_TYPES = ['Oral', 'IV', 'Urine', 'Drain', 'Stool', 'Vomit'];
export const FLUID_DIRECTIONS = ['Input', 'Output'] as const;
export const PRE_HOSPITAL = ['Home', 'Other hospital', 'Clinic', 'Emergency'];
export const HABIT_LEVELS = ['Never', 'Former', 'Occasional', 'Current', 'Daily'];
export const ANAESTHESIA_TYPES = ['General', 'Spinal', 'Local', 'Regional', 'Sedation'];
export const SIDE_EFFECTS = ['None', 'Nausea', 'Hypotension', 'Allergy'];
export const DISCHARGE_REASONS = ['Recovered', 'Referred', 'Against advice', 'Absconded'];
export const PAYMENT_MODES = ['Cash', 'Card', 'UPI', 'Insurance', 'Corporate'];
export const HOURS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
export const MINUTES = ['00', '15', '30', '45'];
export const PAIN_LABELS = [
  'No pain',
  'Very mild',
  'Discomforting',
  'Tolerable',
  'Distressing',
  'Very distressing',
  'Intense',
  'Very intense',
  'Horrible',
  'Excruciating',
  'Unspeakable',
];

export function doctorsFor(speciality: string): string[] {
  return DOCTORS.filter((doctor) => !speciality || doctor.speciality === speciality).map((doctor) => doctor.name);
}
