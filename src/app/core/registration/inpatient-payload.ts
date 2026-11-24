import type { ClockTime } from '../../features/clinical/clinical.model';
import { encryptText } from '../auth/hospital-cipher';

import type { InpatientDetail } from './inpatient-catalog';

export function clock24(time: ClockTime): string {
  let hour = Number(time.hour);
  if (time.period === 'PM' && hour < 12) hour += 12;
  if (time.period === 'AM' && hour === 12) hour = 0;
  if (!Number.isFinite(hour)) hour = 0;
  return `${String(hour).padStart(2, '0')}:${time.minute || '00'}`;
}

export function admissionUpdate(input: {
  detail: InpatientDetail;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  specialityId: string;
  wardId: string;
  bedNo: string;
  surgeryRequired: string;
  surgeryName: string;
  surgeryDate: string;
  surgeryTime: string;
  surgeonId: string;
  anaesthetistId: string;
  dischargeTime: string;
  dischargeReason: string;
}): Record<string, unknown> {
  const detail = input.detail;
  const surgeon = input.surgeonId ? [input.surgeonId] : [];
  return {
    prov_id: input.doctorId,
    specialization_id: input.specialityId,
    life_style_id: detail.lifeStyleId,
    admission_id: detail.admissionId || detail.inpatientId,
    discharge_time: input.dischargeTime,
    ward_id: input.wardId,
    bed_no: input.bedNo,
    marital_status: '',
    prev_hosp_det: '',
    drug_details: '',
    env_details: '',
    food_details: '',
    id_proof_id: '',
    id_proof_det: '',
    unit: '',
    mlc_type: detail.mlc || 'No',
    mlc_details: '',
    admission_reason: '',
    discharge_reason: input.dischargeReason,
    surgery_date: input.surgeryDate,
    surgery_time: input.surgeryTime,
    admission_date: detail.admissionDate,
    admission_time: detail.admissionTime,
    req_surgery: input.surgeryRequired,
    surgeon,
    first_name: cipher(detail.cipherFirst, detail.firstName),
    middle_name: cipher(detail.cipherMiddle, detail.middleName),
    last_name: cipher(detail.cipherLast, detail.lastName),
    client_reg_id: detail.clientRegId,
    anaest_doc: input.anaesthetistId ? [input.anaesthetistId] : [],
    surgery_id: detail.surgeryId || '0',
    surgery_list: [],
    surg_doc: surgeon,
    surgery_name: input.surgeryName,
    approved_amount: detail.approvedAmount || '0',
    created_by: input.doctorId,
    app_id: detail.appId,
    hptl_id: input.hospitalId,
    createdby_txt: input.doctorName,
    adm_type: 'inpatient',
    gen_inpat_id: 'Sequence',
    doc_reg_id: input.doctorId,
  };
}

function cipher(existing: string, plain: string): string {
  if (existing && existing !== plain) return existing;
  return plain ? encryptText(plain) : '';
}
