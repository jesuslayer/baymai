jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('@/src/application/ModelManager', () => ({ modelFilePath: () => '', resolveModelToLoad: async () => null }));

import { normalizeHistory } from '../LocalLLMProvider';

describe('normalizeHistory', () => {
  it('merges consecutive turns and enforces alternation', () => {
    const out = normalizeHistory([
      { role: 'assistant', content: 'hola' },
      { role: 'user', content: 'a' },
      { role: 'user', content: 'b' },
      { role: 'assistant', content: 'c' },
      { role: 'assistant', content: 'd' },
      { role: 'user', content: 'pendiente' },
    ]);
    expect(out).toEqual([
      { role: 'user', content: 'a\n\nb' },
      { role: 'assistant', content: 'c\n\nd' },
    ]);
  });
  it('returns an empty list when nothing usable remains', () => {
    expect(normalizeHistory([{ role: 'assistant', content: 'x' }])).toEqual([]);
    expect(normalizeHistory([])).toEqual([]);
  });
});
