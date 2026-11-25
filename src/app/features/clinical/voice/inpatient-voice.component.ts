import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { IonSelect, IonSelectOption } from '@ionic/angular';

import { AuthService } from '../../../core/services/auth.service';

import { DictationExampleComponent } from './dictation-example.component';
import type { VoiceTranscript } from './inpatient-voice.service';
import { VOICE_LANGUAGES, pipecatConnectUrl, pipecatSampleRate, type VoiceMode } from './voice-request';

@Component({
  selector: 'app-inpatient-voice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonSelect, IonSelectOption, DictationExampleComponent],
  template: `
    <section class="voice-panel his-glass" aria-label="Inpatient voice">
      <div>
        <p class="his-kicker">Voice</p>
        <h2>Speak into the chart</h2>
        <p class="voice-copy">The microphone streams live. The transcript arrives once, when you stop.</p>
      </div>
      <div class="segment" role="group" aria-label="Voice task">
        @for (item of modes; track item.id) {
          <button type="button" [disabled]="locked()" [class.is-on]="mode() === item.id" (click)="mode.set(item.id)">
            {{ item.label }}
          </button>
        }
      </div>
      @if (mode() === 'conversation') {
        <ion-select
          label="Language"
          interface="popover"
          fill="outline"
          [disabled]="locked()"
          [value]="language()"
          (ionChange)="language.set($event.detail.value)"
        >
          @for (item of languages; track item.id) {
            <ion-select-option [value]="item.id">{{ item.label }}</ion-select-option>
          }
        </ion-select>
      } @else {
        <p class="voice-copy">English only. Sample rate {{ sampleRate() }}.</p>
      }
      <app-dictation-example
        [language]="spokenLanguage()"
        [samplingRate]="sampleRate()"
        [connectUrl]="connectUrl()"
        [requestData]="requestData()"
        [conversation]="mode() === 'conversation'"
        (session)="locked.set($event)"
        (transcribed)="publish($event)"
      />
    </section>
  `,
})
export class InpatientVoiceComponent {
  readonly applied = output<VoiceTranscript>();
  private readonly auth = inject(AuthService);
  readonly modes: { id: VoiceMode; label: string }[] = [
    { id: 'prescription', label: 'Medicine' },
    { id: 'diagnostic', label: 'Diagnostic' },
    { id: 'conversation', label: 'Conversation' },
    { id: 'dictation', label: 'Dictation' },
  ];
  readonly languages = VOICE_LANGUAGES;
  readonly mode = signal<VoiceMode>('dictation');
  readonly language = signal('en');
  readonly locked = signal(false);
  readonly spokenLanguage = computed(() => (this.mode() === 'conversation' ? this.language() : 'en'));
  readonly sampleRate = computed(() => pipecatSampleRate(this.mode()));
  readonly connectUrl = computed(() => pipecatConnectUrl(this.mode()));
  readonly requestData = computed(() => {
    const doctor = this.auth.session()?.doctor;
    return {
      pharma_id: doctor?.pharmacyId || doctor?.diagnosisCentreId || '',
      task: 'transcribe',
      voice_task: this.mode(),
    };
  });

  publish(result: { text: string; raw: unknown }): void {
    this.applied.emit({ mode: this.mode(), text: result.text, raw: result.raw });
  }
}
