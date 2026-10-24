import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@/src/domain/types';
import { chatRepo } from '@/src/infrastructure/db/repositories';
import { sendMessage } from '@/src/application/ConversationManager';
import { getActiveProvider } from '@/src/infrastructure/ai/providerFactory';

export type AssistantState = {
  messages: ChatMessage[];
  partial: string | null;
  sending: boolean;
  loading: boolean;
  providerLabel: string;
  error: string | null;
};

export function useAssistant() {
  const [state, setState] = useState<AssistantState>({
    messages: [],
    partial: null,
    sending: false,
    loading: true,
    providerLabel: '',
    error: null,
  });
  const abortRef = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    const [messages, provider] = await Promise.all([chatRepo.list(), getActiveProvider()]);
    setState(s => ({ ...s, messages, providerLabel: provider.label, loading: false, error: null }));
  }, []);

  useEffect(() => {
    reload().catch(err => setState(s => ({ ...s, loading: false, error: String(err?.message ?? err) })));
    return () => abortRef.current?.abort();
  }, [reload]);

  const send = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setState(s => ({ ...s, sending: true, partial: null, error: null }));
      try {
        const { user } = await sendMessage(text, {
          signal: controller.signal,
          onPartial: partial => setState(s => ({ ...s, partial })),
        }).then(async result => {
          await reload();
          return result;
        });
        return user;
      } catch (err: any) {
        setState(s => ({ ...s, error: String(err?.message ?? err) }));
        return null;
      } finally {
        setState(s => ({ ...s, sending: false, partial: null }));
      }
    },
    [reload],
  );

  const clear = useCallback(async () => {
    await chatRepo.clear();
    await reload();
  }, [reload]);

  return { ...state, send, reload, clear };
}
