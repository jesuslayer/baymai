import type { AnalysisResult } from '@/src/domain/types';
import { formatAllergy, formatCondition, formatLab, formatMedication } from '@/src/application/PatientContextService';
import { t } from '@/src/i18n';
import type { AIProvider, AnalyzeInput, ChatInput, ProviderCapabilities } from './AIProvider';

const list = (items: string[]) => items.map(i => `• ${i}`).join('\n');

/**
 * Rule-based provider. Works everywhere (Expo Go, web, tests) and is the fallback when no model is
 * downloaded. It only ever restates what is in the vault, using the safe phrasing from spec §14.3.
 */
export class MockAIProvider implements AIProvider {
  readonly id = 'mock' as const;

  get label(): string {
    return t('models.providerLabelRules');
  }

  capabilities(): ProviderCapabilities {
    return { vision: false, streaming: false, offline: true };
  }

  async isReady(): Promise<boolean> {
    return true;
  }

  async chat(input: ChatInput, onToken?: (token: string) => void): Promise<string> {
    const { context } = input;
    let reply: string;
    switch (input.intent) {
      case 'QUERY_MEDICATIONS': {
        const active = context.medications.filter(m => m.active);
        reply = active.length
          ? `${t('rules.medsActive', { count: active.length })}\n${list(active.map(formatMedication))}`
          : t('safety.notFound', { what: t('rules.noMeds') });
        break;
      }
      case 'QUERY_ALLERGIES':
        reply = context.allergies.length
          ? `${t('rules.allergies', { count: context.allergies.length })}\n${list(context.allergies.map(formatAllergy))}`
          : t('safety.notFound', { what: t('rules.noAllergies') });
        break;
      case 'QUERY_CONDITIONS':
        reply = context.conditions.length
          ? `${t('rules.conditions')}\n${list(context.conditions.map(formatCondition))}`
          : t('safety.notFound', { what: t('rules.noConditions') });
        break;
      case 'QUERY_LAB_RESULTS':
        reply = context.labs.length
          ? `${t('rules.labs')}\n${list(context.labs.slice(0, 8).map(formatLab))}\n\n${t('rules.labsNoInterpret')}`
          : t('safety.notFound', { what: t('rules.noLabs') });
        break;
      case 'QUERY_SUMMARY':
        reply = context.isEmpty ? t('rules.emptyVault') : `${t('rules.summary')}\n\n${context.text}`;
        break;
      case 'CHECK_CONTRAINDICATION': {
        if (input.warningsText) {
          reply = input.warningsText;
          break;
        }
        const parts: string[] = [];
        if (context.allergies.length) parts.push(t('rules.contraAllergies', { list: context.allergies.map(a => a.substance).join(', ') }));
        if (context.medications.length) {
          const active = context.medications.filter(m => m.active).map(m => m.name).join(', ');
          parts.push(t('rules.contraMeds', { list: active || t('rules.contraNoActive') }));
        }
        parts.push(t('rules.contraAdvice'));
        reply = parts.join(' ');
        break;
      }
      case 'ANALYZE_DOCUMENT':
        reply = t('rules.attachPrompt');
        break;
      case 'SAVE_NOTE':
        reply = t('rules.noteSaved');
        break;
      case 'EMERGENCY_DETECTION':
        reply = t('safety.emergencyIntro');
        break;
      default:
        if (input.warningsText) {
          reply = input.warningsText;
          break;
        }
        reply = context.isEmpty ? t('rules.generalEmpty') : t('rules.general');
    }
    if (input.intent !== 'SAVE_NOTE' && input.intent !== 'ANALYZE_DOCUMENT') reply = `${reply}\n\n${t('safety.disclaimer')}`;
    onToken?.(reply);
    return reply;
  }

  async analyzeDocument(_input: AnalyzeInput): Promise<AnalysisResult> {
    // Deterministic sample so the review flow can be exercised without a model.
    return {
      document_type: 'PRESCRIPTION',
      confidence: 0.4,
      raw_text: t('rules.mockRawText'),
      patient: null,
      doctor: null,
      institution: null,
      date: null,
      medications: [{ name: 'Ejemplo 500 mg', dose: '500 mg', frequency: 'Cada 8 horas', duration: '5 días', route: 'Oral', confidence: 0.4 }],
      allergies: [],
      conditions: [],
      lab_results: [],
      warnings: [t('rules.mockAnalysisWarning')],
    };
  }

  async release(): Promise<void> {}
}
