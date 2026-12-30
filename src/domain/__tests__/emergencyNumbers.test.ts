import { emergencyNumberFor } from '../emergencyNumbers';

describe('emergencyNumberFor', () => {
  it('uses the number of the region and falls back to 112', () => {
    expect(emergencyNumberFor('PE')).toBe('106');
    expect(emergencyNumberFor('ca')).toBe('911');
    expect(emergencyNumberFor('ES')).toBe('112');
    expect(emergencyNumberFor(null)).toBe('112');
  });
});
