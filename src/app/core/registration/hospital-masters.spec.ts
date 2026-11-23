import { citiesFromPayload, hospitalToday, locationsFromPayload, optionsFromPayload } from './hospital-masters';

describe('hospital registration masters', () => {
  it('reads salutation, relation, blood group, and language rows', () => {
    expect(optionsFromPayload({ salutations: [{ salutation_id: '1', salutation_desc: 'Mr' }] })).toEqual([
      { id: '1', label: 'Mr' },
    ]);
    expect(optionsFromPayload({ relation: [{ relationship_id: '2', relationship_name: 'Father' }] })).toEqual([
      { id: '2', label: 'Father' },
    ]);
    expect(optionsFromPayload({ blood_groups: [{ blood_group_id: '1', description: 'O +ve' }] })).toEqual([
      { id: '1', label: 'O +ve' },
    ]);
    expect(optionsFromPayload({ languages: [{ language_id: '8', description: 'Kannada' }] })).toEqual([
      { id: '8', label: 'Kannada' },
    ]);
    expect(optionsFromPayload({ states: [{ state_id: '20', state_desc: 'Uttar Pradesh' }] })).toEqual([
      { id: '20', label: 'Uttar Pradesh' },
    ]);
    expect(optionsFromPayload({ countries: [{ country_id: '91', country_desc: 'India' }] })).toEqual([
      { id: '91', label: 'India' },
    ]);
  });

  it('reads a referral list from the first object array when the key is not known', () => {
    expect(optionsFromPayload({ glc: [{ glc_id: '4', description: 'Walk-in' }] })).toEqual([
      { id: '4', label: 'Walk-in' },
    ]);
  });

  it('reads locations and cities', () => {
    expect(
      locationsFromPayload({
        locations: [{ location_id: '120027', pincode: '625001', description: 'Madurai' }],
      }),
    ).toEqual([{ id: '120027', label: 'Madurai', pincode: '625001' }]);
    expect(
      citiesFromPayload({
        cities: [{ city_id: '594', city_desc: 'Ambedkar Nagar', zipcode: '224132', location_id: '140794' }],
      }),
    ).toEqual([{ id: '594', label: 'Ambedkar Nagar', zipcode: '224132', locationId: '140794' }]);
  });

  it('reads the hospital current date', () => {
    const today = hospitalToday({ current_date: '2026-11-23', current_time: '13:05' });
    expect(today?.getFullYear()).toBe(2026);
    expect(today?.getMonth()).toBe(10);
    expect(today?.getDate()).toBe(23);
    expect(hospitalToday({})).toBeNull();
  });
});
