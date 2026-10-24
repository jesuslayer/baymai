import { registerLocalProvider } from './providerFactory';
import { LocalLLMProvider, loadLlama } from './LocalLLMProvider';

let instance: LocalLLMProvider | null = null;

/** Registers the on-device provider when the native engine exists (dev builds), never in Expo Go or web. */
export function registerLocalProviderIfAvailable(): boolean {
  if (!loadLlama()) return false;
  registerLocalProvider(async () => {
    if (!instance) instance = new LocalLLMProvider();
    return instance;
  });
  return true;
}
