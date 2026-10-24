import { es } from '../es';
import { en } from '../en';
import { applyLanguageSetting, getLocale, missingKeys, t } from '../index';

describe('dictionaries', () => {
  it('en has every key of es and vice versa', () => {
    expect(missingKeys(es, en)).toEqual([]);
    expect(missingKeys(en, es)).toEqual([]);
  });
});

describe('t', () => {
  it('fills placeholders and switches language', () => {
    applyLanguageSetting('es');
    expect(getLocale()).toBe('es');
    expect(t('vault.since', { date: '2024-03-10' })).toBe('Desde 2024-03-10');
    applyLanguageSetting('en');
    expect(t('vault.since', { date: '2024-03-10' })).toBe('Since 2024-03-10');
    expect(t('settings.removeContactBody', { name: 'Ana' })).toBe('Remove Ana from your emergency contacts?');
    applyLanguageSetting('auto');
  });
});
