import { InitialsPipe } from './initials.pipe';

describe('InitialsPipe', () => {
  const pipe = new InitialsPipe();

  it('uses the first letter of the first two names', () => {
    expect(pipe.transform('Ananya Rao')).toBe('AR');
  });

  it('handles a single name and empty input', () => {
    expect(pipe.transform('Priya')).toBe('P');
    expect(pipe.transform('  ')).toBe('');
    expect(pipe.transform(null)).toBe('');
  });
});
