import type { ProviderId } from '@/src/domain/types';
import { settingsRepo } from '@/src/infrastructure/db/repositories';
import type { AIProvider } from './AIProvider';
import { MockAIProvider } from './MockAIProvider';

const mock = new MockAIProvider();
let localFactory: (() => Promise<AIProvider | null>) | null = null;

/** The local llama.cpp provider registers itself here when its native module is available. */
export function registerLocalProvider(factory: () => Promise<AIProvider | null>): void {
  localFactory = factory;
}

export function isLocalProviderAvailable(): boolean {
  return localFactory !== null;
}

export async function getPreferredProviderId(): Promise<ProviderId> {
  const stored = await settingsRepo.get('provider');
  return stored === 'local' ? 'local' : 'mock';
}

export async function setPreferredProviderId(id: ProviderId): Promise<void> {
  await settingsRepo.set('provider', id);
}

/** Returns the provider the user chose when it is ready, otherwise the rule-based one. */
export async function getActiveProvider(): Promise<AIProvider> {
  const preferred = await getPreferredProviderId();
  if (preferred === 'local' && localFactory) {
    const local = await localFactory();
    if (local && (await local.isReady())) return local;
  }
  return mock;
}
