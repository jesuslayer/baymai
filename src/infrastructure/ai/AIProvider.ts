import type { AnalysisResult, Intent, ProviderId } from '@/src/domain/types';
import type { PatientContext } from '@/src/application/PatientContextService';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };

export type ChatInput = {
  intent: Intent;
  message: string;
  history: ChatTurn[];
  context: PatientContext;
  /** Plain-text result of the offline interaction checker, when the message named a medicine. */
  warningsText?: string;
};

export type AnalyzeInput = {
  /** Local file URIs (file://) of the page images to read. */
  imageUris: string[];
  /** Optional hint typed by the user, e.g. "es una receta". */
  hint?: string;
};

export type ProviderCapabilities = { vision: boolean; streaming: boolean; offline: boolean };

/** Every AI backend (rule-based, local llama.cpp, future cloud) implements this. */
export interface AIProvider {
  readonly id: ProviderId;
  readonly label: string;
  capabilities(): ProviderCapabilities;
  isReady(): Promise<boolean>;
  chat(input: ChatInput, onToken?: (token: string) => void, signal?: AbortSignal): Promise<string>;
  analyzeDocument(input: AnalyzeInput, signal?: AbortSignal): Promise<AnalysisResult>;
  release(): Promise<void>;
}
