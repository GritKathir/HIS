import { environment } from '../../../../environments/environment';
import { ipaddress } from '../../../core/ipaddress';

export type VoiceMode = 'prescription' | 'diagnostic' | 'conversation' | 'dictation';

export const VOICE_LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'Hindi' },
  { id: 'ta', label: 'Tamil' },
  { id: 'te', label: 'Telugu' },
  { id: 'ml', label: 'Malayalam' },
] as const;

export interface VoiceCall {
  url: string;
  sampleRate: number;
  fields: Record<string, string>;
}

export function voiceCall(mode: VoiceMode, pharmaId: string, language: string): VoiceCall {
  const rx = environment.voiceRxUrl.replace(/\/$/, '');
  const clinical = environment.voiceClinicalUrl.replace(/\/$/, '');
  if (mode === 'prescription') {
    return {
      url: `${rx}/prescription/writerx`,
      sampleRate: 16000,
      fields: { pharma_id: pharmaId, sampling_rate: '16000' },
    };
  }
  if (mode === 'diagnostic') {
    return {
      url: `${rx}/prescription/dx_test`,
      sampleRate: 48000,
      fields: { sampling_rate: '48000' },
    };
  }
  if (mode === 'conversation') {
    return {
      url: `${clinical}/prescription/voice_conversation_inp`,
      sampleRate: 16000,
      fields: {
        sampling_rate: '16000',
        pharma_id: pharmaId,
        task: 'transcribe',
        language,
      },
    };
  }
  return {
    url: `${clinical}/prescription/sequence`,
    sampleRate: 16000,
    fields: {
      sampling_rate: '16000',
      pharma_id: pharmaId,
      task: 'transcribe',
      language: 'en',
    },
  };
}

export function voiceNeedsPharmacy(mode: VoiceMode): boolean {
  return mode !== 'diagnostic';
}

export function pipecatConnectUrl(mode: VoiceMode): string {
  if (mode === 'prescription') {
    return environment.pipecatPrescriptionConnectUrl;
  }
  if (mode === 'diagnostic') {
    return environment.pipecatDiagnosticConnectUrl;
  }
  if (mode === 'conversation') {
    return environment.pipecatConversationInpatientUrl;
  }
  return ipaddress.pipecatDictationConnectUrl;
}

export function pipecatSampleRate(mode: VoiceMode): number {
  return mode === 'diagnostic' ? 48000 : 16000;
}

export function voiceText(body: unknown): string {
  const value = unwrap(body);
  if (typeof value === 'string') {
    return value.trim();
  }
  if (!value || typeof value !== 'object') {
    return '';
  }
  const record = value as Record<string, unknown>;
  const direct = firstText(record, ['text', 'transcript', 'result', 'transcription', 'consent_form', 'diagnosis']);
  if (direct) {
    return direct;
  }
  if (record['audio_conv'] != null) {
    return voiceText(record['audio_conv']) || JSON.stringify(record['audio_conv'], null, 2);
  }
  if (Array.isArray(record['medicines'])) {
    return record['medicines'].map((item) => voiceText(item) || JSON.stringify(item)).join('\n');
  }
  return '';
}

function unwrap(body: unknown): unknown {
  if (typeof body !== 'string') {
    return body;
  }
  const trimmed = body.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return trimmed;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return trimmed;
  }
}

function firstText(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  const name = record['product_name'] ?? record['medicine'] ?? record['name'];
  return typeof name === 'string' ? name.trim() : '';
}
