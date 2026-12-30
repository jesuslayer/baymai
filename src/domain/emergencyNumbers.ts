/**
 * Medical emergency number by ISO region. Only a starting point: the user confirms it on first launch
 * and can change it in Settings. Regions that are not listed fall back to 112, which mobile phones
 * route to local emergency services on GSM networks.
 */
const BY_REGION: Record<string, string> = {
  US: '911', CA: '911', MX: '911', PR: '911', CR: '911', PA: '911', DO: '911', HN: '911', EC: '911', UY: '911',
  AR: '911', VE: '911', PY: '911',
  PE: '106', CL: '131', CO: '123', BR: '192', CU: '104',
  GB: '999', AU: '000', NZ: '111',
};

export const FALLBACK_EMERGENCY_NUMBER = '112';

export function emergencyNumberFor(region: string | null | undefined): string {
  return BY_REGION[(region ?? '').toUpperCase()] ?? FALLBACK_EMERGENCY_NUMBER;
}

/** Reads the phone's region setting (not its location; nothing leaves the device). */
export function defaultEmergencyNumber(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Localization = require('expo-localization') as { getLocales?: () => { regionCode?: string | null }[] };
    return emergencyNumberFor(Localization.getLocales?.()[0]?.regionCode);
  } catch {
    return FALLBACK_EMERGENCY_NUMBER;
  }
}
