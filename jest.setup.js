// Tests run as if the phone were set to Spanish; the i18n tests switch languages explicitly.
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));
