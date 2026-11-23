import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SpeechService {
  listen(): Promise<string> {
    const w = window as Window & { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      return Promise.reject(new Error('Voice input is not available in this browser.'));
    }
    return new Promise((resolve, reject) => {
      const recognition = new Ctor();
      recognition.lang = 'en-IN';
      recognition.onresult = (event) => {
        const text = event.results[0]?.[0]?.transcript ?? '';
        resolve(text);
      };
      recognition.onerror = () => reject(new Error('Voice input was cancelled.'));
      recognition.start();
    });
  }
}

interface SpeechCtor {
  new (): {
    lang: string;
    start: () => void;
    onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
    onerror: (() => void) | null;
  };
}
