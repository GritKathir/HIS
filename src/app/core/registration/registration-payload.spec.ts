import { encryptText } from '../auth/hospital-cipher';

import { registrationOutcome, registrationPayload } from './registration-payload';

describe('registration payload', () => {
  it('matches the confirmed hospital body, including the encrypted fields', () => {
    const body = registrationPayload({
      salutationId: '1',
      firstName: 'KUMMAR',
      middleName: 'K',
      lastName: 'K',
      gender: 'Male',
      age: 27,
      dob: '1999-10-10',
      mobile: '123456789',
      panOrAadhaar: '121233333333',
      whatsapp: '123456789',
      email: 'kumaran2@gmail.com',
      emergency1Name: 'KUMMAR s',
      emergency1Number: '777777777777777',
      emergency1RelationId: '5',
      emergency2Name: 'KUMMARs',
      emergency2Number: '222222222222222',
      emergency2RelationId: '5',
      address1: 'chennai',
      address2: 'chennai',
      locationId: '154959',
      cityId: '504',
      stateId: '17',
      countryId: '91',
      zipcode: '641008',
      hospitalId: '222',
      diagnosisCentreId: '27',
      bloodGroup: 'B +ve',
      languageId: '1',
      referralId: '7',
      passport: 'C9876543',
      donateBlood: false,
      profileImage: 'photo-base64',
      idProof: 'proof-base64',
    });

    expect(body).toMatchObject({
      profile_image: 'photo-base64',
      salutation: '1',
      first_name: 'eXgO7ewDfcco2UAjin8vEQ==',
      middle_name: 'Kj1z+fsS/wQrHWTM+X8m+g==',
      last_name: 'Kj1z+fsS/wQrHWTM+X8m+g==',
      gender: 'NnVN3tgAK7RCnq2Y4WPnCA==',
      age: 27,
      dob: '1999-10-10',
      SSN_PAN_number: 'h3ruX4i3/2DlM8E2Jfm4rQ==',
      emerg_contact1_name: 'KUMMAR s',
      emerg_contact1: 'qA9jLFTuleKgny9VkBtUfA==',
      emerg_contact1_rel: '5',
      emerg_contact2_name: 'KUMMARs',
      emerg_contact2: 'WT4BAeFiM417fGoeoA+ylw==',
      emerg_contact2_rel: '5',
      email: 'GrXX/YmZCpTdovqVHfLb+oB2CiNeSkUy7dLCyn9mso8=',
      hptl_clinic_id: '222',
      country: 'IN',
      id_proof: 'proof-base64',
      rep: true,
      diag_centre_id: '27',
      blood_group: 'B +ve',
      language: '1',
      ref_source: '7',
      abha_number: '',
      abha_status: '',
      passport: 'mCkNFZXweNpH1UrNaNlMww==',
      blood_donation: 0,
    });
    expect(body['mobile']).toBe(encryptText('123456789'));
    expect(body['whatsapp_number']).toBe(body['mobile']);
    const address = body['address'] as Record<string, unknown>[];
    expect(address[0]).toEqual({
      address1: 'UeT94FxMBu8EmU0tNgXHig==',
      address2: 'UeT94FxMBu8EmU0tNgXHig==',
      location: '154959',
      city: '504',
      state: '17',
      country: '91',
      zipcode: 'VbXyp8PC7MkHuOQFzuSGDA==',
      type: 'pres',
      is_permanent: '1',
    });
  });

  it('treats key 1 as registered and any other key as not registered', () => {
    expect(
      registrationOutcome({
        pat_id: 'SSH092557',
        client_id: '17504115716096341',
        result: 'Registered successfully',
        key: '1',
        barcode: '/gritrest/images/clnt/barcode/222/SSH092557_barcode.png',
      }).accepted,
    ).toBe(true);
    expect(
      registrationOutcome({
        pat_id: 'SSH092554',
        result: 'Patient details already exists, try with different name',
        key: '2',
      }).accepted,
    ).toBe(false);
  });
});
