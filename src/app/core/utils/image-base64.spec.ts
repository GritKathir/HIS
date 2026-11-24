import { base64Payload } from './image-base64';

describe('image base64', () => {
  it('keeps only the base64 after a data url prefix', () => {
    expect(base64Payload('data:image/jpeg;base64,abc123')).toBe('abc123');
    expect(base64Payload('abc123')).toBe('abc123');
  });
});
