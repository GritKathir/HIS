import { TestBed } from '@angular/core/testing';

import { ipaddress } from '../../../core/ipaddress';

import { PipecatDictationPipelineService } from './pipecat-dictation-pipeline.service';

describe('PipecatDictationPipelineService', () => {
  it('refuses to start when the dictation connect URL is missing', async () => {
    TestBed.configureTestingModule({});
    const service = TestBed.inject(PipecatDictationPipelineService);
    const previous = ipaddress.pipecatDictationConnectUrl;
    ipaddress.pipecatDictationConnectUrl = '';

    await expect(
      service.start({
        language: 'en',
        callbacks: { onTranscript: () => undefined },
      }),
    ).rejects.toThrow('ipaddress.pipecatDictationConnectUrl');

    ipaddress.pipecatDictationConnectUrl = previous;
  });
});
