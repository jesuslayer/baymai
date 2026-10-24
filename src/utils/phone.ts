import { Linking } from "react-native";

/** Keeps digits and a leading plus sign. Returns an empty string if nothing usable remains. */
export function sanitizePhone(raw: string): string {
  const trimmed = raw.trim();
  const plus = trimmed.startsWith("+") ? "+" : "";
  return plus + trimmed.replace(/[^0-9]/g, "");
}

/**
 * Opens the system dialer. Does not call `canOpenURL` first: on Android 11+ it
 * returns false for `tel:` unless the manifest declares a query, so we try and catch.
 */
export async function openDialer(number: string): Promise<boolean> {
  try {
    await Linking.openURL(`tel:${number}`);
    return true;
  } catch {
    return false;
  }
}
