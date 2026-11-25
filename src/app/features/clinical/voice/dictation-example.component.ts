import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { IonButton } from '@ionic/angular';

import { PipecatDictationPipelineService } from './pipecat-dictation-pipeline.service';
import { voiceText } from './voice-request';

@Component({
  selector: 'app-dictation-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonButton],
  template: `
    <div class="clinical-actions">
      <ion-button type="button" [disabled]="loading() || recording()" (click)="start()">Start</ion-button>
      <ion-button type="button" color="danger" [disabled]="!recording()" (click)="stop()">Stop</ion-button>
    </div>
    <p class="voice-copy">Loading: {{ loading() ? 'yes' : 'no' }}</p>
    <p class="voice-copy">Recording: {{ recording() ? 'yes' : 'no' }}</p>
    @if (error()) {
      <p class="clinical-errors" role="alert">{{ error() }}</p>
    }
    @if (transcript()) {
      <p class="voice-result">{{ transcript() }}</p>
    }
  `,
})
export class DictationExampleComponent {
  readonly language = input('en');
  readonly samplingRate = input<number | string>(48000);
  readonly connectUrl = input('');
  readonly requestData = input<Record<string, unknown>>({});
  readonly conversation = input(false);
  readonly transcribed = output<{ text: string; raw: unknown }>();
  readonly session = output<boolean>();

  private readonly pipeline = inject(PipecatDictationPipelineService);
  private readonly destroyRef = inject(DestroyRef);
  readonly loading = signal(false);
  readonly recording = signal(false);
  readonly transcript = signal('');
  readonly error = signal('');

  constructor() {
    this.destroyRef.onDestroy(() => {
      void this.pipeline.cancel();
    });
  }

  start(): void {
    this.error.set('');
    this.transcript.set('');
    const conversation = this.conversation();
    void this.pipeline
      .start({
        language: this.language(),
        samplingRate: this.samplingRate(),
        connectUrl: this.connectUrl() || undefined,
        requestData: this.requestData(),
        callbacks: {
          onTranscript: (text) => this.show(text, text),
          ...(conversation
            ? {
                onConversationResult: (payload: unknown) => this.show(voiceText(payload), payload),
              }
            : {}),
          onError: (err: unknown) => {
            this.error.set(err instanceof Error ? err.message : 'The voice session failed.');
          },
          onRecordingChange: (recording) => {
            this.recording.set(recording);
            this.session.emit(this.loading() || recording);
          },
          onLoadingChange: (loading) => {
            this.loading.set(loading);
            this.session.emit(loading || this.recording());
          },
        },
      })
      .catch((error: unknown) => {
        this.loading.set(false);
        this.recording.set(false);
        this.session.emit(false);
        this.error.set(error instanceof Error ? error.message : 'The voice session could not start.');
      });
  }

  stop(): void {
    void this.pipeline.stop();
  }

  private show(text: string, raw: unknown): void {
    const transcript = text.trim();
    if (!transcript) {
      this.error.set('The voice service returned no transcript.');
      return;
    }
    this.transcript.set(transcript);
    this.transcribed.emit({ text: transcript, raw });
  }
}
