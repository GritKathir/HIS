import { Injectable, inject } from '@angular/core';
import { PipecatClient, type TransportState } from '@pipecat-ai/client-js';
import { SmallWebRTCTransport } from '@pipecat-ai/small-webrtc-transport';

import { NetworkLog } from '../../../core/http/network-log';
import { ipaddress } from '../../../core/ipaddress';

export type PipecatDictationPipelineCallbacks = {
  onTranscript: (text: string) => void;
  onConversationResult?: (payload: unknown) => void;
  onPartialTranscript?: (text: string) => void;
  onError?: (err: unknown) => void;
  onRecordingChange?: (recording: boolean) => void;
  onLoadingChange?: (loading: boolean) => void;
};

const FINALIZE_MESSAGE = 'finalize-dictation';
const FINALIZE_TIMEOUT_MS = 10 * 60 * 1000;

/**
 * Dictation Pipecat session.
 *
 * Mic audio goes over WebRTC and the bot keeps the whole recording.
 * Nothing is transcribed while speaking. stop() mutes the mic, sends
 * `finalize-dictation`, waits for one result, then disconnects.
 * Only one session may own the microphone.
 */
@Injectable({ providedIn: 'root' })
export class PipecatDictationPipelineService {
  private static activePipeline: PipecatDictationPipelineService | null = null;

  private readonly network = inject(NetworkLog);
  private client: PipecatClient | null = null;
  private callbacks: PipecatDictationPipelineCallbacks | null = null;
  private language = 'en';
  private samplingRate: number | string = 48000;
  private recording = false;
  private botReady = false;
  private recordingStartedAt = 0;
  private finalizing: Promise<void> | null = null;
  private stopping = false;
  private conversationResultSent = false;
  private acceptConversationResult = false;
  private connectEpoch = 0;

  isActive(): boolean {
    return this.recording || !!this.client || !!this.finalizing;
  }

  async start(opts: {
    language: string;
    samplingRate?: number | string;
    callbacks: PipecatDictationPipelineCallbacks;
    connectUrl?: string;
    requestData?: Record<string, unknown>;
    forceRestart?: boolean;
  }): Promise<void> {
    const connectUrl = this.getConnectUrl(opts.connectUrl);
    if (
      PipecatDictationPipelineService.activePipeline &&
      PipecatDictationPipelineService.activePipeline !== this
    ) {
      await PipecatDictationPipelineService.activePipeline.cancel();
    }
    if (this.isActive()) {
      if (opts.forceRestart) {
        await this.cancel();
      } else {
        return;
      }
    }

    this.language = opts.language || 'en';
    this.samplingRate = opts.samplingRate ?? 48000;
    this.callbacks = opts.callbacks;
    const epoch = ++this.connectEpoch;
    this.botReady = false;
    this.stopping = false;
    this.conversationResultSent = false;
    this.acceptConversationResult = false;
    PipecatDictationPipelineService.activePipeline = this;
    this.callbacks.onLoadingChange?.(true);

    const requestData = {
      language: this.language,
      sampling_rate: this.samplingRate,
      ...(opts.requestData ?? {}),
    };
    this.network.request(connectUrl, requestData);

    const transport = new SmallWebRTCTransport({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    this.client = new PipecatClient({
      transport,
      enableMic: true,
      enableCam: false,
      callbacks: {
        onTransportStateChanged: (state: TransportState) => {
          if (state === 'ready') {
            this.markBotReady();
          }
          if (state === 'error' || state === 'disconnected') {
            this.setRecording(false);
            this.callbacks?.onLoadingChange?.(false);
          }
        },
        onBotReady: () => this.markBotReady(),
        onDisconnected: () => {
          const unexpected = this.recording && !this.stopping;
          this.setRecording(false);
          this.callbacks?.onLoadingChange?.(false);
          if (unexpected) {
            this.callbacks?.onError?.(new Error('Connection lost before it was finalized'));
          }
        },
        onError: (err: unknown) => {
          this.callbacks?.onLoadingChange?.(false);
          this.callbacks?.onError?.(err);
        },
        onServerMessage: (data: unknown) => {
          if (!this.callbacks?.onConversationResult || !this.acceptConversationResult) {
            return;
          }
          this.emitConversationResult(data);
        },
      },
    });

    try {
      await this.client.connect({
        webrtcRequestParams: {
          endpoint: connectUrl,
          requestData,
        },
      });
      if (epoch !== this.connectEpoch) {
        return;
      }
      this.markBotReady();
    } catch (err) {
      if (epoch !== this.connectEpoch) {
        return;
      }
      await this.cleanupClient();
      this.setRecording(false);
      this.callbacks.onLoadingChange?.(false);
      this.callbacks.onError?.(err);
      if (PipecatDictationPipelineService.activePipeline === this) {
        PipecatDictationPipelineService.activePipeline = null;
      }
      throw err;
    }
  }

  stop(): Promise<void> {
    if (!this.finalizing) {
      this.finalizing = this.finalize().finally(() => {
        this.finalizing = null;
      });
    }
    return this.finalizing;
  }

  async cancel(): Promise<void> {
    this.connectEpoch++;
    this.acceptConversationResult = false;
    this.stopping = true;
    this.setRecording(false);
    await this.cleanupClient();
    this.callbacks?.onLoadingChange?.(false);
    if (PipecatDictationPipelineService.activePipeline === this) {
      PipecatDictationPipelineService.activePipeline = null;
    }
  }

  private async finalize(): Promise<void> {
    const client = this.client;
    if (!client || !this.botReady) {
      await this.cancel();
      return;
    }

    this.stopping = true;
    this.acceptConversationResult = !!this.callbacks?.onConversationResult;
    const recordedMs = Math.max(0, Math.round(performance.now() - this.recordingStartedAt));
    try {
      client.enableMic(false);
    } catch {
      /* The mic may already be closed. */
    }
    this.setRecording(false);
    this.callbacks?.onLoadingChange?.(true);

    const payload = { language: this.language, recorded_ms: recordedMs };
    this.network.request(`${FINALIZE_MESSAGE}`, payload);
    try {
      const response = await client.sendClientRequest(FINALIZE_MESSAGE, payload, FINALIZE_TIMEOUT_MS);
      this.network.response(FINALIZE_MESSAGE, response);
      if (this.callbacks?.onConversationResult) {
        this.emitConversationResult(response);
      } else {
        const text = this.spokenTextFromFinalize(response);
        if (text) {
          this.callbacks?.onTranscript(text);
        }
      }
    } catch (err) {
      if (!(this.callbacks?.onConversationResult && this.conversationResultSent)) {
        this.callbacks?.onError?.(err);
      }
    } finally {
      await this.cancel();
    }
  }

  private markBotReady(): void {
    if (this.botReady || !this.client || this.stopping) {
      return;
    }
    this.botReady = true;
    this.recordingStartedAt = performance.now();
    try {
      this.client.enableMic(true);
    } catch {
      /* Ignore a mic that is already live. */
    }
    this.setRecording(true);
    this.callbacks?.onLoadingChange?.(false);
  }

  private setRecording(value: boolean): void {
    this.recording = value;
    this.callbacks?.onRecordingChange?.(value);
  }

  private emitConversationResult(raw: unknown): void {
    if (!this.callbacks?.onConversationResult || this.conversationResultSent) {
      return;
    }
    const payload = this.unwrapConversationPayload(raw);
    if (!payload || typeof payload !== 'object' || !('audio_conv' in payload)) {
      return;
    }
    this.conversationResultSent = true;
    this.callbacks.onConversationResult(payload);
  }

  private unwrapConversationPayload(raw: unknown): Record<string, unknown> | null {
    if (raw == null) {
      return null;
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) {
        return null;
      }
      try {
        return this.unwrapConversationPayload(JSON.parse(trimmed) as unknown);
      } catch {
        return null;
      }
    }
    if (typeof raw !== 'object') {
      return null;
    }
    const record = raw as Record<string, unknown>;
    if (record['audio_conv']) {
      return record;
    }
    if (record['data']) {
      return this.unwrapConversationPayload(record['data']);
    }
    if (typeof record['text'] === 'string') {
      return this.unwrapConversationPayload(record['text']);
    }
    return record;
  }

  private spokenTextFromFinalize(response: unknown): string {
    const record = response && typeof response === 'object' ? (response as Record<string, unknown>) : undefined;
    const rawText = typeof record?.['text'] === 'string' ? record['text'].trim() : '';
    const embedded = rawText ? this.consentFormFromUnknown(rawText) : '';
    if (embedded) {
      return embedded;
    }
    if (rawText) {
      return this.normalizeTranscriptSpaces(rawText);
    }
    return this.consentFormFromUnknown(response);
  }

  private consentFormFromUnknown(raw: unknown): string {
    if (raw == null) {
      return '';
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed.startsWith('{')) {
        return '';
      }
      try {
        return this.consentFormFromUnknown(JSON.parse(trimmed) as unknown);
      } catch {
        return '';
      }
    }
    if (typeof raw !== 'object') {
      return '';
    }
    const record = raw as Record<string, unknown>;
    if (record['consent_form'] != null && String(record['consent_form']).trim()) {
      return String(record['consent_form']).trim();
    }
    if (record['data']) {
      return this.consentFormFromUnknown(record['data']);
    }
    return '';
  }

  private normalizeTranscriptSpaces(raw: string): string {
    return (raw || '')
      .replace(/\\r\\n/g, '\n')
      .replace(/\\n/g, '\n')
      .replace(/\r\n/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .trim()
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Za-z])(\d)/g, '$1 $2')
      .replace(/(\d)([A-Za-z])/g, '$1 $2');
  }

  private getConnectUrl(overrideUrl?: string): string {
    const url = (overrideUrl && overrideUrl.toString()) || ipaddress.pipecatDictationConnectUrl?.toString() || '';
    if (!url) {
      throw new Error('Pipecat connect URL is not configured. Set ipaddress.pipecatDictationConnectUrl.');
    }
    return url;
  }

  private async cleanupClient(): Promise<void> {
    const client = this.client;
    this.client = null;
    this.botReady = false;
    this.conversationResultSent = false;
    if (!client) {
      return;
    }
    try {
      client.enableMic(false);
    } catch {
      /* Ignore a mic that is already off. */
    }
    try {
      await client.disconnect();
    } catch {
      /* Ignore a connection that is already closed. */
    }
  }
}
