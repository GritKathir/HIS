import { encryptText } from '../auth/hospital-cipher';

import { catalogOptions, doctorsFromPayload, inpatientDetail, specialitiesFromPayload } from './inpatient-catalog';

describe('inpatient catalog', () => {
  it('reads doctors, specialities, and the encrypted patient chart', () => {
    expect(doctorsFromPayload({ doctors: [{ prov_id: '740', first_name: 'Arun', last_name: 'Thilak' }] })).toEqual([
      { id: '740', label: 'Arun Thilak' },
    ]);
    expect(specialitiesFromPayload({ specializations: [{ spl_id: '3', spl_name: 'Cardiology' }] })).toEqual([
      { id: '3', label: 'Cardiology' },
    ]);
    expect(
      catalogOptions(
        { fluid_types: [{ fluid_type_id: '1', description: 'Liquid', input_output: 'input' }] },
        'fluid_types',
        'fluid_type_id',
        'description',
        'input_output',
      ),
    ).toEqual([{ id: '1', label: 'Liquid', extra: 'input' }]);
    const detail = inpatientDetail({
      mrno: 'SSH000017',
      life_style_id: '66524',
      inpatient_id: '8712',
      first_name: encryptText('Rajan'),
      last_name: 'Kumar',
      med_history: [
        {
          product_name: 'CAP CREON',
          morning: '1',
          afternoon: '0',
          evening: '1',
          night: '1',
          intake: '7',
          time_duration: 'After food',
        },
      ],
    });
    expect(detail.firstName).toBe('Rajan');
    expect(detail.lifeStyleId).toBe('66524');
    expect(detail.medicines[0]?.name).toBe('CAP CREON');
  });
});
