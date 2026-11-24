import { apiBase, apiEndpoint } from './network-log';

describe('network log', () => {
  it('splits the hospital address into base url and endpoint', () => {
    const url = 'http://192.168.10.7:8080/GritRestfulStaging/dash/gdocac';
    expect(apiBase(url)).toBe('http://192.168.10.7:8080/GritRestfulStaging');
    expect(apiEndpoint(url)).toBe('dash/gdocac');
  });
});
