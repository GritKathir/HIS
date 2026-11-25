import { ChangeDetectionStrategy, Component, DestroyRef, inject, output, signal } from '@angular/core';
import { IonButton, IonSelect, IonSelectOption } from '@ionic/angular';

import { AuthService } from '../../../core/services/auth.service';

import type { VoiceTranscript } from './inpatient-voice.service';
import { PipecatDictationPipelineService } from './pipecat-dictation-pipeline.service';
import { VOICE_LANGUAGES, pipecatConnectUrl, pipecatSampleRate, voiceText, type VoiceMode } from './voice-request';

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
          The microphone stays on a live session. Speech is transcribed once, when you stop.
        </p>
      </div>
      <div class="segment" role="group" aria-label="Voice task">
        @for (item of modes; track item.id) {
          <button type="button" [disabled]="recording() || busy()" [class.is-on]="mode() === item.id" (click)="mode.set(item.id)">
            {{ item.label }}
          </button>
        }
      </div>
      @if (mode() === 'conversation') {
        <ion-select
          label="Language"
          interface="popover"
          fill="outline"
          [disabled]="recording() || busy()"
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
          <ion-button type="button" color="danger" (click)="finish()">Stop and transcribe</ion-button>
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
  private readonly pipeline = inject(PipecatDictationPipelineService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly modes: { id: VoiceMode; label: string }[] = [
    { id: 'prescription', label: 'Medicine' },
    { id: 'diagnostic', label: 'Diagnostic' },
    { id: 'conversation', label: 'Conversation' },
    { id: 'dictation', label: 'Dictation' },
  ];
  readonly languages = VOICE_LANGUAGES;
  readonly mode = signal<VoiceMode>('dictation');
  readonly language = signal('en');
  readonly recording = signal(false);
  readonly busy = signal(false);
  readonly status = signal('');
  readonly error = signal('');
  readonly transcript = signal('');

  constructor() {
    this.destroyRef.onDestroy(() => {
      void this.pipeline.cancel();
    });
  }

  async record(): Promise<void> {
    this.error.set('');
    this.transcript.set('');
    const mode = this.mode();
    const doctor = this.auth.session()?.doctor;
    const pharmaId = doctor?.pharmacyId || doctor?.diagnosisCentreId || '';
    try {
      await this.pipeline.start({
        mode,
        language: mode === 'conversation' ? this.language() : 'en',
        samplingRate: pipecatSampleRate(mode),
        connectUrl: pipecatConnectUrl(mode),
        requestData: {
          pharma_id: pharmaId,
          task: 'transcribe',
          voice_task: mode,
        },
        callbacks: {
          onTranscript: (text) => this.deliver(mode, text, text),
          onConversationResult: (payload) => this.deliver(mode, voiceText(payload), payload),
          onRecordingChange: (recording) => {
            this.recording.set(recording);
            if (recording) {
              this.status.set('Listening. Stop when the note is finished.');
            }
          },
          onLoadingChange: (loading) => {
            this.busy.set(loading);
            if (loading && !this.recording()) {
              this.status.set('Opening the voice session.');
            }
            if (loading && this.recording()) {
              this.status.set('Transcribing the whole recording.');
            }
          },
          onError: (err) => {
            this.error.set(err instanceof Error ? err.message : 'The voice session failed.');
          },
        },
      });
    } catch (error) {
      this.busy.set(false);
      this.recording.set(false);
      this.error.set(error instanceof Error ? error.message : 'The voice session could not start.');
    }
  }

  async finish(): Promise<void> {
    this.status.set('Transcribing the whole recording.');
    await this.pipeline.stop();
    if (!this.transcript() && !this.error()) {
      this.status.set('The session ended without a transcript.');
    }
  }

  private deliver(mode: VoiceMode, text: string, raw: unknown): void {
    const transcript = text.trim();
    if (!transcript) {
      this.error.set('The voice service returned no transcript.');
      return;
    }
    this.transcript.set(transcript);
    this.status.set('Transcript received.');
    this.applied.emit({ mode, text: transcript, raw });
  }
}
