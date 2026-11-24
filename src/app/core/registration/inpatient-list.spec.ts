import { encryptText } from '../auth/hospital-cipher';

import { inpatientsFromPayload } from './inpatient-list';

describe('hospital patient text', () => {
  it('decrypts the name, gender, mobile, address, and pin code from the hospital list', () => {
    const [row] = inpatientsFromPayload({
      patients: [
        {
          patient_id: 'SSH000017',
          first_name: 'gruRv+Tky5sEqucVXicEvA==',
          middle_name: 'fEGVd2q6JqDCgIp+spr8GQ==',
          last_name: 'FpLTEWc1z45ornxRuA7JzdbyIn/WQg7L+okEDOxhA28=',
          gender: 'NnVN3tgAK7RCnq2Y4WPnCA==',
          mobile: 'TDRAY6zVNc62LE5kKW75oQ==',
          address1: 'Hb99YlhqE34x26dWHGeTww==',
          address2: '',
          zipcode: 'VbXyp8PC7MkHuOQFzuSGDA==',
        },
      ],
    });
    expect(row?.name).toBe('RAJAN S/O MARUTHACHALAM');
    expect(row?.gender).toBe('Male');
    expect(row?.mobile).toBe('999410720');
    expect(row?.address1).toBe('KG CHAVADI');
    expect(row?.address2).toBe('');
    expect(row?.zipcode).toBe('641008');
  });
});

describe('inpatient list', () => {
  it('reads a hospital patient row, including an encrypted name', () => {
    const rows = inpatientsFromPayload({
      inpat_list: [
        {
          pat_id: 'SSH000017',
          first_name: encryptText('Meera'),
          last_name: 'Iyer',
          age: '45',
          gender: 'Female',
          ip_no: 'IP18',
          ward_desc: 'General',
          bed_no: 'G-02',
          floor_desc: 'Ground',
          doc_name: 'Ananya Rao',
          spl_name: 'General medicine',
          doa: '2026-11-23',
        },
      ],
    });

    expect(rows).toEqual([
      {
        mrNo: 'SSH000017',
        name: 'Meera Iyer',
        age: '45',
        gender: 'Female',
        mobile: '',
        address1: '',
        address2: '',
        zipcode: '',
        ipNo: 'IP18',
        speciality: 'General medicine',
        ward: 'General',
        wardId: '',
        bed: 'G-02',
        doctor: 'Ananya Rao',
        floor: 'Ground',
        admittedAt: '2026-11-23',
        inpatientId: '',
        clientRegId: '',
        relationId: '',
        appId: '',
        cipherFirst: encryptText('Meera'),
        cipherMiddle: '',
        cipherLast: 'Iyer',
        cipherMobile: '',
      },
    ]);
  });
});
