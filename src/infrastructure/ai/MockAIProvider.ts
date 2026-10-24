import type { AnalysisResult } from '@/src/domain/types';
import { DISCLAIMER, SAFE_PHRASES } from '@/src/domain/safetyRules';
import { formatAllergy, formatCondition, formatLab, formatMedication } from '@/src/application/PatientContextService';
import type { AIProvider, AnalyzeInput, ChatInput, ProviderCapabilities } from './AIProvider';

const list = (items: string[]) => items.map(i => `• ${i}`).join('\n');

/**
 * Rule-based provider. Works everywhere (Expo Go, web, tests) and is the fallback when no model is
 * downloaded. It only ever restates what is in the vault, using the safe phrasing from spec §14.3.
 */
export class MockAIProvider implements AIProvider {
  readonly id = 'mock' as const;
  readonly label = 'Reglas (sin modelo)';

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
          ? `Según tu expediente, tienes registrados ${active.length} medicamento${active.length > 1 ? 's' : ''} activo${active.length > 1 ? 's' : ''}:\n${list(active.map(formatMedication))}`
          : SAFE_PHRASES.notFound('ningún medicamento');
        break;
      }
      case 'QUERY_ALLERGIES':
        reply = context.allergies.length
          ? `Tienes registrada${context.allergies.length > 1 ? 's' : ''} ${context.allergies.length} alergia${context.allergies.length > 1 ? 's' : ''}:\n${list(context.allergies.map(formatAllergy))}`
          : SAFE_PHRASES.notFound('ninguna alergia');
        break;
      case 'QUERY_CONDITIONS':
        reply = context.conditions.length
          ? `Según tu expediente, tienes registradas estas condiciones:\n${list(context.conditions.map(formatCondition))}`
          : SAFE_PHRASES.notFound('ninguna condición');
        break;
      case 'QUERY_LAB_RESULTS':
        reply = context.labs.length
          ? `Estos son tus últimos resultados de laboratorio registrados:\n${list(context.labs.slice(0, 8).map(formatLab))}\n\nNo puedo interpretarlos; coméntalos con tu médico.`
          : SAFE_PHRASES.notFound('ningún resultado de laboratorio');
        break;
      case 'QUERY_SUMMARY':
        reply = context.isEmpty
          ? 'Tu expediente está vacío. Puedes adjuntar una receta o un resultado de laboratorio, o cargar datos de ejemplo desde Ajustes.'
          : `Resumen de tu expediente:\n\n${context.text}`;
        break;
      case 'CHECK_CONTRAINDICATION': {
        if (input.warningsText) {
          reply = input.warningsText;
          break;
        }
        const parts: string[] = [];
        if (context.allergies.length) parts.push(`Tienes registradas estas alergias: ${context.allergies.map(a => a.substance).join(', ')}.`);
        if (context.medications.length) parts.push(`Tomas actualmente: ${context.medications.filter(m => m.active).map(m => m.name).join(', ') || 'ningún medicamento activo'}.`);
        parts.push('No puedo confirmar si una combinación es segura. Comenta esta pregunta con tu médico o farmacéutico, mostrándole esta lista.');
        reply = parts.join(' ');
        break;
      }
      case 'ANALYZE_DOCUMENT':
        reply = 'Adjunta una foto o un PDF con el botón "Adjuntar" y lo revisaremos juntos antes de guardar nada.';
        break;
      case 'SAVE_NOTE':
        reply = 'Nota guardada en tu expediente.';
        break;
      case 'EMERGENCY_DETECTION':
        reply = SAFE_PHRASES.emergencyIntro;
        break;
      default:
        if (input.warningsText) {
          reply = input.warningsText;
          break;
        }
        reply = context.isEmpty
          ? 'Sin un modelo de IA activo solo puedo mostrarte lo que guardas en tu expediente, y ahora está vacío. Puedes preguntarme por tus medicamentos, alergias o laboratorios cuando los registres, o activar el modelo local en Ajustes.'
          : 'Sin un modelo de IA activo solo puedo responder sobre lo que guardas en tu expediente. Pregúntame por tus medicamentos, alergias, condiciones o laboratorios, o activa el modelo local en Ajustes.';
    }
    if (input.intent !== 'SAVE_NOTE' && input.intent !== 'ANALYZE_DOCUMENT') reply = `${reply}\n\n${DISCLAIMER}`;
    onToken?.(reply);
    return reply;
  }

  async analyzeDocument(_input: AnalyzeInput): Promise<AnalysisResult> {
    // Deterministic sample so the review flow can be exercised without a model.
    return {
      document_type: 'PRESCRIPTION',
      confidence: 0.4,
      raw_text: '(Resultado simulado: no se leyó el documento real)',
      patient: null,
      doctor: null,
      institution: null,
      date: null,
      medications: [{ name: 'Ejemplo 500 mg', dose: '500 mg', frequency: 'Cada 8 horas', duration: '5 días', route: 'Oral', confidence: 0.4 }],
      allergies: [],
      conditions: [],
      lab_results: [],
      warnings: ['Resultado de demostración. Activa el modelo local en Ajustes para leer el documento real.'],
    };
  }

  async release(): Promise<void> {}
}
