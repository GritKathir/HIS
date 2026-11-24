import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, timeout, type Observable } from 'rxjs';

import { NetworkLog } from '../../../core/http/network-log';
import { AuthService } from '../../../core/services/auth.service';

import { voiceCall, voiceNeedsPharmacy, voiceText, type VoiceMode } from './voice-request';

const VOICE_TIMEOUT_MS = 10 * 60 * 1000;

export interface VoiceTranscript {
  mode: VoiceMode;
  text: string;
  raw: unknown;
}

@Injectable({ providedIn: 'root' })
export class InpatientVoiceApi {
  private readonly http = inject(HttpClient);
  private readonly network = inject(NetworkLog);
  private readonly auth = inject(AuthService);

  transcribe(mode: VoiceMode, audio: Blob, language: string): Observable<VoiceTranscript> {
    const doctor = this.auth.session()?.doctor;
    const pharmaId = doctor?.pharmacyId || doctor?.diagnosisCentreId || '';
    if (voiceNeedsPharmacy(mode) && !pharmaId) {
      throw new Error('The signed-in doctor has no pharmacy id for this voice service.');
    }
    const call = voiceCall(mode, pharmaId, language || 'en');
    const body = new FormData();
    body.append('audio', audio, 'dictation.wav');
    for (const [key, value] of Object.entries(call.fields)) {
      body.append(key, value);
    }
    this.network.request(call.url, { audio: 'dictation.wav', bytes: audio.size, ...call.fields });
    return this.http.post(call.url, body, { responseType: 'text' }).pipe(
      timeout(VOICE_TIMEOUT_MS),
      map((response) => {
        const raw = parseBody(response);
        this.network.response(call.url, raw);
        const text = voiceText(raw);
        if (!text) {
          throw new Error('The voice service returned no transcript.');
        }
        return { mode, text, raw } satisfies VoiceTranscript;
      }),
    );
  }
}

function parseBody(response: string): unknown {
  const trimmed = response.trim();
  if (!trimmed) {
    return '';
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return trimmed;
  }
}
