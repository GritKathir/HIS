import { emptyVitals } from './clinical.model';
import { ageFromDob, basalMetabolicRate, bodyMassIndex, nextMr, vitalErrors } from './clinical.rules';

describe('clinical rules', () => {
  it('calculates BMI from centimetres and issues an MR number', () => {
    expect(bodyMassIndex(70, 170)).toBe(24.2);
    expect(nextMr(17)).toBe('SSH000017');
    expect(ageFromDob('2026-12-01', new Date('2026-11-23'))).toBeNull();
  });

  it('uses Mifflin–St Jeor and rejects a reversed blood pressure', () => {
    expect(basalMetabolicRate(70, 170, 54, 'Female')).toBe(1332);
    const vitals = emptyVitals();
    vitals.systolic = 80;
    vitals.diastolic = 120;
    expect(vitalErrors(vitals)).toContain('Systolic pressure must be greater than diastolic pressure.');
  });
});
