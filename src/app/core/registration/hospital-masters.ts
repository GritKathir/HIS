import { environment } from '../../../environments/environment';

export interface HospitalOption {
  id: string;
  label: string;
}

export interface HospitalLocation {
  id: string;
  label: string;
  pincode: string;
}

export interface HospitalCity {
  id: string;
  label: string;
  zipcode: string;
  locationId: string;
}

export function hospitalUrl(path: string): string {
  const base = environment.hospitalApiUrl.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

export function parseHospitalBody(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('The hospital service returned an empty response.');
  }
  let value: unknown = JSON.parse(trimmed);
  if (typeof value === 'string') {
    value = JSON.parse(value);
  }
  return value;
}

export function optionsFromPayload(payload: unknown): HospitalOption[] {
  return objectRows(payload).flatMap((row) => {
    const id = firstText(row, (key) => key === 'id' || key.endsWith('_id'));
    const label = firstText(
      row,
      (key) => key === 'description' || key === 'name' || key.endsWith('_desc') || key.endsWith('_name'),
    );
    return id && label ? [{ id, label }] : [];
  });
}

export function locationsFromPayload(payload: unknown): HospitalLocation[] {
  const rows = arrayNamed(payload, 'locations');
  return rows.flatMap((row) => {
    const id = text(row['location_id']);
    const label = text(row['description']);
    const pincode = text(row['pincode']);
    return id && label ? [{ id, label, pincode }] : [];
  });
}

export function citiesFromPayload(payload: unknown): HospitalCity[] {
  const rows = arrayNamed(payload, 'cities');
  return rows.flatMap((row) => {
    const id = text(row['city_id']);
    const label = text(row['city_desc']);
    const zipcode = text(row['zipcode']);
    const locationId = text(row['location_id']);
    return id && label ? [{ id, label, zipcode, locationId }] : [];
  });
}

export function hospitalToday(payload: unknown): Date | null {
  if (!isRecord(payload)) {
    return null;
  }
  const iso = text(payload['current_date']);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return null;
  }
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function objectRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter(isRecord);
  }
  if (!isRecord(payload)) {
    return [];
  }
  const preferred = [
    'salutations',
    'relation',
    'blood_groups',
    'languages',
    'referral_channels',
    'referrals',
    'channels',
    'glc',
    'states',
    'countries',
    'data',
  ];
  for (const key of preferred) {
    if (Array.isArray(payload[key])) {
      return payload[key].filter(isRecord);
    }
  }
  for (const value of Object.values(payload)) {
    if (Array.isArray(value) && value.some(isRecord)) {
      return value.filter(isRecord);
    }
  }
  return [];
}

function arrayNamed(payload: unknown, key: string): Record<string, unknown>[] {
  if (!isRecord(payload) || !Array.isArray(payload[key])) {
    return [];
  }
  return payload[key].filter(isRecord);
}

function firstText(row: Record<string, unknown>, match: (key: string) => boolean): string {
  for (const [key, value] of Object.entries(row)) {
    if (match(key)) {
      const found = text(value);
      if (found) {
        return found;
      }
    }
  }
  return '';
}

function text(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
