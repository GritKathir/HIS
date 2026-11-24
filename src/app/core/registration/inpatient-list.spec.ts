import { encryptText } from '../auth/hospital-cipher';

import { inpatientsFromPayload } from './inpatient-list';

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
