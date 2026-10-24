import { Platform } from 'react-native';
import type { LlamaContext, RNLlamaOAICompatibleMessage } from 'llama.rn';
import type { AnalysisResult } from '@/src/domain/types';
import { ANALYSIS_SCHEMA, extractJsonObject, normalizeAnalysisResult } from '@/src/domain/analysisSchema';
import { modelFilePath, resolveModelToLoad, type ModelSpec } from '@/src/application/ModelManager';
import type { AIProvider, AnalyzeInput, ChatInput, ProviderCapabilities } from './AIProvider';
import { EXTRACTION_PROMPT, EXTRACTION_SYSTEM_PROMPT, buildChatSystemPrompt, intentHint } from './prompts';

type LlamaModule = typeof import('llama.rn');

let llamaModule: LlamaModule | null | undefined;

/** Loads llama.rn lazily. It is a native module: absent in Expo Go and on web. */
export function loadLlama(): LlamaModule | null {
  if (llamaModule !== undefined) return llamaModule;
  if (Platform.OS === 'web') return (llamaModule = null);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('llama.rn') as LlamaModule;
    llamaModule = typeof mod?.initLlama === 'function' ? mod : null;
  } catch {
    llamaModule = null;
  }
  return llamaModule;
}

const stripFileScheme = (uri: string) => uri.replace(/^file:\/\//, '');

const CHAT_STOP = ['<end_of_turn>', '<turn|>', '<|im_end|>'];
const HISTORY_TURNS = 6;

/**
 * Gemma's chat template requires strict user/assistant alternation. Merge consecutive same-role
 * turns, drop a leading assistant turn and a trailing user turn (the new message follows it).
 */
export function normalizeHistory(history: { role: 'user' | 'assistant'; content: string }[]): { role: 'user' | 'assistant'; content: string }[] {
  const merged: { role: 'user' | 'assistant'; content: string }[] = [];
  for (const turn of history) {
    const content = turn.content.trim();
    if (!content) continue;
    const last = merged[merged.length - 1];
    if (last && last.role === turn.role) last.content = `${last.content}\n\n${content}`;
    else merged.push({ role: turn.role, content });
  }
  while (merged.length && merged[0].role === 'assistant') merged.shift();
  if (merged.length && merged[merged.length - 1].role === 'user') merged.pop();
  return merged.slice(-HISTORY_TURNS * 2);
}

/**
 * On-device provider backed by llama.cpp through llama.rn. Loads the model the user picked in
 * Ajustes, streams tokens, and uses the vision projector only while analysing a document.
 */
export class LocalLLMProvider implements AIProvider {
  readonly id = 'local' as const;
  private ctx: LlamaContext | null = null;
  private spec: ModelSpec | null = null;
  private loading: Promise<LlamaContext> | null = null;
  private multimodalReady = false;

  get label(): string {
    return this.spec ? `Local · ${this.spec.label.split(' (')[0]}` : 'Modelo local';
  }

  capabilities(): ProviderCapabilities {
    return { vision: !!this.spec?.vision, streaming: true, offline: true };
  }

  async isReady(): Promise<boolean> {
    if (!loadLlama()) return false;
    const spec = await resolveModelToLoad();
    if (spec && !this.spec) this.spec = spec;
    return spec !== null;
  }

  private async ensureContext(): Promise<{ ctx: LlamaContext; spec: ModelSpec }> {
    const llama = loadLlama();
    if (!llama) throw new Error('El motor local no está disponible en esta versión de la app.');
    const spec = await resolveModelToLoad();
    if (!spec) throw new Error('No hay ningún modelo descargado. Descarga uno en Ajustes.');
    if (this.ctx && this.spec?.id === spec.id) return { ctx: this.ctx, spec };
    if (this.loading) {
      const ctx = await this.loading;
      if (this.spec?.id === spec.id) return { ctx, spec };
    }
    await this.release();
    const weights = spec.files.find(f => f.role === 'weights')!;
    this.loading = llama.initLlama({
      model: stripFileScheme(modelFilePath(spec.id, weights)),
      n_ctx: 2048,
      n_batch: 256,
      n_gpu_layers: Platform.OS === 'ios' ? 99 : 0,
      use_mlock: false,
      ctx_shift: false,
    });
    try {
      this.ctx = await this.loading;
      this.spec = spec;
      this.multimodalReady = false;
      return { ctx: this.ctx, spec };
    } finally {
      this.loading = null;
    }
  }

  async chat(input: ChatInput, onToken?: (token: string) => void, signal?: AbortSignal): Promise<string> {
    const { ctx } = await this.ensureContext();
    const hint = intentHint(input.intent);
    const messages: RNLlamaOAICompatibleMessage[] = [
      { role: 'system', content: buildChatSystemPrompt(input.context.text, input.warningsText) },
      ...normalizeHistory(input.history),
      { role: 'user', content: hint ? `${hint}\n\n${input.message}` : input.message },
    ];
    const onAbort = () => void ctx.stopCompletion();
    signal?.addEventListener('abort', onAbort);
    try {
      const result = await ctx.completion(
        {
          messages,
          jinja: true,
          chat_template_kwargs: { enable_thinking: false },
          enable_thinking: false,
          temperature: 0.7,
          top_k: 64,
          top_p: 0.95,
          n_predict: 256,
          stop: CHAT_STOP,
        },
        data => {
          if (data.token) onToken?.(data.token);
        },
      );
      return (result.content || result.text || '').trim();
    } finally {
      signal?.removeEventListener('abort', onAbort);
    }
  }

  async analyzeDocument(input: AnalyzeInput, signal?: AbortSignal): Promise<AnalysisResult> {
    const { ctx, spec } = await this.ensureContext();
    if (!spec.vision) {
      throw new Error('El modelo activo no lee imágenes. Descarga Gemma 4 E2B en Ajustes para analizar documentos.');
    }
    if (!input.imageUris.length) throw new Error('No hay imágenes que analizar.');
    const mmproj = spec.files.find(f => f.role === 'mmproj');
    if (!mmproj) throw new Error('Falta el componente de visión del modelo.');
    if (!this.multimodalReady) {
      const ok = await ctx.initMultimodal({ path: stripFileScheme(modelFilePath(spec.id, mmproj)), use_gpu: false, image_max_tokens: 512 });
      if (!ok) throw new Error('No pude cargar el componente de visión del modelo.');
      this.multimodalReady = true;
    }
    const parts = [
      ...input.imageUris.map(uri => ({ type: 'image_url', image_url: { url: uri } })),
      { type: 'text', text: input.hint ? `${EXTRACTION_PROMPT}\nPista del usuario: ${input.hint}` : EXTRACTION_PROMPT },
    ];
    const onAbort = () => void ctx.stopCompletion();
    signal?.addEventListener('abort', onAbort);
    try {
      const result = await ctx.completion({
        messages: [
          { role: 'system', content: EXTRACTION_SYSTEM_PROMPT },
          { role: 'user', content: parts },
        ],
        jinja: true,
        chat_template_kwargs: { enable_thinking: false },
        enable_thinking: false,
        temperature: 0.2,
        top_p: 0.9,
        n_predict: 1024,
        response_format: { type: 'json_schema', json_schema: { strict: true, schema: ANALYSIS_SCHEMA } },
      });
      const raw = result.content || result.text || '';
      const parsed = normalizeAnalysisResult(extractJsonObject(raw));
      if (!parsed) throw new Error('El modelo no devolvió un resultado legible. Prueba con una foto más nítida.');
      return parsed;
    } finally {
      signal?.removeEventListener('abort', onAbort);
      // Free the projector memory; it is reloaded on the next analysis.
      await ctx.releaseMultimodal().catch(() => undefined);
      this.multimodalReady = false;
    }
  }

  async release(): Promise<void> {
    const ctx = this.ctx;
    this.ctx = null;
    this.multimodalReady = false;
    if (ctx) await ctx.release().catch(() => undefined);
  }
}
