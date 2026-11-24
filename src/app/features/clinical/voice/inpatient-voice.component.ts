import { ChangeDetectionStrategy, Component, DestroyRef, inject, output, signal } from '@angular/core';
import { IonButton, IonSelect, IonSelectOption } from '@ionic/angular';

import { toApiException } from '../../../core/models/api-error.model';

import { InpatientVoiceApi, type VoiceTranscript } from './inpatient-voice.service';
import { VOICE_LANGUAGES, type VoiceMode } from './voice-request';
import { startWavCapture, type WavCapture } from './wav-capture';

@Component({
  selector: 'app-inpatient-voice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton, IonSelect, IonSelectOption],
  template: `
    <section class="voice-panel his-glass" aria-label="Inpatient voice">
      <div>
        <p class="his-kicker">Voice</p>
        <h2>Speak into the chart</h2>
        <p class="voice-copy">
          Record, then stop. The clip is sent as audio and the transcript is written into the matching section.
        </p>
      </div>
      <div class="segment" role="group" aria-label="Voice task">
        @for (item of modes; track item.id) {
          <button type="button" [class.is-on]="mode() === item.id" (click)="mode.set(item.id)">{{ item.label }}</button>
        }
      </div>
      @if (mode() === 'conversation') {
        <ion-select
          label="Language"
          interface="popover"
          fill="outline"
          [value]="language()"
          (ionChange)="language.set($event.detail.value)"
        >
          @for (item of languages; track item.id) {
            <ion-select-option [value]="item.id">{{ item.label }}</ion-select-option>
          }
        </ion-select>
      } @else {
        <p class="voice-copy">English only.</p>
      }
      <div class="clinical-actions">
        @if (!recording()) {
          <ion-button type="button" [disabled]="busy()" (click)="record()">
            {{ busy() ? 'Transcribing' : 'Record' }}
          </ion-button>
        } @else {
          <ion-button type="button" color="danger" (click)="finish()">Stop and send</ion-button>
        }
      </div>
      @if (status()) {
        <p class="voice-copy">{{ status() }}</p>
      }
      @if (error()) {
        <p class="clinical-errors" role="alert">{{ error() }}</p>
      }
      @if (transcript()) {
        <p class="voice-result">{{ transcript() }}</p>
      }
    </section>
  `,
})
export class InpatientVoiceComponent {
  readonly applied = output<VoiceTranscript>();
  private readonly api = inject(InpatientVoiceApi);
  private readonly destroyRef = inject(DestroyRef);
  private capture: WavCapture | null = null;
  readonly modes: { id: VoiceMode; label: string }[] = [
    { id: 'prescription', label: 'Medicine' },
    { id: 'diagnostic', label: 'Diagnostic' },
    { id: 'conversation', label: 'Conversation' },
    { id: 'dictation', label: 'Dictation' },
  ];
  readonly languages = VOICE_LANGUAGES;
  readonly mode = signal<VoiceMode>('prescription');
  readonly language = signal('en');
  readonly recording = signal(false);
  readonly busy = signal(false);
  readonly status = signal('');
  readonly error = signal('');
  readonly transcript = signal('');

  constructor() {
    this.destroyRef.onDestroy(() => {
      const capture = this.capture;
      this.capture = null;
      if (capture) {
        void capture.stop();
      }
    });
  }

  async record(): Promise<void> {
    this.error.set('');
    this.transcript.set('');
    try {
      this.capture = await startWavCapture(this.sampleRate());
      this.recording.set(true);
      this.status.set('Listening. Speak, then stop to send the recording.');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'The microphone could not start.');
    }
  }

  async finish(): Promise<void> {
    const capture = this.capture;
    this.capture = null;
    this.recording.set(false);
    if (!capture) {
      return;
    }
    this.busy.set(true);
    this.status.set('Sending the recording.');
    try {
      const audio = await capture.stop();
      this.api.transcribe(this.mode(), audio, this.language()).subscribe({
        next: (result) => {
          this.busy.set(false);
          this.transcript.set(result.text);
          this.status.set('Transcript received.');
          this.applied.emit(result);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.status.set('');
          this.error.set(toApiException(error).message);
        },
      });
    } catch (error) {
      this.busy.set(false);
      this.status.set('');
      this.error.set(error instanceof Error ? error.message : 'The recording could not be prepared.');
    }
  }

  private sampleRate(): number {
    return this.mode() === 'diagnostic' ? 48000 : 16000;
  }
}
