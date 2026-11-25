import { pipecatConnectUrl, voiceCall, voiceText } from './voice-request';

describe('inpatient voice requests', () => {
  it('points each mode at the documented endpoint', () => {
    expect(voiceCall('prescription', '55', 'en')).toEqual({
      url: 'http://192.168.10.3:8449/prescription/writerx',
      sampleRate: 16000,
      fields: { pharma_id: '55', sampling_rate: '16000' },
    });
    expect(voiceCall('diagnostic', '55', 'en').url).toBe('http://192.168.10.3:8449/prescription/dx_test');
    expect(voiceCall('diagnostic', '55', 'en').fields).toEqual({ sampling_rate: '48000' });
    expect(voiceCall('conversation', '27', 'hi')).toEqual({
      url: 'http://192.168.10.3:8999/prescription/voice_conversation_inp',
      sampleRate: 16000,
      fields: { sampling_rate: '16000', pharma_id: '27', task: 'transcribe', language: 'hi' },
    });
    expect(voiceCall('dictation', '27', 'ta').fields['language']).toBe('en');
    expect(voiceCall('dictation', '27', 'ta').url).toBe('http://192.168.10.3:8999/prescription/sequence');
  });

  it('uses the Pipecat offer URL for each voice task', () => {
    expect(pipecatConnectUrl('dictation')).toBe('http://192.168.10.3:8999/api/offer');
    expect(pipecatConnectUrl('conversation')).toBe('http://192.168.10.3:8999/api/offer');
    expect(pipecatConnectUrl('prescription')).toBe('http://192.168.10.3:8449/api/offer');
    expect(pipecatConnectUrl('diagnostic')).toBe('http://192.168.10.3:8449/api/offer');
  });

  it('reads a transcript from text or conversation JSON', () => {
    expect(voiceText('{"text":"paracetamol morning"}')).toBe('paracetamol morning');
    expect(voiceText({ audio_conv: { text: 'fever for two days' } })).toBe('fever for two days');
    expect(voiceText({ medicines: [{ product_name: 'Crocin' }] })).toBe('Crocin');
  });
});
